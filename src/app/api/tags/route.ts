import { NextRequest, NextResponse } from 'next/server';
import { createServiceRoleClient } from '@/lib/supabase';
import { TagSchema, createValidationErrorResponse } from '@/lib/validation/schemas';
import { ErrorResponse } from '@/types/api';
import { z } from 'zod';

/**
 * GET /api/tags
 * List all available tags
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');
    const limit = parseInt(searchParams.get('limit') || '50');

    const supabase = createServiceRoleClient();

    let query = supabase
      .from('tags')
      .select(`
        id,
        name,
        color,
        created_at,
        meeting_tags(count)
      `)
      .order('name', { ascending: true });

    if (search) {
      query = query.ilike('name', `%${search}%`);
    }

    if (limit <= 100) {
      query = query.limit(limit);
    }

    const { data: tags, error } = await query;

    if (error) {
      throw new Error(`Failed to fetch tags: ${error.message}`);
    }

    // Add usage count to each tag
    const tagsWithUsage = tags?.map(tag => ({
      id: tag.id,
      name: tag.name,
      color: tag.color,
      created_at: tag.created_at,
      usage_count: tag.meeting_tags?.length || 0,
    })) || [];

    return NextResponse.json({
      success: true,
      data: tagsWithUsage,
    }, { status: 200 });

  } catch (error) {
    console.error('Get tags error:', error);

    const errorResponse: ErrorResponse = {
      error: 'server',
      message: error instanceof Error ? error.message : 'Failed to fetch tags',
      statusCode: 500,
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}

/**
 * POST /api/tags
 * Create new tag
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate tag data
    const validatedData = TagSchema.parse(body);

    const supabase = createServiceRoleClient();

    // Check if tag with same name already exists
    const { data: existingTag, error: checkError } = await supabase
      .from('tags')
      .select('id')
      .eq('name', validatedData.name)
      .single();

    if (checkError && checkError.code !== 'PGRST116') {
      throw new Error(`Failed to check existing tag: ${checkError.message}`);
    }

    if (existingTag) {
      const errorResponse: ErrorResponse = {
        error: 'validation',
        message: 'Tag with this name already exists',
        statusCode: 400,
      };
      return NextResponse.json(errorResponse, { status: 400 });
    }

    // Create new tag
    const { data: newTag, error: createError } = await supabase
      .from('tags')
      .insert({
        name: validatedData.name,
        color: validatedData.color,
      })
      .select()
      .single();

    if (createError) {
      throw new Error(`Failed to create tag: ${createError.message}`);
    }

    return NextResponse.json({
      success: true,
      data: newTag,
    }, { status: 201 });

  } catch (error) {
    console.error('Create tag error:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(createValidationErrorResponse(error), { status: 400 });
    }

    const errorResponse: ErrorResponse = {
      error: 'server',
      message: error instanceof Error ? error.message : 'Failed to create tag',
      statusCode: 500,
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}
