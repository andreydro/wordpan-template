import asyncio
import os
import warnings
from functools import wraps
from typing import Optional
import json
import re

from flask import Flask, request, jsonify
from flask_cors import CORS
from supabase import create_client, Client
import requests
from bs4 import BeautifulSoup

from crews.random_phrase_crew.crew import RandomPhraseCrew
from crews.random_phrase_crew.schemas import PhraseOutput
from crews.article_analysis_crew.crew import ArticleAnalysisCrew
from crews.translation_crew.crew import TranslationCrew

from lib.tracer import traceable

warnings.filterwarnings("ignore", category=SyntaxWarning, module="pysbd")

# Initialize Flask app
app = Flask(__name__)

# Configure CORS - allow requests from localhost frontend
CORS(app, resources={
    r"/api/*": {
        "origins": [
            "http://localhost:5173",  # Vite dev server
            "http://localhost:3000",  # Alternative port
            "http://127.0.0.1:5173",
            "http://127.0.0.1:3000"
        ],
        "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization"],
        "supports_credentials": True
    }
})

# Initialize Supabase client
SUPABASE_URL = os.getenv("SUPABASE_URL", "http://127.0.0.1:54321")
SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY", "")
supabase: Client = create_client(SUPABASE_URL, SUPABASE_ANON_KEY)


def require_auth(f):
    """
    Decorator to require authentication for endpoints.
    Validates the JWT token from the Authorization header.
    """
    @wraps(f)
    async def decorated_function(*args, **kwargs):
        auth_header = request.headers.get("Authorization")

        if not auth_header:
            return jsonify({"error": "Authorization header is required"}), 401

        # Extract token from "Bearer <token>" format
        try:
            token = auth_header.split(" ")[1] if " " in auth_header else auth_header
        except IndexError:
            return jsonify({"error": "Invalid authorization header format"}), 401

        try:
            # Verify the JWT token with Supabase
            user_response = supabase.auth.get_user(token)
            request.user = user_response.user
        except Exception as e:
            return jsonify({"error": f"Authentication failed: {str(e)}"}), 401

        return await f(*args, **kwargs)

    return decorated_function


async def get_user_context(user_id: str) -> Optional[str]:
    """
    Fetch user context from Supabase.

    Args:
        user_id: The user's UUID

    Returns:
        User context string or None if not found
    """
    try:
        # Fetch user context from the profiles table
        response = supabase.table("profiles").select("context").eq("id", user_id).single().execute()

        if response.data:
            return response.data.get("context", "")
        return None
    except Exception as e:
        print(f"Error fetching user context: {e}")
        return None


@traceable
async def generate_random_phrase(words: list[str], user_context: str, model: str = "llama-3.3") -> PhraseOutput:
    """
    Generate a random phrase using the RandomPhraseCrew.

    Args:
        words: List of words to use in the phrase
        user_context: User context to personalize the phrase
        model: The AI model to use (gpt-4, gpt-4o, or llama-3.3)

    Returns:
        PhraseOutput with phrase and words used
    """
    inputs = {
        'words': jsonify(words).get_data(as_text=True),
        'user_context': jsonify(user_context).get_data(as_text=True)
    }

    # Note: RandomPhraseCrew uses @CrewBase which doesn't support dynamic model yet
    # For now, it will use the default model. To support model selection,
    # RandomPhraseCrew would need to be refactored
    result = await RandomPhraseCrew().crew().kickoff_async(inputs=inputs)

    # CrewAI returns a result with a .pydantic attribute containing the Pydantic model
    if hasattr(result, 'pydantic'):
        return result.pydantic

    # Fallback - return a basic PhraseOutput
    return PhraseOutput(phrase=str(result), words=words)


@app.route("/health", methods=["GET"])
async def health():
    """Health check endpoint."""
    return jsonify({"status": "healthy"}), 200


