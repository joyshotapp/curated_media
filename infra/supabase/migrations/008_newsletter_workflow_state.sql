ALTER TABLE public.newsletters
  ADD COLUMN IF NOT EXISTS proposal_id uuid REFERENCES public.content_proposals(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS subject text,
  ADD COLUMN IF NOT EXISTS generated_by text,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'draft',
  ADD COLUMN IF NOT EXISTS review_result jsonb,
  ADD COLUMN IF NOT EXISTS manual_check jsonb,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_newsletters_status
  ON public.newsletters(status, generated_at DESC);

CREATE INDEX IF NOT EXISTS idx_newsletters_proposal_id
  ON public.newsletters(proposal_id);
