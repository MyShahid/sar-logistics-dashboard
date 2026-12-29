CREATE TABLE public.shipments (
  id             SERIAL PRIMARY KEY,
  job_no         TEXT UNIQUE NOT NULL,
  booking_date   DATE NOT NULL,
  branch         TEXT NOT NULL,
  zone           TEXT NOT NULL,
  salesperson    TEXT NOT NULL,
  customer       TEXT NOT NULL,
  mode           TEXT NOT NULL CHECK (mode IN ('Sea', 'Air')),
  direction      TEXT NOT NULL CHECK (direction IN ('Import', 'Export')),
  origin         TEXT NOT NULL,
  destination    TEXT NOT NULL,
  revenue        NUMERIC(12,2) NOT NULL DEFAULT 0,
  cost           NUMERIC(12,2) NOT NULL DEFAULT 0,
  currency       TEXT NOT NULL DEFAULT 'INR',
  revenue_inr    NUMERIC(12,2) NOT NULL DEFAULT 0,
  cost_inr       NUMERIC(12,2) NOT NULL DEFAULT 0,
  invoice_date   DATE,
  payment_date   DATE,
  status         TEXT NOT NULL CHECK (status IN ('Delivered', 'In transit', 'Booked', 'Cancelled')),
  is_duplicate   BOOLEAN DEFAULT FALSE,
  cleaning_flags JSONB DEFAULT '[]'
);

CREATE INDEX shipments_zone_idx         ON public.shipments (zone);
CREATE INDEX shipments_branch_idx       ON public.shipments (branch);
CREATE INDEX shipments_status_idx       ON public.shipments (status);
CREATE INDEX shipments_mode_idx         ON public.shipments (mode);
CREATE INDEX shipments_direction_idx    ON public.shipments (direction);
CREATE INDEX shipments_booking_date_idx ON public.shipments (booking_date);

ALTER TABLE public.shipments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read" ON public.shipments
  FOR SELECT USING (true);

-- Explicit grants: RLS policies only apply once a role has table privileges.
GRANT SELECT ON public.shipments TO anon, authenticated;
GRANT ALL ON public.shipments TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.shipments_id_seq TO service_role;
