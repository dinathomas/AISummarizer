// API Request Types
export interface SummaryRequest {
  text: string;
}

export interface FileUploadRequest {
  file: File;
}

// API Response Types
export interface SummaryResponse {
  summary: string;
  originalLength: number;
  summaryLength: number;
  compressionRatio: number;
  fileName?: string;
  fileSize?: number;
  fileType?: string;
}

export interface ErrorResponse {
  error: string;
  message: string;
  statusCode: number;
}

// API Error Types
export type ApiError = {
  message: string;
  statusCode: number;
  type: 'validation' | 'openai' | 'server' | 'rate_limit';
};

// OpenAI Configuration Types
export interface OpenAIConfig {
  apiKey: string;
  model: string;
  maxTokens: number;
}

// Frontend State Types
export interface SummaryState {
  isLoading: boolean;
  error: string | null;
  summary: string | null;
  originalText: string;
  uploadProgress?: number;
  uploadedFile?: File | null;
}

// Validation Types
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

// Constants
export const API_ENDPOINTS = {
  SUMMARY: '/api/summary',
  UPLOAD_SUMMARY: '/api/upload-summary',
} as const;

export const ERROR_MESSAGES = {
  EMPTY_TEXT: 'Text cannot be empty',
  TEXT_TOO_SHORT: 'Text must be at least 10 characters long',
  TEXT_TOO_LONG: 'Text cannot exceed 50,000 characters',
  OPENAI_ERROR: 'Failed to generate summary. Please try again.',
  NETWORK_ERROR: 'Network error. Please check your connection.',
  RATE_LIMIT: 'Rate limit exceeded. Please try again later.',
  SERVER_ERROR: 'Internal server error. Please try again.',
  FILE_TOO_LARGE: 'File size cannot exceed 10MB',
  UNSUPPORTED_FILE_TYPE: 'Unsupported file type. Please upload TXT, PDF, DOCX, or MD files.',
  FILE_EXTRACTION_ERROR: 'Failed to extract text from file',
  NO_FILE_SELECTED: 'Please select a file to upload',
} as const;

// Meeting Management Database Types
export type MeetingType = 'team_standup' | 'client_call' | 'board_meeting' | 'one_on_one' | 'all_hands' | 'other';
export type SummaryType = 'standard' | 'executive' | 'action_items' | 'key_decisions';

// Database Entity Types
export interface Meeting {
  id: string;
  title: string;
  meeting_date: string; // ISO datetime string
  meeting_type: MeetingType;
  duration_minutes: number | null;
  location_platform: string | null;
  original_transcript: string;
  original_filename: string;
  file_size: number;
  file_type: string;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
}

export interface Participant {
  id: string;
  name: string;
  email: string | null;
  created_at: string;
  updated_at: string;
}

export interface MeetingParticipant {
  id: string;
  meeting_id: string;
  participant_id: string;
  role: string;
  created_at: string;
}

export interface Summary {
  id: string;
  meeting_id: string;
  summary_content: string;
  summary_type: SummaryType;
  openai_model: string;
  original_length: number;
  summary_length: number;
  compression_ratio: number;
  token_usage: number | null;
  generated_at: string;
  created_at: string;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
  created_at: string;
}

export interface MeetingTag {
  id: string;
  meeting_id: string;
  tag_id: string;
  created_at: string;
}

// Enhanced API Request/Response Types
export interface ParticipantInput {
  name: string;
  email?: string;
  role?: string;
}

export interface MeetingUploadRequest {
  title: string;
  meeting_date: string;
  meeting_type: MeetingType;
  duration_minutes?: number;
  location_platform?: string;
  participants: ParticipantInput[];
  tags?: string[];
}

export interface MeetingResponse {
  meeting: Meeting & {
    participants: (Participant & { role: string })[];
    tags: Tag[];
  };
  summary: Summary;
}

export interface MeetingListItem {
  id: string;
  title: string;
  meeting_date: string;
  meeting_type: MeetingType;
  duration_minutes: number | null;
  participants_count: number;
  tags: Tag[];
  has_summary: boolean;
  created_at: string;
}

export interface MeetingListResponse {
  success: boolean;
  data: MeetingListItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
    has_next: boolean;
    has_prev: boolean;
  };
}

export interface MeetingDetailResponse {
  success: boolean;
  data: {
    meeting: Meeting & {
      participants: (Participant & { role: string })[];
      tags: Tag[];
    };
    summaries: Summary[];
  };
}

// Search and Filter Types
export interface MeetingFilters {
  search?: string;
  meeting_type?: MeetingType;
  date_from?: string;
  date_to?: string;
  tags?: string[];
  participants?: string[];
  page?: number;
  limit?: number;
  sort?: 'date_desc' | 'date_asc' | 'title_asc' | 'title_desc';
}
