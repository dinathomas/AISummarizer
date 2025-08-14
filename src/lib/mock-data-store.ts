/**
 * Mock Data Store for Testing Environment
 * 
 * This provides an in-memory data store for testing the meeting management
 * functionality when Supabase is not configured. Data persists only during
 * the current session and is lost when the server restarts.
 */

import { Meeting, Participant, Tag, Summary } from '@/types/api';

interface MockMeetingData {
  meeting: Meeting;
  participants: Participant[];
  tags: Tag[];
  summary?: Summary;
}

// In-memory storage (will be lost on server restart)
const mockMeetings = new Map<string, MockMeetingData>();

/**
 * Store a meeting with all its related data
 */
export function storeMockMeeting(
  meeting: Meeting,
  participants: Participant[],
  tags: Tag[],
  summary?: Summary
): void {
  mockMeetings.set(meeting.id, {
    meeting,
    participants,
    tags,
    summary,
  });
  
  console.log(`Stored mock meeting: ${meeting.id} - "${meeting.title}"`);
  console.log(`Total mock meetings: ${mockMeetings.size}`);
}

/**
 * Get all meetings with pagination and filtering
 */
export function getMockMeetings(filters: {
  search?: string;
  meeting_type?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  limit?: number;
  sort?: string;
}) {
  const allMeetings = Array.from(mockMeetings.values());
  
  // Apply filters
  let filteredMeetings = allMeetings;
  
  // Search filter
  if (filters.search) {
    const searchTerm = filters.search.toLowerCase();
    filteredMeetings = filteredMeetings.filter(data =>
      data.meeting.title.toLowerCase().includes(searchTerm) ||
      data.meeting.original_transcript.toLowerCase().includes(searchTerm)
    );
  }
  
  // Meeting type filter
  if (filters.meeting_type) {
    filteredMeetings = filteredMeetings.filter(data =>
      data.meeting.meeting_type === filters.meeting_type
    );
  }
  
  // Date range filters
  if (filters.date_from) {
    filteredMeetings = filteredMeetings.filter(data =>
      new Date(data.meeting.meeting_date) >= new Date(filters.date_from!)
    );
  }
  
  if (filters.date_to) {
    filteredMeetings = filteredMeetings.filter(data =>
      new Date(data.meeting.meeting_date) <= new Date(filters.date_to!)
    );
  }
  
  // Sort meetings
  const sortField = filters.sort || 'date_desc';
  filteredMeetings.sort((a, b) => {
    switch (sortField) {
      case 'date_asc':
        return new Date(a.meeting.meeting_date).getTime() - new Date(b.meeting.meeting_date).getTime();
      case 'date_desc':
        return new Date(b.meeting.meeting_date).getTime() - new Date(a.meeting.meeting_date).getTime();
      case 'title_asc':
        return a.meeting.title.localeCompare(b.meeting.title);
      case 'title_desc':
        return b.meeting.title.localeCompare(a.meeting.title);
      default:
        return new Date(b.meeting.meeting_date).getTime() - new Date(a.meeting.meeting_date).getTime();
    }
  });
  
  // Apply pagination
  const page = filters.page || 1;
  const limit = Math.min(filters.limit || 20, 100); // Max 100 items per page
  const offset = (page - 1) * limit;
  const paginatedMeetings = filteredMeetings.slice(offset, offset + limit);
  
  // Transform to list format
  const meetingListItems = paginatedMeetings.map(data => ({
    id: data.meeting.id,
    title: data.meeting.title,
    meeting_date: data.meeting.meeting_date,
    meeting_type: data.meeting.meeting_type,
    duration_minutes: data.meeting.duration_minutes,
    participants_count: data.participants.length,
    tags: data.tags,
    has_summary: !!data.summary,
    created_at: data.meeting.created_at,
  }));
  
  return {
    meetings: meetingListItems,
    pagination: {
      page,
      limit,
      total: filteredMeetings.length,
      totalPages: Math.ceil(filteredMeetings.length / limit),
      hasNext: page * limit < filteredMeetings.length,
      hasPrev: page > 1,
    },
  };
}

/**
 * Get a specific meeting by ID
 */
export function getMockMeetingById(id: string): MockMeetingData | null {
  return mockMeetings.get(id) || null;
}

/**
 * Update a meeting
 */
export function updateMockMeeting(
  id: string,
  updates: Partial<Meeting>
): MockMeetingData | null {
  const existing = mockMeetings.get(id);
  if (!existing) {
    return null;
  }
  
  const updatedMeeting = {
    ...existing.meeting,
    ...updates,
    updated_at: new Date().toISOString(),
  };
  
  const updatedData = {
    ...existing,
    meeting: updatedMeeting,
  };
  
  mockMeetings.set(id, updatedData);
  return updatedData;
}

/**
 * Delete a meeting (soft delete)
 */
export function deleteMockMeeting(id: string): boolean {
  const existing = mockMeetings.get(id);
  if (!existing) {
    return false;
  }
  
  const updatedData = {
    ...existing,
    meeting: {
      ...existing.meeting,
      is_deleted: true,
      updated_at: new Date().toISOString(),
    },
  };
  
  mockMeetings.set(id, updatedData);
  return true;
}

/**
 * Get statistics for dashboard
 */
export function getMockMeetingStats() {
  const allMeetings = Array.from(mockMeetings.values());
  const activeMeetings = allMeetings.filter(data => !data.meeting.is_deleted);
  
  return {
    total_meetings: activeMeetings.length,
    meetings_with_summaries: activeMeetings.filter(data => !!data.summary).length,
    total_participants: new Set(
      activeMeetings.flatMap(data => data.participants.map(p => p.email || p.name))
    ).size,
    meeting_types: activeMeetings.reduce((acc, data) => {
      acc[data.meeting.meeting_type] = (acc[data.meeting.meeting_type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>),
  };
}

/**
 * Clear all mock data (for testing)
 */
export function clearMockData(): void {
  mockMeetings.clear();
  console.log('Cleared all mock meeting data');
}

/**
 * Get current mock data size
 */
export function getMockDataSize(): number {
  return mockMeetings.size;
}
