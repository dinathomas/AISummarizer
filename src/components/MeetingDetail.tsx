'use client';

import React, { useState, useEffect } from 'react';
import { Meeting, Summary, Participant, Tag, MeetingType } from '@/types/api';

interface MeetingDetailProps {
  meetingId: string;
  onBack?: () => void;
}

interface MeetingDetailData {
  meeting: Meeting & {
    participants: (Participant & { role: string })[];
    tags: Tag[];
  };
  summaries: Summary[];
}

const MEETING_TYPE_LABELS: Record<MeetingType, string> = {
  team_standup: 'Team Standup',
  client_call: 'Client Call',
  board_meeting: 'Board Meeting',
  one_on_one: 'One-on-One',
  all_hands: 'All Hands',
  other: 'Other',
};

export default function MeetingDetail({ meetingId, onBack }: MeetingDetailProps) {
  const [meetingData, setMeetingData] = useState<MeetingDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'summary' | 'transcript' | 'participants'>('summary');

  useEffect(() => {
    fetchMeetingDetail();
  }, [meetingId]);

  const fetchMeetingDetail = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/meetings/${meetingId}`);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Failed to fetch meeting details');
      }

      setMeetingData(result.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch meeting details');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDuration = (minutes: number | null) => {
    if (!minutes) return 'Not specified';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours} hour${hours > 1 ? 's' : ''} ${mins} minute${mins !== 1 ? 's' : ''}` : `${mins} minute${mins !== 1 ? 's' : ''}`;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-md p-4">
        <div className="flex">
          <div className="ml-3">
            <h3 className="text-sm font-medium text-red-800">Error</h3>
            <div className="mt-2 text-sm text-red-700">{error}</div>
            {onBack && (
              <button
                onClick={onBack}
                className="mt-3 text-sm text-red-600 hover:text-red-800"
              >
                ← Back to meetings
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!meetingData) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500 dark:text-gray-400">Meeting not found</p>
        {onBack && (
          <button
            onClick={onBack}
            className="mt-3 text-blue-600 hover:text-blue-800"
          >
            ← Back to meetings
          </button>
        )}
      </div>
    );
  }

  const { meeting, summaries } = meetingData;
  const latestSummary = summaries[0]; // Summaries are ordered by generated_at desc

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-4">
            {onBack && (
              <button
                onClick={onBack}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                ← Back
              </button>
            )}
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              {meeting.title}
            </h1>
          </div>
          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
            {MEETING_TYPE_LABELS[meeting.meeting_type]}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Date & Time</h3>
            <p className="mt-1 text-sm text-gray-900 dark:text-white">
              {formatDate(meeting.meeting_date)}
            </p>
          </div>
          <div>
            <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Duration</h3>
            <p className="mt-1 text-sm text-gray-900 dark:text-white">
              {formatDuration(meeting.duration_minutes)}
            </p>
          </div>
          <div>
            <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Location</h3>
            <p className="mt-1 text-sm text-gray-900 dark:text-white">
              {meeting.location_platform || 'Not specified'}
            </p>
          </div>
        </div>

        {meeting.tags.length > 0 && (
          <div className="mt-4">
            <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Tags</h3>
            <div className="flex flex-wrap gap-2">
              {meeting.tags.map((tag) => (
                <span
                  key={tag.id}
                  className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium"
                  style={{
                    backgroundColor: tag.color + '20',
                    color: tag.color,
                  }}
                >
                  {tag.name}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="mt-4 text-xs text-gray-500 dark:text-gray-400">
          File: {meeting.original_filename} ({formatFileSize(meeting.file_size)})
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg">
        <div className="border-b border-gray-200 dark:border-gray-700">
          <nav className="-mb-px flex space-x-8 px-6">
            {['summary', 'transcript', 'participants'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab as any)}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
                {tab === 'participants' && ` (${meeting.participants.length})`}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {activeTab === 'summary' && (
            <div>
              {latestSummary ? (
                <div className="space-y-4">
                  <div className="prose max-w-none dark:prose-invert">
                    <p className="text-gray-900 dark:text-white leading-relaxed">
                      {latestSummary.summary_content}
                    </p>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">
                        {latestSummary.compression_ratio}%
                      </div>
                      <div className="text-sm text-gray-500">Compression</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-600">
                        {latestSummary.original_length.toLocaleString()}
                      </div>
                      <div className="text-sm text-gray-500">Original Length</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-purple-600">
                        {latestSummary.summary_length.toLocaleString()}
                      </div>
                      <div className="text-sm text-gray-500">Summary Length</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-orange-600">
                        {latestSummary.openai_model}
                      </div>
                      <div className="text-sm text-gray-500">AI Model</div>
                    </div>
                  </div>
                  
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    Generated on {formatDate(latestSummary.generated_at)}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-gray-500 dark:text-gray-400">No summary available for this meeting</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'transcript' && (
            <div>
              <div className="prose max-w-none dark:prose-invert">
                <pre className="whitespace-pre-wrap text-sm text-gray-900 dark:text-white font-mono bg-gray-50 dark:bg-gray-900 p-4 rounded-lg overflow-auto max-h-96">
                  {meeting.original_transcript}
                </pre>
              </div>
            </div>
          )}

          {activeTab === 'participants' && (
            <div>
              {meeting.participants.length > 0 ? (
                <div className="space-y-3">
                  {meeting.participants.map((participant) => (
                    <div
                      key={participant.id}
                      className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
                    >
                      <div>
                        <h4 className="font-medium text-gray-900 dark:text-white">
                          {participant.name}
                        </h4>
                        {participant.email && (
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {participant.email}
                          </p>
                        )}
                      </div>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {participant.role}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-gray-500 dark:text-gray-400">No participants listed</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
