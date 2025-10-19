import { IconCpu } from '@tabler/icons-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'

export type ModelType = 'gpt-4' | 'gpt-4o' | 'llama-3.3'

interface ModelSelectorProps {
  value: ModelType
  onChange: (value: ModelType) => void
  disabled?: boolean
  showLabel?: boolean
}

const MODEL_OPTIONS = [
  { value: 'gpt-4' as const, label: 'GPT-4', description: 'OpenAI GPT-4' },
  { value: 'gpt-4o' as const, label: 'GPT-4o', description: 'OpenAI GPT-4o (Optimized)' },
  { value: 'llama-3.3' as const, label: 'Llama 3.3', description: 'Meta Llama 3.3 70B' },
]

export function ModelSelector({ value, onChange, disabled = false, showLabel = true }: ModelSelectorProps) {
  return (
    <div className="flex flex-col gap-2">
      {showLabel && (
        <Label htmlFor="model-select" className="flex items-center gap-2">
          <IconCpu className="h-4 w-4" />
          AI Model
        </Label>
      )}
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger id="model-select" className="w-full md:w-[240px]">
          <SelectValue placeholder="Select model" />
        </SelectTrigger>
        <SelectContent>
          {MODEL_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              <div className="flex flex-col">
                <span className="font-medium">{option.label}</span>
                <span className="text-xs text-muted-foreground">{option.description}</span>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

export { MODEL_OPTIONS }

