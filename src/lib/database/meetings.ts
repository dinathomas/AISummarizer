import { createServiceRoleClient } from '@/lib/supabase';
import type { Database } from '@/lib/supabase';
import type { 
  Meeting, 
  MeetingUploadRequest, 
  ParticipantInput, 
  MeetingFilters,
  MeetingListItem 
} from '@/types/api';

type MeetingInsert = Database['public']['Tables']['meetings']['Insert'];
type ParticipantInsert = Database['public']['Tables']['participants']['Insert'];
type MeetingParticipantInsert = Database['public']['Tables']['meeting_participants']['Insert'];
type SummaryInsert = Database['public']['Tables']['summaries']['Insert'];

/**
 * Database service for meeting operations
 * Handles all CRUD operations for meetings and related entities
 */
export class MeetingService {
  private supabase = createServiceRoleClient();

  /**
   * Create a new meeting with participants and tags
   * @param meetingData Meeting upload request data
   * @param transcript Extracted text content
   * @param fileInfo File metadata
   * @returns Created meeting with participants and tags
   */
  async createMeeting(
    meetingData: MeetingUploadRequest,
    transcript: string,
    fileInfo: { filename: string; size: number; type: string }
  ) {
    const { data: meeting, error: meetingError } = await this.supabase
      .from('meetings')
      .insert({
        title: meetingData.title,
        meeting_date: meetingData.meeting_date,
        meeting_type: meetingData.meeting_type,
        duration_minutes: meetingData.duration_minutes || null,
        location_platform: meetingData.location_platform || null,
        original_transcript: transcript,
        original_filename: fileInfo.filename,
        file_size: fileInfo.size,
        file_type: fileInfo.type,
      } as MeetingInsert)
      .select()
      .single();

    if (meetingError) {
      throw new Error(`Failed to create meeting: ${meetingError.message}`);
    }

    // Create participants and link to meeting
    const participants = await this.createMeetingParticipants(meeting.id, meetingData.participants);

    // Link tags to meeting
    const tags = await this.linkMeetingTags(meeting.id, meetingData.tags || []);

    return {
      meeting,
      participants,
      tags,
    };
  }

  /**
   * Create or find participants and link them to a meeting
   * @param meetingId Meeting ID
   * @param participantInputs Array of participant data
   * @returns Array of created/found participants with roles
   */
  private async createMeetingParticipants(meetingId: string, participantInputs: ParticipantInput[]) {
    const participants = [];

    for (const input of participantInputs) {
      // Try to find existing participant by email or name
      let participant;
      if (input.email) {
        const { data: existingParticipant } = await this.supabase
          .from('participants')
          .select('*')
          .eq('email', input.email)
          .single();
        participant = existingParticipant;
      }

      // Create new participant if not found
      if (!participant) {
        const { data: newParticipant, error } = await this.supabase
          .from('participants')
          .insert({
            name: input.name,
            email: input.email || null,
          } as ParticipantInsert)
          .select()
          .single();

        if (error) {
          throw new Error(`Failed to create participant: ${error.message}`);
        }
        participant = newParticipant;
      }

      // Link participant to meeting
      const { error: linkError } = await this.supabase
        .from('meeting_participants')
        .insert({
          meeting_id: meetingId,
          participant_id: participant.id,
          role: input.role || 'attendee',
        } as MeetingParticipantInsert);

      if (linkError) {
        throw new Error(`Failed to link participant to meeting: ${linkError.message}`);
      }

      participants.push({
        ...participant,
        role: input.role || 'attendee',
      });
    }

    return participants;
  }

  /**
   * Link tags to a meeting
   * @param meetingId Meeting ID
   * @param tagNames Array of tag names
   * @returns Array of linked tags
   */
  private async linkMeetingTags(meetingId: string, tagNames: string[]) {
    if (tagNames.length === 0) return [];

    const tags = [];

    for (const tagName of tagNames) {
      // Find existing tag
      const { data: existingTag } = await this.supabase
        .from('tags')
        .select('*')
        .eq('name', tagName)
        .single();

      if (existingTag) {
        // Link existing tag to meeting
        const { error: linkError } = await this.supabase
          .from('meeting_tags')
          .insert({
            meeting_id: meetingId,
            tag_id: existingTag.id,
          });

        if (!linkError) {
          tags.push(existingTag);
        }
      }
    }

    return tags;
  }

