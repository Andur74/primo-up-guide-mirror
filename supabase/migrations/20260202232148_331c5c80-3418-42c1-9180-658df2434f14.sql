-- Add new columns to kpi_weekly_data for monthly tracking
ALTER TABLE kpi_weekly_data 
ADD COLUMN IF NOT EXISTS month_number INTEGER,
ADD COLUMN IF NOT EXISTS week_in_month INTEGER,
ADD COLUMN IF NOT EXISTS is_month_end BOOLEAN DEFAULT false;

-- Add check constraint for week_in_month (1-5)
ALTER TABLE kpi_weekly_data
ADD CONSTRAINT kpi_weekly_data_week_in_month_check CHECK (week_in_month IS NULL OR (week_in_month >= 1 AND week_in_month <= 5));

-- Create index for faster lookups by month
CREATE INDEX IF NOT EXISTS idx_kpi_weekly_data_month ON kpi_weekly_data(year, month_number);

-- Add unique constraint for clinic+month+week_in_month combination
ALTER TABLE kpi_weekly_data
ADD CONSTRAINT kpi_weekly_data_clinic_month_week_unique UNIQUE (clinic_id, year, month_number, week_in_month);