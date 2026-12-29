CREATE TABLE public.enquiries (
  id              UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  date            DATE NOT NULL DEFAULT CURRENT_DATE,
  customer_name   TEXT NOT NULL,
  contact_email   TEXT,
  source          TEXT NOT NULL CHECK (source IN ('Website', 'Referral', 'Cold Call', 'LinkedIn', 'Other')),
  mode            TEXT NOT NULL CHECK (mode IN ('Sea', 'Air')),
  origin          TEXT NOT NULL,
  destination     TEXT NOT NULL,
  cargo_type      TEXT,
  estimated_value NUMERIC(12,2) DEFAULT 0,
  stage           TEXT NOT NULL DEFAULT 'New' CHECK (stage IN ('New', 'Quoted', 'Follow-up', 'Won', 'Lost')),
  notes           TEXT,
  salesperson     TEXT NOT NULL,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER enquiries_set_updated_at
  BEFORE UPDATE ON public.enquiries
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all operations" ON public.enquiries
  FOR ALL USING (true);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.enquiries TO anon, authenticated;
GRANT ALL ON public.enquiries TO service_role;
