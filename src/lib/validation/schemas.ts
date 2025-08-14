import { z } from 'zod';

/**
 * Validation schemas for meeting management system
 * Uses Zod for runtime type validation and error handling
 */

// Meeting type enum validation
export const MeetingTypeSchema = z.enum([
  'team_standup',
  'client_call', 
  'board_meeting',
  'one_on_one',
  'all_hands',
  'other'
]);

// Summary type enum validation
export const SummaryTypeSchema = z.enum([
  'standard',
  'executive',
  'action_items',
  'key_decisions'
]);

// Participant input validation
export const ParticipantInputSchema = z.object({
  name: z.string()
    .min(1, 'Participant name is required')
    .max(100, 'Participant name cannot exceed 100 characters')
    .trim(),
  email: z.string()
    .max(255, 'Email cannot exceed 255 characters')
    .optional()
    .or(z.literal(''))
    .refine((email) => {
      if (!email || email === '') return true;
      return /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email);
    }, 'Invalid email format'),
  role: z.string()
    .max(50, 'Role cannot exceed 50 characters')
    .optional()
    .default('attendee')
});

// Meeting upload request validation
export const MeetingUploadRequestSchema = z.object({
  title: z.string()
    .min(1, 'Meeting title is required')
    .max(200, 'Meeting title cannot exceed 200 characters')
    .trim(),
  meeting_date: z.string()
    .min(1, 'Meeting date is required')
    .refine((date) => {
      // Accept both datetime-local format (YYYY-MM-DDTHH:mm) and ISO format
      const datetimeLocalRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
      const isoRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?$/;
      return datetimeLocalRegex.test(date) || isoRegex.test(date) || !isNaN(Date.parse(date));
    }, 'Invalid datetime format. Use YYYY-MM-DDTHH:mm format'),
  meeting_type: MeetingTypeSchema,
  duration_minutes: z.number()
    .int('Duration must be a whole number')
    .min(1, 'Duration must be at least 1 minute')
    .max(1440, 'Duration cannot exceed 24 hours (1440 minutes)')
    .optional(),
  location_platform: z.string()
    .max(100, 'Location/platform cannot exceed 100 characters')
    .optional()
    .or(z.literal(''))
    .transform(val => val === '' ? undefined : val),
  participants: z.array(ParticipantInputSchema)
    .min(1, 'At least one participant is required')
    .max(50, 'Cannot have more than 50 participants'),
  tags: z.array(z.string().min(1).max(50))
    .max(20, 'Cannot have more than 20 tags')
    .optional()
    .default([])
});

// Meeting update validation (all fields optional except ID)
export const MeetingUpdateSchema = z.object({
  title: z.string()
    .min(1, 'Meeting title cannot be empty')
    .max(200, 'Meeting title cannot exceed 200 characters')
    .trim()
    .optional(),
  meeting_date: z.string()
    .datetime('Invalid datetime format')
    .optional(),
  meeting_type: MeetingTypeSchema.optional(),
  duration_minutes: z.number()
    .int('Duration must be a whole number')
    .min(1, 'Duration must be at least 1 minute')
    .max(1440, 'Duration cannot exceed 24 hours')
    .optional(),
  location_platform: z.string()
    .max(100, 'Location/platform cannot exceed 100 characters')
    .optional(),
  participants: z.array(ParticipantInputSchema)
    .min(1, 'At least one participant is required')
    .max(50, 'Cannot have more than 50 participants')
    .optional(),
  tags: z.array(z.string().min(1).max(50))
    .max(20, 'Cannot have more than 20 tags')
    .optional()
});

// Meeting filters validation
export const MeetingFiltersSchema = z.object({
  search: z.string().max(200, 'Search query too long').optional(),
  meeting_type: MeetingTypeSchema.optional(),
  date_from: z.string().datetime('Invalid from date format').optional(),
  date_to: z.string().datetime('Invalid to date format').optional(),
  tags: z.array(z.string()).optional(),
  participants: z.array(z.string()).optional(),
  page: z.number().int().min(1, 'Page must be at least 1').optional().default(1),
  limit: z.number().int().min(1, 'Limit must be at least 1').max(100, 'Limit cannot exceed 100').optional().default(20),
  sort: z.enum(['date_desc', 'date_asc', 'title_asc', 'title_desc']).optional().default('date_desc')
});

// Tag validation
export const TagSchema = z.object({
  name: z.string()
    .min(1, 'Tag name is required')
    .max(50, 'Tag name cannot exceed 50 characters')
    .trim(),
  color: z.string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be a valid hex color (e.g., #3B82F6)')
    .optional()
    .default('#3B82F6')
});

// File upload validation (simplified for server environment)
export const FileUploadSchema = z.object({
  file: z.any(), // Skip File instance validation in server environment
  maxSize: z.number().optional().default(10 * 1024 * 1024), // 10MB
  allowedTypes: z.array(z.string()).optional().default([
    'text/plain',
    'text/markdown',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ])
});

// Summary creation validation
export const SummaryCreateSchema = z.object({
  meeting_id: z.string().uuid('Invalid meeting ID'),
  summary_content: z.string()
    .min(1, 'Summary content is required')
    .max(50000, 'Summary content cannot exceed 50,000 characters'),
  summary_type: SummaryTypeSchema.optional().default('standard'),
  openai_model: z.string().min(1, 'OpenAI model is required'),
  original_length: z.number().int().min(1, 'Original length must be positive'),
  summary_length: z.number().int().min(1, 'Summary length must be positive'),
  compression_ratio: z.number().int().min(0).max(100, 'Compression ratio must be between 0-100'),
  token_usage: z.number().int().min(0, 'Token usage must be non-negative').optional()
});

/**
 * Validation helper functions
 */

/**
 * Validate meeting upload request
 * @param data Request data to validate
 * @returns Validated data or throws validation error
 */
export function validateMeetingUploadRequest(data: unknown) {
  return MeetingUploadRequestSchema.parse(data);
}

/**
 * Validate meeting filters
 * @param data Filter data to validate
 * @returns Validated filters
 */
export function validateMeetingFilters(data: unknown) {
  return MeetingFiltersSchema.parse(data);
}

/**
 * Validate file upload
 * @param file File to validate
 * @param options Validation options
 * @returns Validation result
 */
export function validateFileUpload(
  file: File, 
  options: { maxSize?: number; allowedTypes?: string[] } = {}
) {
  // Check file size
  const maxSize = options.maxSize || 10 * 1024 * 1024; // 10MB default
  if (file.size > maxSize) {
    throw new Error(`File size (${formatFileSize(file.size)}) exceeds maximum allowed size (${formatFileSize(maxSize)})`);
  }

  // Check file type
  const allowedTypes = options.allowedTypes || [
    'text/plain',
    'text/markdown',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ];

  const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'));
  const allowedExtensions = ['.txt', '.md', '.pdf', '.docx'];

  const isValidType = allowedTypes.includes(file.type) || allowedExtensions.includes(fileExtension);

  if (!isValidType) {
    throw new Error('Unsupported file type. Please upload .txt, .md, .pdf, or .docx files.');
  }

  return true;
}

/**
 * Format file size for display
 * @param bytes File size in bytes
 * @returns Formatted file size string
 */
function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Create validation error response
 * @param error Zod validation error
 * @returns Formatted error response
 */
export function createValidationErrorResponse(error: z.ZodError) {
  const errors = error.errors.map(err => ({
    field: err.path.join('.'),
    message: err.message,
    code: err.code
  }));

  return {
    success: false,
    error: 'validation',
    message: 'Validation failed',
    details: errors
  };
}
