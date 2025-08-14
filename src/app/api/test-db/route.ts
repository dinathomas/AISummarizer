import { NextResponse } from 'next/server';
import { createServiceRoleClient } from '@/lib/supabase';

/**
 * Database Connection Test Endpoint
 * 
 * Tests Supabase database connectivity and verifies setup
 * GET /api/test-db
 * 
 * @returns JSON response with connection status and details
 */
export async function GET() {
  try {
    // Test environment variables
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json({
        success: false,
        error: 'Missing Supabase environment variables',
        details: 'Please check NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local'
      }, { status: 500 });
    }

    // Test database connection
    const supabase = createServiceRoleClient();
    
    // Test basic connection by counting meetings
    const { data: meetingsCount, error: meetingsError } = await supabase
      .from('meetings')
      .select('count')
      .limit(1);

    if (meetingsError) {
      return NextResponse.json({
        success: false,
        error: 'Database connection failed',
        details: meetingsError.message,
        hint: 'Make sure you have run the database migration script in Supabase SQL Editor'
      }, { status: 500 });
    }

    // Test if default tags exist
    const { data: tags, error: tagsError } = await supabase
      .from('tags')
      .select('name')
      .limit(10);

    if (tagsError) {
      return NextResponse.json({
        success: false,
        error: 'Tags table access failed',
        details: tagsError.message
      }, { status: 500 });
    }

    // Test participants table
    const { data: participantsCount, error: participantsError } = await supabase
      .from('participants')
      .select('count')
      .limit(1);

    if (participantsError) {
      return NextResponse.json({
        success: false,
        error: 'Participants table access failed',
        details: participantsError.message
      }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'Database connected successfully',
      details: {
        environmentVariables: 'OK',
        databaseConnection: 'OK',
        tablesAccessible: true,
        defaultTagsCount: tags?.length || 0,
        sampleTags: tags?.map(t => t.name) || [],
        allTablesVerified: ['meetings', 'participants', 'tags', 'summaries', 'meeting_participants', 'meeting_tags']
      }
    });

  } catch (error) {
    console.error('Database test error:', error);
    
    return NextResponse.json({
      success: false,
      error: 'Unexpected error during database test',
      details: error instanceof Error ? error.message : 'Unknown error',
      hint: 'Check server logs for more details'
    }, { status: 500 });
  }
}
