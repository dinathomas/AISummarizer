import { NextRequest, NextResponse } from 'next/server';
import { MeetingService } from '@/lib/database/meetings';
import { validateMeetingUploadRequest, createValidationErrorResponse } from '@/lib/validation/schemas';
import { MeetingDetailResponse, ErrorResponse } from '@/types/api';
import { z } from 'zod';

/**
 * GET /api/meetings/[id]
 * Get detailed meeting information
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const meetingId = params.id;

    // Validate UUID format
    if (!meetingId || !isValidUUID(meetingId)) {
      const errorResponse: ErrorResponse = {
        error: 'validation',
        message: 'Invalid meeting ID format',
        statusCode: 400,
      };
      return NextResponse.json(errorResponse, { status: 400 });
    }

    // Get meeting from database
    const meetingService = new MeetingService();
    const meeting = await meetingService.getMeetingById(meetingId);

    if (!meeting) {
      const errorResponse: ErrorResponse = {
        error: 'validation',
        message: 'Meeting not found',
        statusCode: 404,
      };
      return NextResponse.json(errorResponse, { status: 404 });
    }

    // Transform meeting data for response
    const response: MeetingDetailResponse = {
      success: true,
      data: {
        meeting: {
          ...meeting,
          participants: meeting.meeting_participants?.map((mp: any) => ({
            ...mp.participants,
            role: mp.role,
          })) || [],
          tags: meeting.meeting_tags?.map((mt: any) => mt.tags).filter(Boolean) || [],
        },
        summaries: meeting.summaries || [],
      },
    };

    return NextResponse.json(response, { status: 200 });

  } catch (error) {
    console.error('Get meeting error:', error);

    const errorResponse: ErrorResponse = {
      error: 'server',
      message: error instanceof Error ? error.message : 'Failed to fetch meeting',
      statusCode: 500,
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}

/**
 * PUT /api/meetings/[id]
 * Update meeting metadata (not transcript)
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const meetingId = params.id;

    // Validate UUID format
    if (!meetingId || !isValidUUID(meetingId)) {
      const errorResponse: ErrorResponse = {
        error: 'validation',
        message: 'Invalid meeting ID format',
        statusCode: 400,
      };
      return NextResponse.json(errorResponse, { status: 400 });
    }

    const body = await request.json();

    // Validate update data (partial validation)
    // Note: We're not validating the full schema since this is a partial update
    const meetingService = new MeetingService();
    const updatedMeeting = await meetingService.updateMeeting(meetingId, body);

    return NextResponse.json({
      success: true,
      data: updatedMeeting,
    }, { status: 200 });

  } catch (error) {
    console.error('Update meeting error:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(createValidationErrorResponse(error), { status: 400 });
    }

    const errorResponse: ErrorResponse = {
      error: 'server',
      message: error instanceof Error ? error.message : 'Failed to update meeting',
      statusCode: 500,
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}

/**
 * DELETE /api/meetings/[id]
 * Soft delete meeting
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const meetingId = params.id;

    // Validate UUID format
    if (!meetingId || !isValidUUID(meetingId)) {
      const errorResponse: ErrorResponse = {
        error: 'validation',
        message: 'Invalid meeting ID format',
        statusCode: 400,
      };
      return NextResponse.json(errorResponse, { status: 400 });
    }

    // Soft delete meeting
    const meetingService = new MeetingService();
    await meetingService.deleteMeeting(meetingId);

    return NextResponse.json({
      success: true,
      data: {
        message: 'Meeting deleted successfully',
      },
    }, { status: 200 });

  } catch (error) {
    console.error('Delete meeting error:', error);

    const errorResponse: ErrorResponse = {
      error: 'server',
      message: error instanceof Error ? error.message : 'Failed to delete meeting',
      statusCode: 500,
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}

/**
 * Validate UUID format
 * @param uuid String to validate
 * @returns True if valid UUID
 */
function isValidUUID(uuid: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
}
