import { useState } from 'react'
import { IconAnalyze, IconLoader2, IconAlertCircle, IconDeviceFloppy } from '@tabler/icons-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useArticleAnalysis } from '@/hooks/use-article-analysis'
import { ModelSelector, type ModelType } from '@/components/model-selector'
import { saveWords } from '@/lib/ai-service'
import { toast } from 'sonner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

const LEVEL_COLORS: Record<string, string> = {
  A1: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  A2: 'bg-green-200 text-green-900 dark:bg-green-800 dark:text-green-100',
  B1: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  B2: 'bg-blue-200 text-blue-900 dark:bg-blue-800 dark:text-blue-100',
  C1: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
  C2: 'bg-purple-200 text-purple-900 dark:bg-purple-800 dark:text-purple-100',
}

const LEVEL_DESCRIPTIONS: Record<string, string> = {
  A1: 'Beginner',
  A2: 'Elementary',
  B1: 'Intermediate',
  B2: 'Upper Intermediate',
  C1: 'Advanced',
  C2: 'Mastery',
}

export default function ArticlesAnalysis() {
  const [url, setUrl] = useState('')
  const [selectedModel, setSelectedModel] = useState<ModelType>('llama-3.3')
  const [isSaving, setIsSaving] = useState(false)
  const { analyze, isLoading, error, result } = useArticleAnalysis()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (url.trim()) {
      analyze(url, selectedModel)
    }
  }

  const handleSaveToDatabase = async () => {
    if (!result || !result.words.length) {
      return
    }

    setIsSaving(true)
    try {
      const response = await saveWords(result.words, selectedModel)
      toast.success(response.message, {
        description: response.skipped_count > 0 
          ? `Skipped ${response.skipped_count} words (no translation or error)`
          : undefined
      })
    } catch (err) {
      toast.error('Failed to save words', {
        description: err instanceof Error ? err.message : 'Unknown error occurred'
      })
    } finally {
      setIsSaving(false)
    }
  }

  const groupedByLevel = result?.words.reduce((acc, word) => {
    const level = word.level.toUpperCase()
    if (!acc[level]) {
      acc[level] = []
    }
    acc[level].push(word.word)
    return acc
  }, {} as Record<string, string[]>)

  const sortedLevels = groupedByLevel 
    ? Object.keys(groupedByLevel).sort((a, b) => {
        const order = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
        return order.indexOf(a) - order.indexOf(b)
      })
    : []

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Articles Analysis</h1>
        <p className="text-muted-foreground mt-2">
          Analyze English articles and discover word difficulty levels (CEFR)
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Analyze Article</CardTitle>
          <CardDescription>
            Enter the URL of an English article to extract and rate all unique words by CEFR level (A1-C2)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col md:flex-row gap-4">
              <Input
                type="url"
                placeholder="https://example.com/article"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="flex-1"
                disabled={isLoading}
                required
              />
              <ModelSelector
                value={selectedModel}
                onChange={setSelectedModel}
                disabled={isLoading}
                showLabel={false}
              />
              <Button type="submit" disabled={isLoading} className="md:w-auto">
                {isLoading ? (
                  <>
                    <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <IconAnalyze className="mr-2 h-4 w-4" />
                    Analyze
                  </>
                )}
              </Button>
            </div>
          </form>

          {error && (
            <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-start gap-2">
              <IconAlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-red-800 dark:text-red-200">{error}</div>
            </div>
          )}
        </CardContent>
      </Card>

      {result && result.words.length > 0 && (
        <>
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle>Analysis Summary</CardTitle>
                  <CardDescription>
                    Found {result.words.length} unique words across {sortedLevels.length} CEFR levels
                  </CardDescription>
                </div>
                <Button 
                  onClick={handleSaveToDatabase} 
                  disabled={isSaving}
                  className="flex items-center gap-2"
                >
                  {isSaving ? (
                    <>
                      <IconLoader2 className="h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <IconDeviceFloppy className="h-4 w-4" />
                      Save to Database
                    </>
                  )}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {sortedLevels.map((level) => (
                  <div key={level} className="text-center">
                    <Badge className={`${LEVEL_COLORS[level]} text-lg px-3 py-1`}>
                      {level}
                    </Badge>
                    <div className="text-sm text-muted-foreground mt-1">
                      {LEVEL_DESCRIPTIONS[level]}
                    </div>
                    <div className="text-2xl font-bold mt-1">
                      {groupedByLevel![level].length}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Word List</CardTitle>
              <CardDescription>
                All unique words sorted by CEFR difficulty level
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[100px]">Level</TableHead>
                      <TableHead>Words</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedLevels.map((level) => (
                      <TableRow key={level}>
                        <TableCell>
                          <Badge className={LEVEL_COLORS[level]}>
                            {level}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-2">
                            {groupedByLevel![level]
                              .sort((a, b) => a.localeCompare(b))
                              .map((word) => (
                                <span
                                  key={word}
                                  className="px-2 py-1 bg-muted rounded text-sm"
                                >
                                  {word}
                                </span>
                              ))}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {result && result.words.length === 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-muted-foreground">
              No words were extracted from the article. Please try a different URL.
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