  /**
   * Get meetings with filtering and pagination
   * @param filters Filter and pagination options
   * @returns Paginated list of meetings
   */
  async getMeetings(filters: MeetingFilters = {}) {
    const {
      page = 1,
      limit = 20,
      search,
      meeting_type,
      date_from,
      date_to,
      sort = 'date_desc'
    } = filters;

    const offset = (page - 1) * limit;

    let query = this.supabase
      .from('meetings')
      .select(`
        id,
        title,
        meeting_date,
        meeting_type,
        duration_minutes,
        created_at,
        meeting_participants!inner(
          participants(name, email)
        ),
        meeting_tags(
          tags(id, name, color)
        ),
        summaries(id)
      `)
      .eq('is_deleted', false);

    // Apply filters
    if (search) {
      query = query.or(`title.ilike.%${search}%,original_transcript.ilike.%${search}%`);
    }

    if (meeting_type) {
      query = query.eq('meeting_type', meeting_type);
    }

    if (date_from) {
      query = query.gte('meeting_date', date_from);
    }

    if (date_to) {
      query = query.lte('meeting_date', date_to);
    }

    // Apply sorting
    const sortField = sort.includes('title') ? 'title' : 'meeting_date';
    const sortOrder = sort.includes('desc') ? false : true;
    query = query.order(sortField, { ascending: sortOrder });

    // Apply pagination
    query = query.range(offset, offset + limit - 1);

    const { data: meetings, error, count } = await query;

    if (error) {
      throw new Error(`Failed to fetch meetings: ${error.message}`);
    }

    // Get total count for pagination
    const { count: totalCount } = await this.supabase
      .from('meetings')
      .select('*', { count: 'exact', head: true })
      .eq('is_deleted', false);

    return {
      meetings: meetings || [],
      pagination: {
        page,
        limit,
        total: totalCount || 0,
        total_pages: Math.ceil((totalCount || 0) / limit),
        has_next: page * limit < (totalCount || 0),
        has_prev: page > 1,
      },
    };
  }

  /**
   * Get detailed meeting information
   * @param meetingId Meeting ID
   * @returns Detailed meeting data with participants, tags, and summaries
   */
  async getMeetingById(meetingId: string) {
    const { data: meeting, error } = await this.supabase
      .from('meetings')
      .select(`
        *,
        meeting_participants(
          role,
          participants(id, name, email)
        ),
        meeting_tags(
          tags(id, name, color)
        ),
        summaries(*)
      `)
      .eq('id', meetingId)
      .eq('is_deleted', false)
      .single();

    if (error) {
      throw new Error(`Failed to fetch meeting: ${error.message}`);
    }

    return meeting;
  }

  /**
   * Update meeting metadata (not transcript)
   * @param meetingId Meeting ID
   * @param updates Meeting update data
   * @returns Updated meeting
   */
  async updateMeeting(meetingId: string, updates: Partial<MeetingUploadRequest>) {
    const { data: meeting, error } = await this.supabase
      .from('meetings')
      .update({
        title: updates.title,
        meeting_date: updates.meeting_date,
        meeting_type: updates.meeting_type,
        duration_minutes: updates.duration_minutes,
        location_platform: updates.location_platform,
      })
      .eq('id', meetingId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update meeting: ${error.message}`);
    }

    return meeting;
  }

  /**
   * Soft delete a meeting
   * @param meetingId Meeting ID
   */
  async deleteMeeting(meetingId: string) {
    const { error } = await this.supabase
      .from('meetings')
      .update({ is_deleted: true })
      .eq('id', meetingId);

    if (error) {
      throw new Error(`Failed to delete meeting: ${error.message}`);
    }
  }
}
