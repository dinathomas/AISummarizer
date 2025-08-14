import { NextRequest, NextResponse } from 'next/server';
import { MeetingService } from '@/lib/database/meetings';
import { validateMeetingFilters, createValidationErrorResponse } from '@/lib/validation/schemas';
import { MeetingListResponse, ErrorResponse } from '@/types/api';
import { z } from 'zod';
import { isSupabaseConfigured } from '@/lib/supabase';
import { getMockMeetings } from '@/lib/mock-data-store';

/**
 * GET /api/meetings
 * List meetings with filtering and pagination
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    // Parse query parameters
    const filters = {
      search: searchParams.get('search') || undefined,
      meeting_type: searchParams.get('meeting_type') || undefined,
      date_from: searchParams.get('date_from') || undefined,
      date_to: searchParams.get('date_to') || undefined,
      tags: searchParams.get('tags')?.split(',').filter(Boolean) || undefined,
      participants: searchParams.get('participants')?.split(',').filter(Boolean) || undefined,
      page: searchParams.get('page') ? parseInt(searchParams.get('page')!) : 1,
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 20,
      sort: searchParams.get('sort') || 'date_desc',
    };

    // Validate filters
    const validatedFilters = validateMeetingFilters(filters);

    let result;
    let meetingListItems;

    if (isSupabaseConfigured()) {
      // Use real database
      const meetingService = new MeetingService();
      result = await meetingService.getMeetings(validatedFilters);

      // Transform meetings for list response
      meetingListItems = result.meetings.map((meeting: any) => ({
        id: meeting.id,
        title: meeting.title,
        meeting_date: meeting.meeting_date,
        meeting_type: meeting.meeting_type,
        duration_minutes: meeting.duration_minutes,
        participants_count: meeting.meeting_participants?.length || 0,
        tags: meeting.meeting_tags?.map((mt: any) => mt.tags).filter(Boolean) || [],
        has_summary: (meeting.summaries?.length || 0) > 0,
        created_at: meeting.created_at,
      }));
    } else {
      // Use mock data store
      console.log('Using mock data store for meetings list');
      result = getMockMeetings(validatedFilters);
      meetingListItems = result.meetings;
    }

    const response: MeetingListResponse = {
      success: true,
      data: meetingListItems,
      pagination: result.pagination,
      // Add a note when using mock data
      ...(isSupabaseConfigured() ? {} : {
        note: 'Using mock data - meetings will not persist after server restart. Configure Supabase for persistent storage.'
      }),
    };

    return NextResponse.json(response, { status: 200 });

  } catch (error) {
    console.error('Get meetings error:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(createValidationErrorResponse(error), { status: 400 });
    }

    const errorResponse: ErrorResponse = {
      error: 'server',
      message: error instanceof Error ? error.message : 'Failed to fetch meetings',
      statusCode: 500,
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}

/**
 * POST /api/meetings
 * Create a new meeting (alternative to upload endpoint)
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // For now, redirect to upload endpoint for file-based meeting creation
    // This endpoint could be extended for text-only meeting creation
    const errorResponse: ErrorResponse = {
      error: 'validation',
      message: 'Use /api/upload-summary endpoint for meeting creation with file upload',
      statusCode: 400,
    };
    return NextResponse.json(errorResponse, { status: 400 });

  } catch (error) {
    console.error('Create meeting error:', error);
    
    const errorResponse: ErrorResponse = {
      error: 'server',
      message: 'Failed to create meeting',
      statusCode: 500,
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}
