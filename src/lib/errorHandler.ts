import { ApiError, ErrorResponse } from '@/types/api';

// Custom error classes
export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class OpenAIError extends Error {
  constructor(message: string, public statusCode: number = 500) {
    super(message);
    this.name = 'OpenAIError';
  }
}

export class RateLimitError extends Error {
  constructor(message: string = 'Rate limit exceeded') {
    super(message);
    this.name = 'RateLimitError';
  }
}

// Error handler utility
export const handleApiError = (error: unknown): ErrorResponse => {
  console.error('API Error:', error);

  // Handle custom API errors
  if (error && typeof error === 'object' && 'type' in error) {
    const apiError = error as ApiError;
    return {
      error: apiError.type,
      message: apiError.message,
      statusCode: apiError.statusCode,
    };
  }

  // Handle validation errors
  if (error instanceof ValidationError) {
    return {
      error: 'validation',
      message: error.message,
      statusCode: 400,
    };
  }

  // Handle OpenAI errors
  if (error instanceof OpenAIError) {
    return {
      error: 'openai',
      message: error.message,
      statusCode: error.statusCode,
    };
  }

  // Handle rate limit errors
  if (error instanceof RateLimitError) {
    return {
      error: 'rate_limit',
      message: error.message,
      statusCode: 429,
    };
  }

  // Handle generic errors
  if (error instanceof Error) {
    // Check for specific error patterns
    if (error.message.includes('fetch')) {
      return {
        error: 'network',
        message: 'Network error. Please check your connection.',
        statusCode: 503,
      };
    }

    if (error.message.includes('timeout')) {
      return {
        error: 'timeout',
        message: 'Request timed out. Please try again.',
        statusCode: 408,
      };
    }

    return {
      error: 'server',
      message: error.message,
      statusCode: 500,
    };
  }

  // Fallback for unknown errors
  return {
    error: 'server',
    message: 'An unexpected error occurred. Please try again.',
    statusCode: 500,
  };
};

// Client-side error handler
export const handleClientError = (error: unknown): string => {
  if (error instanceof Error) {
    // Handle specific client-side errors
    if (error.message.includes('Failed to fetch')) {
      return 'Network error. Please check your internet connection and try again.';
    }

    if (error.message.includes('timeout')) {
      return 'Request timed out. Please try again.';
    }

    return error.message;
  }

  return 'An unexpected error occurred. Please try again.';
};

// Retry utility for failed requests
export const retryRequest = async <T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  delay: number = 1000
): Promise<T> => {
  let lastError: unknown;

  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      // Don't retry on validation errors or client errors (4xx)
      if (error && typeof error === 'object' && 'statusCode' in error) {
        const statusCode = (error as any).statusCode;
        if (statusCode >= 400 && statusCode < 500) {
          throw error;
        }
      }

      // Wait before retrying (exponential backoff)
      if (i < maxRetries - 1) {
        await new Promise(resolve => setTimeout(resolve, delay * Math.pow(2, i)));
      }
    }
  }

  throw lastError;
};
