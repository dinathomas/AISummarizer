-- Meeting Management System Database Schema
-- PostgreSQL with Supabase Extensions

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- For text search

-- Create custom types
CREATE TYPE meeting_type_enum AS ENUM (
    'team_standup',
    'client_call', 
    'board_meeting',
    'one_on_one',
    'all_hands',
    'other'
);

CREATE TYPE summary_type_enum AS ENUM (
    'standard',
    'executive',
    'action_items',
    'key_decisions'
);

-- Main meetings table
CREATE TABLE meetings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(200) NOT NULL CHECK (length(trim(title)) > 0),
    meeting_date TIMESTAMPTZ NOT NULL,
    meeting_type meeting_type_enum NOT NULL,
    duration_minutes INTEGER CHECK (duration_minutes > 0 AND duration_minutes <= 1440), -- Max 24 hours
    location_platform VARCHAR(100),
    original_transcript TEXT NOT NULL CHECK (length(trim(original_transcript)) > 0),
    original_filename VARCHAR(255) NOT NULL,
    file_size INTEGER NOT NULL CHECK (file_size > 0),
    file_type VARCHAR(50) NOT NULL,
    is_deleted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Participants table (normalized to avoid duplication)
CREATE TABLE participants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL CHECK (length(trim(name)) > 0),
    email VARCHAR(255) UNIQUE CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Junction table for meeting participants
CREATE TABLE meeting_participants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    meeting_id UUID NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
    participant_id UUID NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    role VARCHAR(50) DEFAULT 'attendee', -- 'organizer', 'presenter', 'attendee', etc.
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(meeting_id, participant_id) -- Prevent duplicate participants per meeting
);

-- AI-generated summaries table
CREATE TABLE summaries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    meeting_id UUID NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
    summary_content TEXT NOT NULL CHECK (length(trim(summary_content)) > 0),
    summary_type summary_type_enum DEFAULT 'standard',
    openai_model VARCHAR(50) NOT NULL,
    original_length INTEGER NOT NULL CHECK (original_length > 0),
    summary_length INTEGER NOT NULL CHECK (summary_length > 0),
    compression_ratio INTEGER NOT NULL CHECK (compression_ratio >= 0 AND compression_ratio <= 100),
    token_usage INTEGER CHECK (token_usage > 0),
    generated_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tags for categorization and filtering
CREATE TABLE tags (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(50) NOT NULL UNIQUE CHECK (length(trim(name)) > 0),
    color VARCHAR(7) DEFAULT '#3B82F6' CHECK (color ~* '^#[0-9A-Fa-f]{6}$'), -- Hex color
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Junction table for meeting tags
CREATE TABLE meeting_tags (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    meeting_id UUID NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
    tag_id UUID NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(meeting_id, tag_id) -- Prevent duplicate tags per meeting
);

-- Indexes for performance optimization
CREATE INDEX idx_meetings_date ON meetings(meeting_date DESC);
CREATE INDEX idx_meetings_type ON meetings(meeting_type);
CREATE INDEX idx_meetings_title_search ON meetings USING gin(to_tsvector('english', title));
CREATE INDEX idx_meetings_transcript_search ON meetings USING gin(to_tsvector('english', original_transcript));
CREATE INDEX idx_meetings_not_deleted ON meetings(is_deleted) WHERE is_deleted = FALSE;
CREATE INDEX idx_participants_name ON participants(name);
CREATE INDEX idx_participants_email ON participants(email);
CREATE INDEX idx_summaries_meeting ON summaries(meeting_id);
CREATE INDEX idx_meeting_participants_meeting ON meeting_participants(meeting_id);
CREATE INDEX idx_meeting_tags_meeting ON meeting_tags(meeting_id);

-- Triggers for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_meetings_updated_at BEFORE UPDATE ON meetings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_participants_updated_at BEFORE UPDATE ON participants
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Row Level Security (RLS) Setup
-- Note: For single-user application, we'll use simple policies
-- For multi-tenant, these would be more complex with user authentication

ALTER TABLE meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE meeting_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE meeting_tags ENABLE ROW LEVEL SECURITY;

-- Basic policies (adjust based on authentication requirements)
-- For now, allowing all operations for authenticated users
CREATE POLICY "Allow all operations for authenticated users" ON meetings
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow all operations for authenticated users" ON participants
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow all operations for authenticated users" ON meeting_participants
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow all operations for authenticated users" ON summaries
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow all operations for authenticated users" ON tags
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow all operations for authenticated users" ON meeting_tags
    FOR ALL USING (auth.role() = 'authenticated');

-- Insert some default tags
INSERT INTO tags (name, color) VALUES
    ('Weekly Standup', '#10B981'),
    ('Client Meeting', '#3B82F6'),
    ('Planning', '#8B5CF6'),
    ('Review', '#F59E0B'),
    ('Urgent', '#EF4444'),
    ('Follow-up Required', '#F97316');

-- Create a view for meeting details with participant and tag information
CREATE VIEW meeting_details AS
SELECT
    m.id,
    m.title,
    m.meeting_date,
    m.meeting_type,
    m.duration_minutes,
    m.location_platform,
    m.original_filename,
    m.file_size,
    m.file_type,
    m.created_at,
    m.updated_at,
    COALESCE(
        JSON_AGG(
            DISTINCT JSONB_BUILD_OBJECT(
                'id', p.id,
                'name', p.name,
                'email', p.email,
                'role', mp.role
            )
        ) FILTER (WHERE p.id IS NOT NULL),
        '[]'::json
    ) AS participants,
    COALESCE(
        JSON_AGG(
            DISTINCT JSONB_BUILD_OBJECT(
                'id', t.id,
                'name', t.name,
                'color', t.color
            )
        ) FILTER (WHERE t.id IS NOT NULL),
        '[]'::json
    ) AS tags,
    s.summary_content,
    s.summary_type,
    s.compression_ratio,
    s.generated_at
FROM meetings m
LEFT JOIN meeting_participants mp ON m.id = mp.meeting_id
LEFT JOIN participants p ON mp.participant_id = p.id
LEFT JOIN meeting_tags mt ON m.id = mt.meeting_id
LEFT JOIN tags t ON mt.tag_id = t.id
LEFT JOIN summaries s ON m.id = s.meeting_id
WHERE m.is_deleted = FALSE
GROUP BY m.id, s.id;
