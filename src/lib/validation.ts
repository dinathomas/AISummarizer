import { ValidationResult, ERROR_MESSAGES } from '@/types/api';

// Validation constants
const MIN_TEXT_LENGTH = 10;
const MAX_TEXT_LENGTH = 50000; // Increased to 50,000 characters for meeting transcripts

// Validate text input for summarization
export const validateSummaryInput = (text: string): ValidationResult => {
  const errors: string[] = [];

  // Check if text is provided
  if (!text || typeof text !== 'string') {
    errors.push(ERROR_MESSAGES.EMPTY_TEXT);
    return { isValid: false, errors };
  }

  // Trim whitespace for validation
  const trimmedText = text.trim();

  // Check if text is empty after trimming
  if (trimmedText.length === 0) {
    errors.push(ERROR_MESSAGES.EMPTY_TEXT);
  }

  // Check minimum length
  if (trimmedText.length < MIN_TEXT_LENGTH) {
    errors.push(ERROR_MESSAGES.TEXT_TOO_SHORT);
  }

  // Check maximum length
  if (trimmedText.length > MAX_TEXT_LENGTH) {
    errors.push(ERROR_MESSAGES.TEXT_TOO_LONG);
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

// Calculate compression ratio
export const calculateCompressionRatio = (originalLength: number, summaryLength: number): number => {
  if (originalLength === 0) return 0;
  return Math.round(((originalLength - summaryLength) / originalLength) * 100);
};
