import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

/**
 * Check if Supabase is properly configured
 * Returns true if all required environment variables are set with real values
 */
export function isSupabaseConfigured(): boolean {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  return !!(
    supabaseUrl &&
    supabaseAnonKey &&
    serviceRoleKey &&
    supabaseUrl !== 'your_supabase_project_url_here' &&
    supabaseAnonKey !== 'your_supabase_anon_key_here' &&
    serviceRoleKey !== 'your_supabase_service_role_key_here' &&
    supabaseUrl.startsWith('https://')
  );
}

// Complete Database type definitions matching our schema
export interface Database {
  public: {
    Tables: {
      meetings: {
        Row: {
          id: string;
          title: string;
          meeting_date: string;
          meeting_type: 'team_standup' | 'client_call' | 'board_meeting' | 'one_on_one' | 'all_hands' | 'other';
          duration_minutes: number | null;
          location_platform: string | null;
          original_transcript: string;
          original_filename: string;
          file_size: number;
          file_type: string;
          is_deleted: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          meeting_date: string;
          meeting_type: 'team_standup' | 'client_call' | 'board_meeting' | 'one_on_one' | 'all_hands' | 'other';
          duration_minutes?: number | null;
          location_platform?: string | null;
          original_transcript: string;
          original_filename: string;
          file_size: number;
          file_type: string;
          is_deleted?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          meeting_date?: string;
          meeting_type?: 'team_standup' | 'client_call' | 'board_meeting' | 'one_on_one' | 'all_hands' | 'other';
          duration_minutes?: number | null;
          location_platform?: string | null;
          original_transcript?: string;
          original_filename?: string;
          file_size?: number;
          file_type?: string;
          is_deleted?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      participants: {
        Row: {
          id: string;
          name: string;
          email: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          email?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          email?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      meeting_participants: {
        Row: {
          id: string;
          meeting_id: string;
          participant_id: string;
          role: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          meeting_id: string;
          participant_id: string;
          role?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          meeting_id?: string;
          participant_id?: string;
          role?: string;
          created_at?: string;
        };
      };
      summaries: {
        Row: {
          id: string;
          meeting_id: string;
          summary_content: string;
          summary_type: 'standard' | 'executive' | 'action_items' | 'key_decisions';
          openai_model: string;
          original_length: number;
          summary_length: number;
          compression_ratio: number;
          token_usage: number | null;
          generated_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          meeting_id: string;
          summary_content: string;
          summary_type?: 'standard' | 'executive' | 'action_items' | 'key_decisions';
          openai_model: string;
          original_length: number;
          summary_length: number;
          compression_ratio: number;
          token_usage?: number | null;
          generated_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          meeting_id?: string;
          summary_content?: string;
          summary_type?: 'standard' | 'executive' | 'action_items' | 'key_decisions';
          openai_model?: string;
          original_length?: number;
          summary_length?: number;
          compression_ratio?: number;
          token_usage?: number | null;
          generated_at?: string;
          created_at?: string;
        };
      };
      tags: {
        Row: {
          id: string;
          name: string;
          color: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          color?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          color?: string;
          created_at?: string;
        };
      };
      meeting_tags: {
        Row: {
          id: string;
          meeting_id: string;
          tag_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          meeting_id: string;
          tag_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          meeting_id?: string;
          tag_id?: string;
          created_at?: string;
        };
      };
    };
  };
}

/**
 * Client-side Supabase instance for browser operations
 * Use this in React components and client-side code
 */
export const createClientComponentClient = () => {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
};

/**
 * Server-side Supabase instance for server components and API routes
 * Handles cookies for authentication state
 */
export const createServerComponentClient = () => {
  const cookieStore = cookies();
  
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
      },
    }
  );
};

/**
 * Service role client for admin operations
 * Use this for operations that bypass RLS policies
 * Should only be used in API routes, never in client code
 */
export const createServiceRoleClient = () => {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase is not configured. Please set up your Supabase environment variables.');
  }

  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
};

/**
 * Test database connection
 * Returns true if connection is successful, false otherwise
 */
export const testDatabaseConnection = async (): Promise<boolean> => {
  try {
    if (!isSupabaseConfigured()) {
      return false;
    }

    const supabase = createServiceRoleClient();
    const { error } = await supabase.from('meetings').select('count').limit(1);
    return !error;
  } catch (error) {
    console.error('Database connection test failed:', error);
    return false;
  }
};
