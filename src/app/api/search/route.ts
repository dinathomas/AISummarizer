import { NextRequest, NextResponse } from 'next/server';
import { createServiceRoleClient } from '@/lib/supabase';
import { ErrorResponse } from '@/types/api';

/**
 * GET /api/search
 * Global search across meetings
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q');
    const type = searchParams.get('type') || 'all';
    const limit = parseInt(searchParams.get('limit') || '20');

    if (!query || query.trim().length === 0) {
      const errorResponse: ErrorResponse = {
        error: 'validation',
        message: 'Search query is required',
        statusCode: 400,
      };
      return NextResponse.json(errorResponse, { status: 400 });
    }

    if (limit > 100) {
      const errorResponse: ErrorResponse = {
        error: 'validation',
        message: 'Limit cannot exceed 100',
        statusCode: 400,
      };
      return NextResponse.json(errorResponse, { status: 400 });
    }

    const supabase = createServiceRoleClient();
    const results: any = {
      meetings: [],
      participants: [],
      total: 0,
    };

    // Search meetings
    if (type === 'all' || type === 'meetings') {
      const { data: meetings, error: meetingsError } = await supabase
        .from('meetings')
        .select(`
          id,
          title,
          meeting_date,
          meeting_type,
          duration_minutes,
          created_at,
          meeting_participants(
            participants(name, email)
          ),
          meeting_tags(
            tags(name, color)
          )
        `)
        .eq('is_deleted', false)
        .or(`title.ilike.%${query}%,original_transcript.ilike.%${query}%`)
        .order('meeting_date', { ascending: false })
        .limit(type === 'meetings' ? limit : Math.floor(limit / 2));

      if (meetingsError) {
        throw new Error(`Failed to search meetings: ${meetingsError.message}`);
      }

      results.meetings = meetings?.map(meeting => ({
        id: meeting.id,
        title: meeting.title,
        meeting_date: meeting.meeting_date,
        meeting_type: meeting.meeting_type,
        duration_minutes: meeting.duration_minutes,
        participants: meeting.meeting_participants?.map((mp: any) => mp.participants) || [],
        tags: meeting.meeting_tags?.map((mt: any) => mt.tags) || [],
        created_at: meeting.created_at,
        type: 'meeting',
      })) || [];
    }

    // Search participants
    if (type === 'all' || type === 'participants') {
      const { data: participants, error: participantsError } = await supabase
        .from('participants')
        .select(`
          id,
          name,
          email,
          created_at,
          meeting_participants(
            meetings(id, title, meeting_date)
          )
        `)
        .or(`name.ilike.%${query}%,email.ilike.%${query}%`)
        .order('name', { ascending: true })
        .limit(type === 'participants' ? limit : Math.floor(limit / 2));

      if (participantsError) {
        throw new Error(`Failed to search participants: ${participantsError.message}`);
      }

      results.participants = participants?.map(participant => ({
        id: participant.id,
        name: participant.name,
        email: participant.email,
        meeting_count: participant.meeting_participants?.length || 0,
        recent_meetings: participant.meeting_participants
          ?.slice(0, 3)
          .map((mp: any) => mp.meetings) || [],
        created_at: participant.created_at,
        type: 'participant',
      })) || [];
    }

    results.total = results.meetings.length + results.participants.length;

    return NextResponse.json({
      success: true,
      data: results,
      query,
      type,
    }, { status: 200 });

  } catch (error) {
    console.error('Search error:', error);

    const errorResponse: ErrorResponse = {
      error: 'server',
      message: error instanceof Error ? error.message : 'Search failed',
      statusCode: 500,
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}
