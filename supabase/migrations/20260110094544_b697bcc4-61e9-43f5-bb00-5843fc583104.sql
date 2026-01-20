-- Update thumbnails bucket to allow larger files (50MB)
UPDATE storage.buckets 
SET file_size_limit = 52428800 
WHERE id = 'thumbnails';

-- Also update videos bucket if exists
UPDATE storage.buckets 
SET file_size_limit = 104857600 
WHERE id = 'videos';