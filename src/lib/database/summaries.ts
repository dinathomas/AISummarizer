import { createServiceRoleClient } from '@/lib/supabase';
import type { Database } from '@/lib/supabase';
import type { Summary, SummaryType } from '@/types/api';

type SummaryInsert = Database['public']['Tables']['summaries']['Insert'];

/**
 * Database service for summary operations
 * Handles CRUD operations for AI-generated summaries
 */
export class SummaryService {
  private supabase = createServiceRoleClient();

  /**
   * Create a new summary for a meeting
   * @param meetingId Meeting ID
   * @param summaryContent Generated summary text
   * @param metadata Summary generation metadata
   * @returns Created summary
   */
  async createSummary(
    meetingId: string,
    summaryContent: string,
    metadata: {
      summaryType?: SummaryType;
      openaiModel: string;
      originalLength: number;
      summaryLength: number;
      compressionRatio: number;
      tokenUsage?: number;
    }
  ) {
    const { data: summary, error } = await this.supabase
      .from('summaries')
      .insert({
        meeting_id: meetingId,
        summary_content: summaryContent,
        summary_type: metadata.summaryType || 'standard',
        openai_model: metadata.openaiModel,
        original_length: metadata.originalLength,
        summary_length: metadata.summaryLength,
        compression_ratio: metadata.compressionRatio,
        token_usage: metadata.tokenUsage || null,
      } as SummaryInsert)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create summary: ${error.message}`);
    }

    return summary;
  }

  /**
   * Get all summaries for a meeting
   * @param meetingId Meeting ID
   * @returns Array of summaries
   */
  async getSummariesByMeetingId(meetingId: string) {
    const { data: summaries, error } = await this.supabase
      .from('summaries')
      .select('*')
      .eq('meeting_id', meetingId)
      .order('generated_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch summaries: ${error.message}`);
    }

    return summaries || [];
  }

  /**
   * Get the latest summary for a meeting
   * @param meetingId Meeting ID
   * @param summaryType Optional summary type filter
   * @returns Latest summary or null
   */
  async getLatestSummary(meetingId: string, summaryType?: SummaryType) {
    let query = this.supabase
      .from('summaries')
      .select('*')
      .eq('meeting_id', meetingId);

    if (summaryType) {
      query = query.eq('summary_type', summaryType);
    }

    const { data: summary, error } = await query
      .order('generated_at', { ascending: false })
      .limit(1)
      .single();

    if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
      throw new Error(`Failed to fetch latest summary: ${error.message}`);
    }

    return summary;
  }

  /**
   * Update an existing summary
   * @param summaryId Summary ID
   * @param updates Summary updates
   * @returns Updated summary
   */
  async updateSummary(
    summaryId: string,
    updates: {
      summaryContent?: string;
      summaryType?: SummaryType;
    }
  ) {
    const { data: summary, error } = await this.supabase
      .from('summaries')
      .update({
        summary_content: updates.summaryContent,
        summary_type: updates.summaryType,
      })
      .eq('id', summaryId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update summary: ${error.message}`);
    }

    return summary;
  }

  /**
   * Delete a summary
   * @param summaryId Summary ID
   */
  async deleteSummary(summaryId: string) {
    const { error } = await this.supabase
      .from('summaries')
      .delete()
      .eq('id', summaryId);

    if (error) {
      throw new Error(`Failed to delete summary: ${error.message}`);
    }
  }

  /**
   * Get summary statistics
   * @returns Summary statistics
   */
  async getSummaryStats() {
    const { data: stats, error } = await this.supabase
      .from('summaries')
      .select(`
        summary_type,
        openai_model,
        compression_ratio,
        token_usage,
        generated_at
      `);

    if (error) {
      throw new Error(`Failed to fetch summary stats: ${error.message}`);
    }

    const totalSummaries = stats?.length || 0;
    const averageCompression = stats?.reduce((sum, s) => sum + s.compression_ratio, 0) / totalSummaries || 0;
    const totalTokens = stats?.reduce((sum, s) => sum + (s.token_usage || 0), 0) || 0;

    const modelUsage = stats?.reduce((acc, s) => {
      acc[s.openai_model] = (acc[s.openai_model] || 0) + 1;
      return acc;
    }, {} as Record<string, number>) || {};

    const typeUsage = stats?.reduce((acc, s) => {
      acc[s.summary_type] = (acc[s.summary_type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>) || {};

    return {
      totalSummaries,
      averageCompression: Math.round(averageCompression),
      totalTokens,
      modelUsage,
      typeUsage,
    };
  }
}
