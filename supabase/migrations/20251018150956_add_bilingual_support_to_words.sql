-- Add bilingual support to words table
-- Transform from single 'word' column to generic bilingual structure with language keys

-- Add new columns with generic naming
ALTER TABLE public.words
  ADD COLUMN word_original text,
  ADD COLUMN lang_original text DEFAULT 'en' NOT NULL,
  ADD COLUMN word_translation text,
  ADD COLUMN lang_translation text DEFAULT 'pl' NOT NULL;

-- Copy existing data from 'word' to 'word_original'
UPDATE public.words
SET word_original = word;

-- Make word_original NOT NULL after data migration
ALTER TABLE public.words
  ALTER COLUMN word_original SET NOT NULL;

-- Drop the old 'word' column
ALTER TABLE public.words
  DROP COLUMN word;

-- Add comment to table for documentation
COMMENT ON TABLE public.words IS 'Bilingual word storage supporting any two languages';
COMMENT ON COLUMN public.words.word_original IS 'Word in the original language';
COMMENT ON COLUMN public.words.lang_original IS 'Language key for the original language (e.g., en, pl, es)';
COMMENT ON COLUMN public.words.word_translation IS 'Word in the translation language';
COMMENT ON COLUMN public.words.lang_translation IS 'Language key for the translation language (e.g., en, pl, es)';

