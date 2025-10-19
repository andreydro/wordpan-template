import { useFlashcards } from '@/hooks/use-flashcards'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { IconCheck, IconX, IconEye, IconRefresh } from '@tabler/icons-react'

export default function FlashcardsPage() {
  const {
    currentWord,
    userAnswer,
    showAnswer,
    isCorrect,
    loading,
    error,
    totalCards,
    currentIndex,
    score,
    handleSubmit,
    handleNext,
    handleReveal,
    setUserAnswer,
    resetSession,
  } = useFlashcards()

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !showAnswer) {
      handleSubmit()
    } else if (e.key === 'Enter' && showAnswer) {
      handleNext()
    }
  }

  const isSessionComplete = currentIndex >= totalCards - 1 && showAnswer
  const accuracy = totalCards > 0 ? Math.round((score / totalCards) * 100) : 0

  return (
    <div className="container mx-auto py-8">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Flashcards</CardTitle>
                <CardDescription>
                  See the Polish word, guess the English translation
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={resetSession}
                className="gap-2"
              >
                <IconRefresh className="h-4 w-4" />
                New Session
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {/* Progress Bar */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  Card {currentIndex + 1} of {totalCards}
                </span>
                <span className="font-medium">
                  Score: {score}/{totalCards}
                </span>
              </div>
              <div className="w-full bg-secondary h-2 rounded-full overflow-hidden">
                <div
                  className="bg-primary h-full transition-all duration-300"
                  style={{ width: `${((currentIndex + 1) / totalCards) * 100}%` }}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Main Flashcard Card */}
        {loading ? (
          <Card>
            <CardContent className="pt-6 space-y-4">
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-10 w-full" />
            </CardContent>
          </Card>
        ) : error ? (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center space-y-2">
                <p className="text-destructive font-medium">Error loading flashcards</p>
                <p className="text-sm text-muted-foreground">{error.message}</p>
                <Button onClick={resetSession} variant="outline" className="mt-4">
                  Try Again
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : isSessionComplete ? (
          // Session Complete Screen
          <Card className="border-2 border-primary">
            <CardHeader>
              <CardTitle className="text-center text-2xl">🎉 Session Complete!</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="text-center space-y-4">
                <div className="space-y-2">
                  <p className="text-5xl font-bold">{accuracy}%</p>
                  <p className="text-muted-foreground">Accuracy</p>
                </div>
                <div className="flex justify-center gap-8">
                  <div className="text-center">
                    <p className="text-2xl font-semibold text-green-600">{score}</p>
                    <p className="text-sm text-muted-foreground">Correct</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-semibold text-red-600">{totalCards - score}</p>
                    <p className="text-sm text-muted-foreground">Incorrect</p>
                  </div>
                </div>
              </div>
              <Button onClick={resetSession} className="w-full gap-2">
                <IconRefresh className="h-4 w-4" />
                Start New Session
              </Button>
            </CardContent>
          </Card>
        ) : currentWord ? (
          // Active Flashcard
          <Card>
            <CardContent className="pt-6 space-y-6">
              {/* Language Indicator */}
              <div className="flex items-center justify-center gap-2">
                <Badge variant="secondary">
                  {currentWord.lang_translation.toUpperCase()}
                </Badge>
                <span className="text-muted-foreground">→</span>
                <Badge variant="outline">
                  {currentWord.lang_original.toUpperCase()}
                </Badge>
              </div>

              {/* Polish Word Display */}
              <div className="bg-muted rounded-lg p-8 min-h-[150px] flex items-center justify-center">
                <p className="text-4xl font-bold text-center">
                  {currentWord.word_translation || 'No translation available'}
                </p>
              </div>

              {/* Answer Input */}
              <div className="space-y-4">
                <div className="relative">
                  <Input
                    type="text"
                    placeholder="Type the English word..."
                    value={userAnswer}
                    onChange={(e) => setUserAnswer(e.target.value)}
                    onKeyPress={handleKeyPress}
                    disabled={showAnswer}
                    className={`text-lg ${
                      showAnswer
                        ? isCorrect === true
                          ? 'border-green-500 bg-green-50'
                          : isCorrect === false
                          ? 'border-red-500 bg-red-50'
                          : 'bg-muted'
                        : ''
                    }`}
                    autoFocus
                  />
                  {showAnswer && isCorrect !== null && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      {isCorrect ? (
                        <IconCheck className="h-6 w-6 text-green-600" />
                      ) : (
                        <IconX className="h-6 w-6 text-red-600" />
                      )}
                    </div>
                  )}
                </div>

                {/* Correct Answer Display */}
                {showAnswer && (
                  <div className="rounded-lg border bg-card p-4 space-y-2">
                    <p className="text-sm text-muted-foreground">Correct Answer:</p>
                    <p className="text-2xl font-semibold">{currentWord.word_original}</p>
                    {isCorrect === false && userAnswer && (
                      <p className="text-sm text-muted-foreground">
                        Your answer: <span className="text-red-600">{userAnswer}</span>
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2">
                {!showAnswer ? (
                  <>
                    <Button
                      onClick={handleSubmit}
                      disabled={!userAnswer.trim()}
                      className="flex-1"
                    >
                      Check Answer
                    </Button>
                    <Button
                      onClick={handleReveal}
                      variant="outline"
                      className="gap-2"
                    >
                      <IconEye className="h-4 w-4" />
                      Reveal
                    </Button>
                  </>
                ) : (
                  <Button
                    onClick={handleNext}
                    className="w-full"
                    disabled={currentIndex >= totalCards - 1}
                  >
                    {currentIndex >= totalCards - 1 ? 'Last Card' : 'Next Card'}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ) : null}

        {/* Instructions Card */}
        <Card className="border-muted">
          <CardContent className="pt-6">
            <div className="text-sm text-muted-foreground space-y-2">
              <p className="font-medium">How to use:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>You'll see a Polish word</li>
                <li>Type the English translation and press Enter or click "Check Answer"</li>
                <li>Click "Reveal" if you need to see the answer without submitting</li>
                <li>Complete all 20 cards to see your final score</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

