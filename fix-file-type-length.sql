-- Fix file_type field length issue
-- This migration increases the file_type field length to accommodate longer MIME types

-- Current issue: file_type VARCHAR(50) is too short for some MIME types
-- Example: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' = 74 chars

-- Step 1: First, we need to drop the view that depends on the file_type column
DROP VIEW IF EXISTS meeting_details CASCADE;

-- Step 2: Now we can alter the column type
ALTER TABLE meetings
ALTER COLUMN file_type TYPE VARCHAR(100);

-- Step 3: Recreate the meeting_details view with the updated column
CREATE VIEW meeting_details AS
SELECT
    m.id,
    m.title,
    m.meeting_date,
    m.meeting_type,
    m.duration_minutes,
    m.location_platform,
    m.original_transcript,
    m.original_filename,
    m.file_size,
    m.file_type,
    m.is_deleted,
    m.created_at,
    m.updated_at,
    COUNT(DISTINCT mp.participant_id) as participants_count,
    COUNT(DISTINCT s.id) as summaries_count,
    COUNT(DISTINCT mt.tag_id) as tags_count,
    CASE WHEN COUNT(s.id) > 0 THEN true ELSE false END as has_summary
FROM meetings m
LEFT JOIN meeting_participants mp ON m.id = mp.meeting_id
LEFT JOIN summaries s ON m.id = s.meeting_id
LEFT JOIN meeting_tags mt ON m.id = mt.meeting_id
WHERE m.is_deleted = false
GROUP BY m.id, m.title, m.meeting_date, m.meeting_type, m.duration_minutes,
         m.location_platform, m.original_transcript, m.original_filename,
         m.file_size, m.file_type, m.is_deleted, m.created_at, m.updated_at;

-- Verify the change
SELECT 
    column_name,
    data_type,
    character_maximum_length
FROM information_schema.columns 
WHERE table_name = 'meetings' 
    AND column_name = 'file_type';

-- Test with a long file type to ensure it works
-- (This is just a test - will be cleaned up)
INSERT INTO meetings (
    title,
    meeting_date,
    meeting_type,
    original_transcript,
    original_filename,
    file_size,
    file_type
) VALUES (
    'File Type Length Test',
    NOW(),
    'other',
    'Test transcript for file type length validation.',
    'test.docx',
    1000,
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
) RETURNING id, file_type, length(file_type) as file_type_length;

-- Clean up test data
DELETE FROM meetings WHERE title = 'File Type Length Test';

-- Show current schema for verification (standard SQL)
SELECT
    column_name,
    data_type,
    character_maximum_length,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'meetings'
    AND table_schema = 'public'
ORDER BY ordinal_position;
