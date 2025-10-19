import { supabase } from './supabase'

const AI_SERVICE_URL = import.meta.env.VITE_AI_SERVICE_URL || 'http://localhost:8000'

export interface RandomPhraseResponse {
  phrase: string
  words_used: string[]
}

export interface WordAnalysis {
  word: string
  level: string
}

export interface ArticleAnalysisResponse {
  words: WordAnalysis[]
}

export interface SaveWordsResponse {
  success: boolean
  saved_count: number
  skipped_count: number
  message: string
}

/**
 * Generate a random phrase using the AI service
 * @param words - Array of words to use in the phrase
 * @param model - AI model to use (gpt-4, gpt-4o, or llama-3.3)
 * @returns Promise with the generated phrase and words used
 */
export async function generateRandomPhrase(words: string[], model: string = 'llama-3.3'): Promise<RandomPhraseResponse> {
  // Get the current session token
  const { data: { session } } = await supabase.auth.getSession()

  if (!session) {
    throw new Error('User must be authenticated to generate phrases')
  }

  const response = await fetch(`${AI_SERVICE_URL}/api/random-phrase`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({ words, model }),
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))
    throw new Error(errorData.error || `Failed to generate phrase: ${response.statusText}`)
  }

  return response.json()
}

/**
 * Analyze an article from a URL and extract unique words with CEFR levels
 * @param url - URL of the article to analyze
 * @param model - AI model to use (gpt-4, gpt-4o, or llama-3.3)
 * @returns Promise with the analyzed words and their CEFR levels
 */
export async function analyzeArticle(url: string, model: string = 'llama-3.3'): Promise<ArticleAnalysisResponse> {
  // Get the current session token
  const { data: { session } } = await supabase.auth.getSession()

  if (!session) {
    throw new Error('User must be authenticated to analyze articles')
  }

  const response = await fetch(`${AI_SERVICE_URL}/api/analyze-article`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({ url, model }),
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))
    throw new Error(errorData.error || `Failed to analyze article: ${response.statusText}`)
  }

  return response.json()
}

/**
 * Save analyzed words to database with Polish translations
 * @param words - Array of words with their CEFR levels
 * @param model - AI model to use for translation (gpt-4, gpt-4o, or llama-3.3)
 * @returns Promise with save results
 */
export async function saveWords(words: WordAnalysis[], model: string = 'llama-3.3'): Promise<SaveWordsResponse> {
  // Get the current session token
  const { data: { session } } = await supabase.auth.getSession()

  if (!session) {
    throw new Error('User must be authenticated to save words')
  }

  const response = await fetch(`${AI_SERVICE_URL}/api/save-words`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({ words, model }),
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))
    throw new Error(errorData.error || `Failed to save words: ${response.statusText}`)
  }

  return response.json()
}
