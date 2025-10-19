-- Add CEFR level field to words table
-- CEFR levels: A1, A2, B1, B2, C1, C2

-- Add level column with constraint to ensure valid CEFR levels
ALTER TABLE public.words
  ADD COLUMN level text CHECK (level IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2'));

-- Add comment for documentation
COMMENT ON COLUMN public.words.level IS 'CEFR difficulty level (A1, A2, B1, B2, C1, C2)';

-- Create index on level for faster filtering
CREATE INDEX idx_words_level ON public.words(level);

