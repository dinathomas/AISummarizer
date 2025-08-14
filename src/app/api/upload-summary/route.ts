import { NextRequest, NextResponse } from 'next/server';
import { generateSummary } from '@/lib/openai';
import { validateSummaryInput, calculateCompressionRatio } from '@/lib/validation';
import { MeetingService } from '@/lib/database/meetings';
import { SummaryService } from '@/lib/database/summaries';
import { validateMeetingUploadRequest, validateFileUpload, createValidationErrorResponse } from '@/lib/validation/schemas';
import { SummaryResponse, ErrorResponse, MeetingResponse, MeetingUploadRequest } from '@/types/api';
import { z } from 'zod';
import { isSupabaseConfigured } from '@/lib/supabase';
import { storeMockMeeting } from '@/lib/mock-data-store';

export async function GET() {
  const errorResponse: ErrorResponse = {
    error: 'method_not_allowed',
    message: 'Only POST requests are supported',
    statusCode: 405,
  };
  return NextResponse.json(errorResponse, { status: 405 });
}

export async function POST(request: NextRequest) {
  try {
    // Parse form data
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      const errorResponse: ErrorResponse = {
        error: 'validation',
        message: 'No file provided',
        statusCode: 400,
      };
      return NextResponse.json(errorResponse, { status: 400 });
    }

    // Check if this is a meeting upload (has metadata) or simple summary
    const hasMetadata = formData.has('title') || formData.has('meeting_date');

    if (hasMetadata) {
      // Handle meeting upload with metadata
      return handleMeetingUpload(formData, file);
    } else {
      // Handle simple file summary (legacy functionality)
      return handleSimpleSummary(file);
    }

  } catch (error) {
    console.error('Upload API Error:', error);
    const errorResponse: ErrorResponse = {
      error: 'server',
      message: 'An unexpected error occurred while processing the file.',
      statusCode: 500,
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}

/**
 * Handle meeting upload with metadata and database storage
 */
async function handleMeetingUpload(formData: FormData, file: File) {
  try {
    // Validate file
    validateFileUpload(file);

    // Parse meeting metadata from form data
    const rawMeetingDate = formData.get('meeting_date') as string;

    // Convert datetime-local format to ISO string if needed
    let meetingDate = rawMeetingDate;
    if (rawMeetingDate && !rawMeetingDate.includes('Z') && !rawMeetingDate.includes('+')) {
      // If it's datetime-local format (YYYY-MM-DDTHH:mm), convert to ISO
      meetingDate = new Date(rawMeetingDate).toISOString();
    }

    const meetingData: MeetingUploadRequest = {
      title: formData.get('title') as string,
      meeting_date: meetingDate,
      meeting_type: formData.get('meeting_type') as any,
      duration_minutes: formData.get('duration_minutes') ? parseInt(formData.get('duration_minutes') as string) : undefined,
      location_platform: formData.get('location_platform') as string || undefined,
      participants: JSON.parse(formData.get('participants') as string || '[]'),
      tags: JSON.parse(formData.get('tags') as string || '[]'),
    };

    console.log('Meeting data to validate:', JSON.stringify(meetingData, null, 2));

    // Validate meeting data
    let validatedData;
    try {
      validatedData = validateMeetingUploadRequest(meetingData);
    } catch (validationError) {
      console.error('Meeting data validation error:', validationError);
      if (validationError instanceof z.ZodError) {
        return NextResponse.json(createValidationErrorResponse(validationError), { status: 400 });
      }
      throw validationError;
    }

    // Extract text from file
    const extractedText = await extractTextFromFile(file);

    // Validate extracted text
    const validation = validateSummaryInput(extractedText);
    if (!validation.isValid) {
      const errorResponse: ErrorResponse = {
        error: 'validation',
        message: `Text validation failed: ${validation.errors.join(', ')}`,
        statusCode: 400,
      };
      return NextResponse.json(errorResponse, { status: 400 });
    }

    // Create meeting in database or mock store
    let meetingResult;

    if (isSupabaseConfigured()) {
      // Use real database
      try {
        const meetingService = new MeetingService();
        meetingResult = await meetingService.createMeeting(
          validatedData,
          extractedText,
          {
            filename: file.name,
            size: file.size,
            type: file.type,
          }
        );
      } catch (dbError) {
        console.error('Database error:', dbError);
        throw new Error(`Database error: ${dbError instanceof Error ? dbError.message : 'Unknown error'}`);
      }
    } else {
      // Use mock data store for testing
      console.log('Supabase not configured, using mock data store');
      const mockMeetingId = crypto.randomUUID();

      const meeting = {
        id: mockMeetingId,
        title: validatedData.title,
        meeting_date: validatedData.meeting_date,
        meeting_type: validatedData.meeting_type,
        duration_minutes: validatedData.duration_minutes,
        location_platform: validatedData.location_platform,
        original_transcript: extractedText,
        original_filename: file.name,
        file_size: file.size,
        file_type: file.type,
        is_deleted: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const participants = validatedData.participants.map((p) => ({
        id: crypto.randomUUID(),
        name: p.name,
        email: p.email || null,
        role: p.role || 'attendee',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }));

      const tags = (validatedData.tags || []).map((tagName) => ({
        id: crypto.randomUUID(),
        name: tagName,
        color: '#3B82F6',
        created_at: new Date().toISOString(),
      }));

      meetingResult = { meeting, participants, tags };
    }

    // Generate AI summary
    const summaryText = await generateSummary(extractedText);
    const originalLength = extractedText.length;
    const summaryLength = summaryText.length;
    const compressionRatio = calculateCompressionRatio(originalLength, summaryLength);

    // Store summary in database or mock store
    let summary;

    if (isSupabaseConfigured()) {
      // Use real database
      try {
        const summaryService = new SummaryService();
        summary = await summaryService.createSummary(
          meetingResult.meeting.id,
          summaryText,
          {
            openaiModel: 'gpt-3.5-turbo', // TODO: Get from config
            originalLength,
            summaryLength,
            compressionRatio,
          }
        );
      } catch (dbError) {
        console.error('Summary creation error:', dbError);
        throw new Error(`Summary creation failed: ${dbError instanceof Error ? dbError.message : 'Unknown error'}`);
      }
    } else {
      // Create mock summary for testing
      const mockSummaryId = crypto.randomUUID();
      summary = {
        id: mockSummaryId,
        meeting_id: meetingResult.meeting.id,
        summary_content: summaryText,
        summary_type: 'standard' as const,
        openai_model: 'gpt-3.5-turbo',
        original_length: originalLength,
        summary_length: summaryLength,
        compression_ratio: compressionRatio,
        token_usage: null,
        generated_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
      };

      // Store in mock data store
      storeMockMeeting(
        meetingResult.meeting,
        meetingResult.participants,
        meetingResult.tags,
        summary
      );
    }

    // Prepare response
    const response: MeetingResponse = {
      meeting: {
        ...meetingResult.meeting,
        participants: meetingResult.participants,
        tags: meetingResult.tags,
      },
      summary,
    };

    return NextResponse.json({
      success: true,
      data: response,
    }, { status: 200 });

  } catch (error) {
    console.error('Meeting upload error:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(createValidationErrorResponse(error), { status: 400 });
    }

    const errorResponse: ErrorResponse = {
      error: 'server',
      message: error instanceof Error ? error.message : 'Failed to process meeting upload',
      statusCode: 500,
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}

/**
 * Handle simple file summary (legacy functionality)
 */
async function handleSimpleSummary(file: File) {
  try {
    // Validate file
    validateFileUpload(file);

    // Extract text from file
    const extractedText = await extractTextFromFile(file);

    // Validate extracted text
    const validation = validateSummaryInput(extractedText);
    if (!validation.isValid) {
      const errorResponse: ErrorResponse = {
        error: 'validation',
        message: `Text validation failed: ${validation.errors.join(', ')}`,
        statusCode: 400,
      };
      return NextResponse.json(errorResponse, { status: 400 });
    }

    // Generate summary using OpenAI
    const summary = await generateSummary(extractedText);

    // Calculate metrics
    const originalLength = extractedText.length;
    const summaryLength = summary.length;
    const compressionRatio = calculateCompressionRatio(originalLength, summaryLength);

    // Prepare successful response
    const response: SummaryResponse = {
      summary,
      originalLength,
      summaryLength,
      compressionRatio,
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
    };

    return NextResponse.json(response, { status: 200 });

  } catch (error) {
    console.error('Simple summary error:', error);
    const errorResponse: ErrorResponse = {
      error: 'server',
      message: error instanceof Error ? error.message : 'Failed to generate summary',
      statusCode: 500,
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}

/**
 * Extract text from uploaded file based on file type
 */
async function extractTextFromFile(file: File): Promise<string> {
  const getFileExtension = (filename: string): string => {
    return filename.toLowerCase().substring(filename.lastIndexOf('.'));
  };

  const extension = getFileExtension(file.name);
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  try {
    if (extension === '.pdf' || file.type === 'application/pdf') {
      // For now, provide a clear message about PDF limitations
      throw new Error(`PDF processing is temporarily unavailable due to library compatibility issues.

Please use one of these alternatives:

📄 **Option 1: Convert to Text**
- Open your PDF in any PDF reader
- Select all text (Ctrl+A / Cmd+A)
- Copy and paste into the "Quick Summary" tab

📄 **Option 2: Save as Text File**
- Open PDF in Adobe Reader, Preview, or similar
- Go to File → Export → Text (.txt)
- Upload the .txt file instead

📄 **Option 3: Use Other Formats**
- Upload .txt, .md, or .docx files which work perfectly
- These formats provide reliable text extraction

We're working on resolving the PDF processing issue. Thank you for your patience!`);
    } else if (extension === '.docx' || file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      // Process DOCX file with dynamic import
      const mammoth = await import('mammoth');
      const docxResult = await mammoth.extractRawText({ buffer });
      if (!docxResult.value || docxResult.value.trim().length === 0) {
        throw new Error('No text content found in DOCX file. The document might be empty or corrupted.');
      }
      return docxResult.value.trim();
    } else {
      // Process text/markdown files
      return buffer.toString('utf-8').trim();
    }
  } catch (error) {
    throw new Error(`Failed to extract text from file: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}
