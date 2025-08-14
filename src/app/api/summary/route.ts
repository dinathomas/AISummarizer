import { NextRequest, NextResponse } from 'next/server';
import { generateSummary } from '@/lib/openai';
import { validateSummaryInput, calculateCompressionRatio } from '@/lib/validation';
import { SummaryRequest, SummaryResponse, ErrorResponse, ApiError } from '@/types/api';

// POST /api/summary
export async function POST(request: NextRequest) {
  try {
    // Parse request body
    let body: SummaryRequest;
    
    try {
      body = await request.json();
    } catch (error) {
      const errorResponse: ErrorResponse = {
        error: 'Invalid JSON',
        message: 'Request body must be valid JSON',
        statusCode: 400,
      };
      return NextResponse.json(errorResponse, { status: 400 });
    }

    // Extract text from request body
    const { text } = body;

    // Validate input
    const validation = validateSummaryInput(text);
    if (!validation.isValid) {
      const errorResponse: ErrorResponse = {
        error: 'Validation Error',
        message: validation.errors.join(', '),
        statusCode: 400,
      };
      return NextResponse.json(errorResponse, { status: 400 });
    }

    // Generate summary using OpenAI
    const summary = await generateSummary(text.trim());

    // Calculate metrics
    const originalLength = text.trim().length;
    const summaryLength = summary.length;
    const compressionRatio = calculateCompressionRatio(originalLength, summaryLength);

    // Prepare successful response
    const response: SummaryResponse = {
      summary,
      originalLength,
      summaryLength,
      compressionRatio,
    };

    return NextResponse.json(response, { status: 200 });

  } catch (error) {
    console.error('API Error:', error);

    // Handle custom API errors
    if (error && typeof error === 'object' && 'type' in error) {
      const apiError = error as ApiError;
      const errorResponse: ErrorResponse = {
        error: apiError.type,
        message: apiError.message,
        statusCode: apiError.statusCode,
      };
      return NextResponse.json(errorResponse, { status: apiError.statusCode });
    }

    // Handle generic errors
    const errorResponse: ErrorResponse = {
      error: 'Internal Server Error',
      message: 'An unexpected error occurred. Please try again.',
      statusCode: 500,
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}

// Handle unsupported methods
export async function GET() {
  const errorResponse: ErrorResponse = {
    error: 'Method Not Allowed',
    message: 'Only POST requests are supported',
    statusCode: 405,
  };
  return NextResponse.json(errorResponse, { status: 405 });
}

export async function PUT() {
  const errorResponse: ErrorResponse = {
    error: 'Method Not Allowed',
    message: 'Only POST requests are supported',
    statusCode: 405,
  };
  return NextResponse.json(errorResponse, { status: 405 });
}

export async function DELETE() {
  const errorResponse: ErrorResponse = {
    error: 'Method Not Allowed',
    message: 'Only POST requests are supported',
    statusCode: 405,
  };
  return NextResponse.json(errorResponse, { status: 405 });
}
