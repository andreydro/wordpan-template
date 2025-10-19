import { useState } from 'react'
import { analyzeArticle } from '@/lib/ai-service'

export interface WordAnalysis {
  word: string
  level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2'
}

export interface ArticleAnalysisResult {
  words: WordAnalysis[]
}

export function useArticleAnalysis() {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<ArticleAnalysisResult | null>(null)

  const analyze = async (url: string, model: string = 'llama-3.3') => {
    setIsLoading(true)
    setError(null)
    setResult(null)

    try {
      const data = await analyzeArticle(url, model)
      setResult(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze article')
    } finally {
      setIsLoading(false)
    }
  }

  const reset = () => {
    setResult(null)
    setError(null)
  }

  return {
    analyze,
    reset,
    isLoading,
    error,
    result,
  }
}

