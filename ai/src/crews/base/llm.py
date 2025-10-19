import os
from crewai import LLM
from typing import Literal

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")

ModelType = Literal["gpt-4", "gpt-4o", "llama-3.3"]

# Define available models
AVAILABLE_MODELS = {
    "gpt-4": LLM(api_key=OPENAI_API_KEY, model="gpt-4"),
    "gpt-4o": LLM(api_key=OPENAI_API_KEY, model="gpt-4o"),
    "llama-3.3": LLM(api_key=GROQ_API_KEY, model="groq/llama-3.3-70b-versatile"),
}

# Default model
DEFAULT_MODEL = "llama-3.3"
DEFAULT_LLM = AVAILABLE_MODELS[DEFAULT_MODEL]


def get_llm(model: str = DEFAULT_MODEL) -> LLM:
    """
    Get LLM instance for the specified model.
    
    Args:
        model: Model name (gpt-4, gpt-4o, or llama-3.3)
    
    Returns:
        LLM instance for the specified model
    """
    return AVAILABLE_MODELS.get(model, DEFAULT_LLM)