@app.route("/api/random-phrase", methods=["POST"])
@require_auth
async def get_random_phrase():
    """
    Generate a random phrase based on provided words and user context.

    Request body:
        {
            "words": ["word1", "word2", ...],
            "model": "gpt-4" | "gpt-4o" | "llama-3.3" (optional, defaults to llama-3.3)
        }

    Headers:
        Authorization: Bearer <jwt_token>

    Response:
        {
            "phrase": "generated phrase",
            "words_used": ["word1", "word2"]
        }
    """
    try:
        # Get words from request body
        data = request.get_json()

        if not data or "words" not in data:
            return jsonify({"error": "Request body must include 'words' array"}), 400

        words = data.get("words", [])
        model = data.get("model", "llama-3.3")

        # Validate model
        if model not in ["gpt-4", "gpt-4o", "llama-3.3"]:
            return jsonify({"error": "Invalid model. Must be one of: gpt-4, gpt-4o, llama-3.3"}), 400

        if not isinstance(words, list) or len(words) == 0:
            return jsonify({"error": "'words' must be a non-empty array"}), 400

        # Get user context from Supabase
        user_id = request.user.id
        user_context = await get_user_context(user_id)

        # Generate the phrase
        result = await generate_random_phrase(words, user_context or "", model)

        return jsonify(result.model_dump()), 200

    except Exception as e:
        return jsonify({"error": f"An error occurred: {str(e)}"}), 500


def fetch_article_content(url: str) -> str:
    """
    Fetch and extract text content from a given URL.
    
    Args:
        url: The URL of the article to fetch
    
    Returns:
        Extracted text content from the article
    """
    try:
        # Add headers to avoid being blocked by some websites
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
        
        response = requests.get(url, headers=headers, timeout=10)
        response.raise_for_status()
        
        # Parse HTML
        soup = BeautifulSoup(response.content, 'html.parser')
        
        # Remove script and style elements
        for script in soup(["script", "style", "nav", "header", "footer", "aside"]):
            script.decompose()
        
        # Get text content
        text = soup.get_text()
        
        # Clean up whitespace
        lines = (line.strip() for line in text.splitlines())
        chunks = (phrase.strip() for line in lines for phrase in line.split("  "))
        text = ' '.join(chunk for chunk in chunks if chunk)
        
        return text
    except Exception as e:
        raise Exception(f"Failed to fetch article: {str(e)}")


@traceable
async def analyze_article_words(article_content: str, model: str = "llama-3.3") -> dict:
    """
    Analyze article content and extract words with CEFR levels.
    
    Args:
        article_content: The text content of the article
        model: The AI model to use (gpt-4, gpt-4o, or llama-3.3)
    
    Returns:
        Dictionary with analyzed words and their levels
    """
    inputs = {
        'article_content': article_content
    }
    
    crew = ArticleAnalysisCrew(model=model)
    result = crew.run(inputs=inputs)
    
    # Parse the result - CrewAI returns raw text
    result_text = str(result)
    
    # Try to extract JSON from the result
    try:
        # Find JSON in the response
        json_match = re.search(r'\{.*\}', result_text, re.DOTALL)
        if json_match:
            json_str = json_match.group(0)
            parsed_result = json.loads(json_str)
            return parsed_result
        else:
            # If no JSON found, return empty result
            return {"words": []}
    except json.JSONDecodeError:
        return {"words": []}


@app.route("/api/analyze-article", methods=["POST"])
@require_auth
async def analyze_article():
    """
    Analyze an article from a URL and extract unique words with CEFR levels.
    
    Request body:
        {
            "url": "https://example.com/article",
            "model": "gpt-4" | "gpt-4o" | "llama-3.3" (optional, defaults to llama-3.3)
        }
    
    Headers:
        Authorization: Bearer <jwt_token>
    
    Response:
        {
            "words": [
                {"word": "example", "level": "B1"},
                {"word": "analyze", "level": "B2"}
            ]
        }
    """
    try:
        data = request.get_json()
        
        if not data or "url" not in data:
            return jsonify({"error": "Request body must include 'url' field"}), 400
        
        url = data.get("url", "")
        model = data.get("model", "llama-3.3")
        
        # Validate model
        if model not in ["gpt-4", "gpt-4o", "llama-3.3"]:
            return jsonify({"error": "Invalid model. Must be one of: gpt-4, gpt-4o, llama-3.3"}), 400
        
        if not url or not url.startswith(("http://", "https://")):
            return jsonify({"error": "Invalid URL format"}), 400
        
        # Fetch article content
        article_content = fetch_article_content(url)
        
        if not article_content:
            return jsonify({"error": "No content could be extracted from the article"}), 400
        
        # Analyze the article with selected model
        result = await analyze_article_words(article_content, model)
        
        return jsonify(result), 200
        
    except Exception as e:
        return jsonify({"error": f"An error occurred: {str(e)}"}), 500


