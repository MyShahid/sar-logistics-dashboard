CREATE TABLE public.cleaning_log (
  id             SERIAL PRIMARY KEY,
  issue_number   INT NOT NULL,
  issue_title    TEXT NOT NULL,
  severity       TEXT NOT NULL CHECK (severity IN ('Critical', 'High', 'Medium', 'Low')),
  description    TEXT NOT NULL,
  rows_affected  INT NOT NULL,
  action_taken   TEXT NOT NULL CHECK (action_taken IN ('auto_fixed', 'flagged', 'excluded')),
  before_example JSONB,
  after_example  JSONB,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.cleaning_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read" ON public.cleaning_log
  FOR SELECT USING (true);

GRANT SELECT ON public.cleaning_log TO anon, authenticated;
GRANT ALL ON public.cleaning_log TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.cleaning_log_id_seq TO service_role;
