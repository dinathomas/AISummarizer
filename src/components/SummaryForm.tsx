'use client';

import { useState } from 'react';
import { SummaryRequest, SummaryResponse, ErrorResponse, SummaryState, API_ENDPOINTS } from '@/types/api';
import FileUpload from './FileUpload';

export default function SummaryForm() {
  const [state, setState] = useState<SummaryState>({
    isLoading: false,
    error: null,
    summary: null,
    originalText: '',
    uploadProgress: 0,
    uploadedFile: null,
  });
  const [activeTab, setActiveTab] = useState<'text' | 'file'>('text');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!state.originalText.trim()) {
      setState(prev => ({ ...prev, error: 'Please enter some text to summarize' }));
      return;
    }

    setState(prev => ({ ...prev, isLoading: true, error: null, summary: null }));

    try {
      const requestBody: SummaryRequest = {
        text: state.originalText,
      };

      const response = await fetch(API_ENDPOINTS.SUMMARY, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      if (!response.ok) {
        const errorData = data as ErrorResponse;
        throw new Error(errorData.message || 'Failed to generate summary');
      }

      const summaryData = data as SummaryResponse;
      setState(prev => ({
        ...prev,
        isLoading: false,
        summary: summaryData.summary,
        error: null,
      }));

    } catch (error) {
      console.error('Error generating summary:', error);
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : 'An unexpected error occurred',
      }));
    }
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setState(prev => ({ ...prev, originalText: e.target.value, error: null }));
  };

  const handleClear = () => {
    setState({
      isLoading: false,
      error: null,
      summary: null,
      originalText: '',
      uploadProgress: 0,
      uploadedFile: null,
    });
  };

  const handleFileUploadSuccess = (response: SummaryResponse) => {
    setState(prev => ({
      ...prev,
      isLoading: false,
      summary: response.summary,
      error: null,
      uploadedFile: null,
      originalText: '', // Clear text input when file is processed
    }));
  };

  const handleFileUploadError = (error: string) => {
    setState(prev => ({
      ...prev,
      isLoading: false,
      error,
      uploadedFile: null,
    }));
  };

  const handleFileUploadLoadingChange = (isLoading: boolean) => {
    setState(prev => ({ ...prev, isLoading }));
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-6 space-y-6">
      {/* Tab Navigation */}
      <div className="flex space-x-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-lg">
        <button
          type="button"
          onClick={() => setActiveTab('text')}
          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'text'
              ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
              : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          📝 Text Input
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('file')}
          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'file'
              ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
              : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          📄 File Upload
        </button>
      </div>

      {/* Text Input Tab */}
      {activeTab === 'text' && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="text-input" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Enter text to summarize:
            </label>
            <textarea
              id="text-input"
              value={state.originalText}
              onChange={handleTextChange}
              placeholder="Paste your text here..."
              className="w-full h-40 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-vertical dark:bg-gray-800 dark:border-gray-600 dark:text-white"
              disabled={state.isLoading}
            />
            <div className="text-sm text-gray-500 mt-1">
              Characters: {state.originalText.length} / 50,000
            </div>
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={state.isLoading || !state.originalText.trim()}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {state.isLoading ? 'Generating Summary...' : 'Generate Summary'}
            </button>
            
            <button
              type="button"
              onClick={handleClear}
              disabled={state.isLoading}
              className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Clear
            </button>
          </div>
        </form>
      )}

      {/* File Upload Tab */}
      {activeTab === 'file' && (
        <div className="space-y-4">
          <FileUpload
            onSummaryGenerated={handleFileUploadSuccess}
            onError={handleFileUploadError}
            onLoadingChange={handleFileUploadLoadingChange}
            disabled={state.isLoading}
          />
        </div>
      )}

      {/* Error Display */}
      {state.error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg dark:bg-red-900/20 dark:border-red-800">
          <div className="flex">
            <div className="text-red-800 dark:text-red-200">
              <strong>Error:</strong> {state.error}
            </div>
          </div>
        </div>
      )}

      {/* Summary Display */}
      {state.summary && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg dark:bg-green-900/20 dark:border-green-800">
          <h3 className="text-lg font-semibold text-green-800 dark:text-green-200 mb-2">
            Summary:
          </h3>
          <p className="text-green-700 dark:text-green-300 leading-relaxed">
            {state.summary}
          </p>
        </div>
      )}

      {/* Loading Indicator */}
      {state.isLoading && (
        <div className="flex items-center justify-center p-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600 dark:text-gray-400">
            {activeTab === 'file' ? 'Processing file...' : 'Generating summary...'}
          </span>
        </div>
      )}
    </div>
  );
}
