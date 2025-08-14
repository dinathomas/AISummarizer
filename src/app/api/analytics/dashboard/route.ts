import { NextRequest, NextResponse } from 'next/server';
import { createServiceRoleClient } from '@/lib/supabase';
import { SummaryService } from '@/lib/database/summaries';
import { ErrorResponse } from '@/types/api';

/**
 * GET /api/analytics/dashboard
 * Get dashboard statistics and analytics
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = createServiceRoleClient();

    // Get total meetings count
    const { count: totalMeetings, error: meetingsCountError } = await supabase
      .from('meetings')
      .select('*', { count: 'exact', head: true })
      .eq('is_deleted', false);

    if (meetingsCountError) {
      throw new Error(`Failed to count meetings: ${meetingsCountError.message}`);
    }

    // Get meetings this month
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const { count: meetingsThisMonth, error: monthlyCountError } = await supabase
      .from('meetings')
      .select('*', { count: 'exact', head: true })
      .eq('is_deleted', false)
      .gte('meeting_date', startOfMonth.toISOString());

    if (monthlyCountError) {
      throw new Error(`Failed to count monthly meetings: ${monthlyCountError.message}`);
    }

    // Get total participants count
    const { count: totalParticipants, error: participantsCountError } = await supabase
      .from('participants')
      .select('*', { count: 'exact', head: true });

    if (participantsCountError) {
      throw new Error(`Failed to count participants: ${participantsCountError.message}`);
    }

    // Get average meeting duration
    const { data: durationData, error: durationError } = await supabase
      .from('meetings')
      .select('duration_minutes')
      .eq('is_deleted', false)
      .not('duration_minutes', 'is', null);

    if (durationError) {
      throw new Error(`Failed to get duration data: ${durationError.message}`);
    }

    const averageDuration = durationData?.length > 0
      ? Math.round(durationData.reduce((sum, m) => sum + (m.duration_minutes || 0), 0) / durationData.length)
      : 0;

    // Get most common meeting type
    const { data: typeData, error: typeError } = await supabase
      .from('meetings')
      .select('meeting_type')
      .eq('is_deleted', false);

    if (typeError) {
      throw new Error(`Failed to get meeting types: ${typeError.message}`);
    }

    const typeCounts = typeData?.reduce((acc, m) => {
      acc[m.meeting_type] = (acc[m.meeting_type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>) || {};

    const mostCommonType = Object.entries(typeCounts)
      .sort(([,a], [,b]) => b - a)[0]?.[0] || 'team_standup';

    // Get recent meetings
    const { data: recentMeetings, error: recentError } = await supabase
      .from('meetings')
      .select(`
        id,
        title,
        meeting_date,
        meeting_type,
        duration_minutes,
        meeting_participants(
          participants(name)
        )
      `)
      .eq('is_deleted', false)
      .order('meeting_date', { ascending: false })
      .limit(5);

    if (recentError) {
      throw new Error(`Failed to get recent meetings: ${recentError.message}`);
    }

    // Get meeting types breakdown
    const meetingTypesBreakdown = Object.entries(typeCounts).map(([type, count]) => ({
      type,
      count,
      percentage: totalMeetings ? Math.round((count / totalMeetings) * 100) : 0,
    }));

    // Get monthly meeting trend (last 6 months)
    const monthlyTrend = [];
    for (let i = 5; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const startOfPeriod = new Date(date.getFullYear(), date.getMonth(), 1);
      const endOfPeriod = new Date(date.getFullYear(), date.getMonth() + 1, 0);

      const { count, error } = await supabase
        .from('meetings')
        .select('*', { count: 'exact', head: true })
        .eq('is_deleted', false)
        .gte('meeting_date', startOfPeriod.toISOString())
        .lte('meeting_date', endOfPeriod.toISOString());

      if (!error) {
        monthlyTrend.push({
          month: date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
          count: count || 0,
        });
      }
    }

    // Get summary statistics
    const summaryService = new SummaryService();
    const summaryStats = await summaryService.getSummaryStats();

    const dashboardData = {
      totalMeetings: totalMeetings || 0,
      meetingsThisMonth: meetingsThisMonth || 0,
      totalParticipants: totalParticipants || 0,
      averageMeetingDuration: averageDuration,
      mostCommonMeetingType: mostCommonType,
      recentMeetings: recentMeetings?.map(meeting => ({
        id: meeting.id,
        title: meeting.title,
        meeting_date: meeting.meeting_date,
        meeting_type: meeting.meeting_type,
        duration_minutes: meeting.duration_minutes,
        participants_count: meeting.meeting_participants?.length || 0,
      })) || [],
      meetingTypesBreakdown,
      monthlyMeetingTrend: monthlyTrend,
      summaryStats,
    };

    return NextResponse.json({
      success: true,
      data: dashboardData,
    }, { status: 200 });

  } catch (error) {
    console.error('Dashboard analytics error:', error);

    const errorResponse: ErrorResponse = {
      error: 'server',
      message: error instanceof Error ? error.message : 'Failed to fetch dashboard data',
      statusCode: 500,
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}