@traceable
async def translate_words(words: list[str], model: str = "llama-3.3") -> dict:
    """
    Translate English words to Polish using AI.
    
    Args:
        words: List of English words to translate
        model: The AI model to use
    
    Returns:
        Dictionary with translations
    """
    # Format words as a comma-separated list
    words_str = ", ".join(words)
    
    inputs = {
        'words': words_str
    }
    
    crew = TranslationCrew(model=model)
    result = crew.run(inputs=inputs)
    
    # Parse the result
    result_text = str(result)
    
    # Try to extract JSON from the result
    try:
        json_match = re.search(r'\{.*\}', result_text, re.DOTALL)
        if json_match:
            json_str = json_match.group(0)
            parsed_result = json.loads(json_str)
            return parsed_result
        else:
            return {"translations": []}
    except json.JSONDecodeError:
        return {"translations": []}


@app.route("/api/save-words", methods=["POST"])
@require_auth
async def save_words():
    """
    Save analyzed words to the database with Polish translations.
    
    Request body:
        {
            "words": [
                {"word": "example", "level": "B1"},
                {"word": "analyze", "level": "B2"}
            ],
            "model": "gpt-4" | "gpt-4o" | "llama-3.3" (optional, defaults to llama-3.3)
        }
    
    Headers:
        Authorization: Bearer <jwt_token>
    
    Response:
        {
            "success": true,
            "saved_count": 10,
            "skipped_count": 2,
            "message": "Successfully saved 10 words"
        }
    """
    try:
        data = request.get_json()
        
        if not data or "words" not in data:
            return jsonify({"error": "Request body must include 'words' array"}), 400
        
        words_data = data.get("words", [])
        model = data.get("model", "llama-3.3")
        
        if not isinstance(words_data, list) or len(words_data) == 0:
            return jsonify({"error": "'words' must be a non-empty array"}), 400
        
        # Validate model
        if model not in ["gpt-4", "gpt-4o", "llama-3.3"]:
            return jsonify({"error": "Invalid model. Must be one of: gpt-4, gpt-4o, llama-3.3"}), 400
        
        # Extract English words for translation
        english_words = [w["word"] for w in words_data]
        
        # Translate words to Polish
        translation_result = await translate_words(english_words, model)
        translations = translation_result.get("translations", [])
        
        # Create a mapping of English to Polish
        translation_map = {t["english"]: t["polish"] for t in translations}
        
        # Save words to database
        saved_count = 0
        skipped_count = 0
        
        for word_item in words_data:
            word_english = word_item["word"]
            level = word_item["level"]
            word_polish = translation_map.get(word_english, "")
            
            # Skip if no translation found
            if not word_polish:
                skipped_count += 1
                continue
            
            try:
                # Check if word already exists
                existing = supabase.table("words")\
                    .select("id")\
                    .eq("word_original", word_english)\
                    .execute()
                
                if existing.data and len(existing.data) > 0:
                    # Update existing word
                    supabase.table("words")\
                        .update({
                            "word_translation": word_polish,
                            "level": level
                        })\
                        .eq("word_original", word_english)\
                        .execute()
                else:
                    # Insert new word
                    supabase.table("words")\
                        .insert({
                            "word_original": word_english,
                            "lang_original": "en",
                            "word_translation": word_polish,
                            "lang_translation": "pl",
                            "level": level
                        })\
                        .execute()
                
                saved_count += 1
            except Exception as e:
                print(f"Error saving word '{word_english}': {e}")
                skipped_count += 1
                continue
        
        return jsonify({
            "success": True,
            "saved_count": saved_count,
            "skipped_count": skipped_count,
            "message": f"Successfully saved {saved_count} words"
        }), 200
        
    except Exception as e:
        return jsonify({"error": f"An error occurred: {str(e)}"}), 500


if __name__ == "__main__":
    # Run the Flask app
    port = int(os.getenv("PORT", 8000))
    app.run(host="0.0.0.0", port=port, debug=True)
