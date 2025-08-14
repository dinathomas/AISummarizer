-- Test Database Setup
-- Run this after the main migration to verify everything is working

-- Check if all tables exist
SELECT 
    table_name,
    table_type
FROM information_schema.tables 
WHERE table_schema = 'public' 
    AND table_name IN ('meetings', 'participants', 'meeting_participants', 'summaries', 'tags', 'meeting_tags')
ORDER BY table_name;

-- Check if custom types exist
SELECT 
    typname as type_name,
    typtype as type_type
FROM pg_type 
WHERE typname IN ('meeting_type_enum', 'summary_type_enum');

-- Check if extensions are enabled
SELECT 
    extname as extension_name,
    extversion as version
FROM pg_extension 
WHERE extname IN ('uuid-ossp', 'pg_trgm');

-- Test basic functionality with a sample insert and select
-- (This will be cleaned up after testing)
INSERT INTO meetings (
    title,
    meeting_date,
    meeting_type,
    original_transcript,
    original_filename,
    file_size,
    file_type
) VALUES (
    'Database Test Meeting',
    NOW(),
    'team_standup',
    'This is a test transcript to verify database functionality.',
    'test.txt',
    100,
    'text/plain'
) RETURNING id, title, created_at;

-- Clean up test data
DELETE FROM meetings WHERE title = 'Database Test Meeting';

-- Show table counts (should all be 0 after cleanup)
SELECT 
    'meetings' as table_name, COUNT(*) as row_count FROM meetings
UNION ALL
SELECT 
    'participants' as table_name, COUNT(*) as row_count FROM participants
UNION ALL
SELECT 
    'summaries' as table_name, COUNT(*) as row_count FROM summaries
UNION ALL
SELECT 
    'tags' as table_name, COUNT(*) as row_count FROM tags;
