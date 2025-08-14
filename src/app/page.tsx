'use client';

import { useState } from 'react';
import SummaryForm from '@/components/SummaryForm';
import MeetingUploadForm from '@/components/MeetingUploadForm';
import MeetingList from '@/components/MeetingList';
import MeetingDetail from '@/components/MeetingDetail';
import Dashboard from '@/components/Dashboard';
import DatabaseStatus from '@/components/DatabaseStatus';

type ActiveTab = 'summary' | 'meetings' | 'dashboard';
type MeetingView = 'list' | 'detail' | 'upload';

export default function Home() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('summary');
  const [meetingView, setMeetingView] = useState<MeetingView>('list');
  const [selectedMeetingId, setSelectedMeetingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleMeetingUploadSuccess = (data: any) => {
    // Switch to meeting detail view
    setSelectedMeetingId(data.meeting.id);
    setMeetingView('detail');
    setError(null);
  };

  const handleMeetingSelect = (meetingId: string) => {
    setSelectedMeetingId(meetingId);
    setMeetingView('detail');
  };

  const handleBackToMeetings = () => {
    setMeetingView('list');
    setSelectedMeetingId(null);
  };

  const handleError = (errorMessage: string) => {
    setError(errorMessage);
  };

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <div className="text-center">
        <h2 className="text-3xl font-bold text-gray-900 dark:text-white sm:text-4xl">
          AI Meeting Summarizer
        </h2>
        <p className="mt-4 text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
          Transform lengthy meeting transcripts and documents into concise, easy-to-read summaries
          using the power of artificial intelligence. Manage your meetings with comprehensive tracking.
        </p>

        {/* Database Status */}
        <div className="mt-4 flex justify-center">
          <DatabaseStatus />
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-1">
        <div className="flex space-x-1">
          <button
            onClick={() => setActiveTab('summary')}
            className={`flex-1 py-3 px-4 text-sm font-medium rounded-md transition-colors ${
              activeTab === 'summary'
                ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
                : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            📝 Quick Summary
          </button>
          <button
            onClick={() => setActiveTab('meetings')}
            className={`flex-1 py-3 px-4 text-sm font-medium rounded-md transition-colors ${
              activeTab === 'meetings'
                ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
                : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            🏢 Meeting Management
          </button>
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex-1 py-3 px-4 text-sm font-medium rounded-md transition-colors ${
              activeTab === 'dashboard'
                ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
                : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            📊 Dashboard
          </button>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Error</h3>
              <div className="mt-2 text-sm text-red-700">{error}</div>
              <button
                onClick={() => setError(null)}
                className="mt-2 text-sm text-red-600 hover:text-red-800"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Content based on active tab */}
      {activeTab === 'summary' && (
        <div className="space-y-6">
          {/* Features */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm">
              <div className="text-blue-600 dark:text-blue-400 mb-2">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Fast & Accurate</h3>
              <p className="text-gray-600 dark:text-gray-300">
                Get high-quality summaries in seconds using advanced AI technology.
              </p>
            </div>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm">
              <div className="text-green-600 dark:text-green-400 mb-2">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Smart Processing</h3>
              <p className="text-gray-600 dark:text-gray-300">
                Intelligently identifies key points and maintains context in summaries.
              </p>
            </div>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm">
              <div className="text-purple-600 dark:text-purple-400 mb-2">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Multiple Formats</h3>
              <p className="text-gray-600 dark:text-gray-300">
                Support for text, PDF, DOCX, and Markdown files with meeting management.
              </p>
            </div>
          </div>

          {/* Main Form */}
          <SummaryForm />

          {/* Usage Instructions */}
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">How to Use</h3>
            <ol className="list-decimal list-inside space-y-2 text-gray-600 dark:text-gray-300">
              <li>Choose between text input or file upload (supports .txt, .md, .pdf, .docx)</li>
              <li>For quick summaries, use the form above</li>
              <li>For meeting management, switch to the "Meeting Management" tab</li>
              <li>View analytics and insights in the "Dashboard" tab</li>
            </ol>
          </div>
        </div>
      )}

      {activeTab === 'meetings' && (
        <div>
          {meetingView === 'list' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  Meeting Management
                </h2>
                <button
                  onClick={() => setMeetingView('upload')}
                  className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                  📤 Upload Meeting
                </button>
              </div>
              <MeetingList onMeetingSelect={handleMeetingSelect} />
            </div>
          )}

          {meetingView === 'upload' && (
            <div className="space-y-6">
              <div className="flex items-center space-x-4">
                <button
                  onClick={() => setMeetingView('list')}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  ← Back to meetings
                </button>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  Upload Meeting Transcript
                </h2>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
                <MeetingUploadForm
                  onSuccess={handleMeetingUploadSuccess}
                  onError={handleError}
                />
              </div>
            </div>
          )}

          {meetingView === 'detail' && selectedMeetingId && (
            <MeetingDetail
              meetingId={selectedMeetingId}
              onBack={handleBackToMeetings}
            />
          )}
        </div>
      )}

      {activeTab === 'dashboard' && <Dashboard />}
    </div>
  );
}
