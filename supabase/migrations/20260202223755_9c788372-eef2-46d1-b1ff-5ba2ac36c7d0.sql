-- Add structured rating fields to tutor reports for better OKR analytics
ALTER TABLE public.egoless_tutor_reports
ADD COLUMN theme_coverage INTEGER CHECK (theme_coverage BETWEEN 1 AND 5),
ADD COLUMN participant_engagement INTEGER CHECK (participant_engagement BETWEEN 1 AND 5),
ADD COLUMN method_adherence INTEGER CHECK (method_adherence BETWEEN 1 AND 5),
ADD COLUMN improvement_vs_previous INTEGER CHECK (improvement_vs_previous BETWEEN 1 AND 5);

-- Add comments for documentation
COMMENT ON COLUMN public.egoless_tutor_reports.theme_coverage IS 'Rating 1-5: How well the monthly theme was covered during the session';
COMMENT ON COLUMN public.egoless_tutor_reports.participant_engagement IS 'Rating 1-5: Level of active participant engagement';
COMMENT ON COLUMN public.egoless_tutor_reports.method_adherence IS 'Rating 1-5: Adherence to Egoless methodology';
COMMENT ON COLUMN public.egoless_tutor_reports.improvement_vs_previous IS 'Rating 1-5: Improvement compared to previous session';