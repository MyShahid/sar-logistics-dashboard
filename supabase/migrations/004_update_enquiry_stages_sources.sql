-- Aligns the enquiry pipeline with the CRM: 'Follow-up' is replaced by
-- 'Contacted', and the lead sources are revised.
-- The new constraints fail if existing rows hold a retired value.
ALTER TABLE public.enquiries
  DROP CONSTRAINT enquiries_stage_check,
  ADD CONSTRAINT enquiries_stage_check
    CHECK (stage IN ('New', 'Contacted', 'Quoted', 'Won', 'Lost')),
  DROP CONSTRAINT enquiries_source_check,
  ADD CONSTRAINT enquiries_source_check
    CHECK (source IN ('Website', 'Referral', 'Cold Call', 'Trade Show', 'Existing Client'));
