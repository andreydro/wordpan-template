import { useState, useCallback, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import type { Database } from '@/lib/database.types'

type Word = Database['public']['Tables']['words']['Row']

export interface UseFlashcardsReturn {
  currentWord: Word | null
  userAnswer: string
  showAnswer: boolean
  isCorrect: boolean | null
  loading: boolean
  error: Error | null
  totalCards: number
  currentIndex: number
  score: number
  handleSubmit: () => void
  handleNext: () => void
  handleReveal: () => void
  setUserAnswer: (answer: string) => void
  resetSession: () => void
}

/**
 * Custom hook to manage flashcard learning session
 * Shows translation (Polish) and user guesses original (English)
 */
export function useFlashcards(): UseFlashcardsReturn {
  const [words, setWords] = useState<Word[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [userAnswer, setUserAnswer] = useState('')
  const [showAnswer, setShowAnswer] = useState(false)
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const [score, setScore] = useState(0)

  const currentWord = words[currentIndex] || null

  // Fetch random words for flashcard session
  const fetchWords = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      // Fetch words that have translations
      const { data: allWords, error: wordsError } = await supabase
        .from('words')
        .select('*')
        .not('word_translation', 'is', null)
        .limit(200) // Get a larger sample to shuffle from

      if (wordsError) {
        throw new Error(`Failed to fetch words: ${wordsError.message}`)
      }

      if (!allWords || allWords.length === 0) {
        throw new Error('No words with translations found in the database')
      }

      // Shuffle and take 20 cards for the session
      const shuffled = [...allWords].sort(() => 0.5 - Math.random())
      const sessionWords = shuffled.slice(0, Math.min(20, allWords.length))

      setWords(sessionWords)
    } catch (err) {
      const error = err instanceof Error ? err : new Error('An unknown error occurred')
      setError(error)
      console.error('Error fetching flashcards:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  // Initialize on mount
  useEffect(() => {
    fetchWords()
  }, [fetchWords])

  // Handle answer submission
  const handleSubmit = useCallback(() => {
    if (!currentWord || showAnswer) return

    const normalizedAnswer = userAnswer.trim().toLowerCase()
    const normalizedOriginal = currentWord.word_original.toLowerCase()
    
    const correct = normalizedAnswer === normalizedOriginal
    setIsCorrect(correct)
    setShowAnswer(true)
    
    if (correct) {
      setScore(prev => prev + 1)
    }
  }, [currentWord, userAnswer, showAnswer])

  // Move to next card
  const handleNext = useCallback(() => {
    if (currentIndex < words.length - 1) {
      setCurrentIndex(prev => prev + 1)
      setUserAnswer('')
      setShowAnswer(false)
      setIsCorrect(null)
    }
  }, [currentIndex, words.length])

  // Reveal answer without submitting
  const handleReveal = useCallback(() => {
    setShowAnswer(true)
    setIsCorrect(null) // Don't mark as correct or incorrect
  }, [])

  // Reset the entire session
  const resetSession = useCallback(() => {
    setCurrentIndex(0)
    setUserAnswer('')
    setShowAnswer(false)
    setIsCorrect(null)
    setScore(0)
    fetchWords()
  }, [fetchWords])

  return {
    currentWord,
    userAnswer,
    showAnswer,
    isCorrect,
    loading,
    error,
    totalCards: words.length,
    currentIndex,
    score,
    handleSubmit,
    handleNext,
    handleReveal,
    setUserAnswer,
    resetSession,
  }
}

