'use client';

import React, { useState, useRef } from 'react';
import { MeetingUploadRequest, ParticipantInput, MeetingType, ErrorResponse } from '@/types/api';

interface MeetingUploadFormProps {
  onSuccess: (data: any) => void;
  onError: (error: string) => void;
}

const MEETING_TYPES: { value: MeetingType; label: string }[] = [
  { value: 'team_standup', label: 'Team Standup' },
  { value: 'client_call', label: 'Client Call' },
  { value: 'board_meeting', label: 'Board Meeting' },
  { value: 'one_on_one', label: 'One-on-One' },
  { value: 'all_hands', label: 'All Hands' },
  { value: 'other', label: 'Other' },
];

const DEFAULT_TAGS = [
  'Weekly Standup',
  'Client Meeting',
  'Planning',
  'Review',
  'Urgent',
  'Follow-up Required',
];

export default function MeetingUploadForm({ onSuccess, onError }: MeetingUploadFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form state
  const [formData, setFormData] = useState<MeetingUploadRequest>({
    title: '',
    meeting_date: '',
    meeting_type: 'team_standup',
    duration_minutes: undefined,
    location_platform: '',
    participants: [{ name: '', email: '', role: 'organizer' }],
    tags: [],
  });

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [availableTags] = useState<string[]>(DEFAULT_TAGS);

  const handleInputChange = (field: keyof MeetingUploadRequest, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleParticipantChange = (index: number, field: keyof ParticipantInput, value: string) => {
    const updatedParticipants = [...formData.participants];
    updatedParticipants[index] = { ...updatedParticipants[index], [field]: value };
    setFormData(prev => ({ ...prev, participants: updatedParticipants }));
  };

  const addParticipant = () => {
    setFormData(prev => ({
      ...prev,
      participants: [...prev.participants, { name: '', email: '', role: 'attendee' }],
    }));
  };

  const removeParticipant = (index: number) => {
    if (formData.participants.length > 1) {
      const updatedParticipants = formData.participants.filter((_, i) => i !== index);
      setFormData(prev => ({ ...prev, participants: updatedParticipants }));
    }
  };

  const handleTagToggle = (tag: string) => {
    const currentTags = formData.tags || [];
    const updatedTags = currentTags.includes(tag)
      ? currentTags.filter(t => t !== tag)
      : [...currentTags, tag];
    setFormData(prev => ({ ...prev, tags: updatedTags }));
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    
    if (!selectedFile) {
      onError('Please select a file to upload');
      return;
    }

    setIsLoading(true);
    setUploadProgress(0);

    try {
      const formDataToSend = new FormData();
      formDataToSend.append('file', selectedFile);
      formDataToSend.append('title', formData.title);
      formDataToSend.append('meeting_date', formData.meeting_date);
      formDataToSend.append('meeting_type', formData.meeting_type);
      
      if (formData.duration_minutes) {
        formDataToSend.append('duration_minutes', formData.duration_minutes.toString());
      }
      
      if (formData.location_platform) {
        formDataToSend.append('location_platform', formData.location_platform);
      }

      formDataToSend.append('participants', JSON.stringify(formData.participants));
      formDataToSend.append('tags', JSON.stringify(formData.tags || []));

      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      const response = await fetch('/api/upload-summary', {
        method: 'POST',
        body: formDataToSend,
      });

      clearInterval(progressInterval);
      setUploadProgress(100);

      const result = await response.json();

      if (!response.ok) {
        const errorData = result as ErrorResponse;
        throw new Error(errorData.message || 'Upload failed');
      }

      onSuccess(result.data);
      
      // Reset form
      setFormData({
        title: '',
        meeting_date: '',
        meeting_type: 'team_standup',
        duration_minutes: undefined,
        location_platform: '',
        participants: [{ name: '', email: '', role: 'organizer' }],
        tags: [],
      });
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

    } catch (error) {
      console.error('Upload error:', error);
      onError(error instanceof Error ? error.message : 'Upload failed');
    } finally {
      setIsLoading(false);
      setUploadProgress(0);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* File Upload */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Meeting Transcript File *
        </label>
        <input
          ref={fileInputRef}
          type="file"
          accept=".txt,.md,.docx"
          onChange={handleFileSelect}
          className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          required
        />
        {selectedFile && (
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            Selected: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
          </p>
        )}

        {/* PDF Notice */}
        <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-md">
          <div className="flex">
            <div className="flex-shrink-0">
              <span className="text-amber-400">⚠️</span>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-amber-800">PDF Processing Temporarily Unavailable</h3>
              <div className="mt-2 text-sm text-amber-700">
                <p>PDF files are currently experiencing processing issues. Please use:</p>
                <ul className="mt-1 list-disc list-inside">
                  <li><strong>Text files (.txt)</strong> - Copy PDF content and save as .txt</li>
                  <li><strong>Word documents (.docx)</strong> - Convert PDF to Word format</li>
                  <li><strong>Quick Summary tab</strong> - Copy and paste PDF text directly</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Meeting Title */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Meeting Title *
        </label>
        <input
          type="text"
          value={formData.title}
          onChange={(e) => handleInputChange('title', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
          placeholder="e.g., Weekly Team Standup"
          maxLength={200}
          required
        />
      </div>

      {/* Meeting Date and Type */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Meeting Date & Time *
          </label>
          <input
            type="datetime-local"
            value={formData.meeting_date}
            onChange={(e) => handleInputChange('meeting_date', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Meeting Type *
          </label>
          <select
            value={formData.meeting_type}
            onChange={(e) => handleInputChange('meeting_type', e.target.value as MeetingType)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            required
          >
            {MEETING_TYPES.map(type => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Duration and Location */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Duration (minutes)
          </label>
          <input
            type="number"
            value={formData.duration_minutes || ''}
            onChange={(e) => handleInputChange('duration_minutes', e.target.value ? parseInt(e.target.value) : undefined)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            placeholder="e.g., 30"
            min="1"
            max="1440"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Location/Platform
          </label>
          <input
            type="text"
            value={formData.location_platform}
            onChange={(e) => handleInputChange('location_platform', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            placeholder="e.g., Zoom, Conference Room A"
            maxLength={100}
          />
        </div>
      </div>

      {/* Participants */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Participants *
        </label>
        {formData.participants.map((participant, index) => (
          <div key={index} className="flex gap-2 mb-2">
            <input
              type="text"
              value={participant.name}
              onChange={(e) => handleParticipantChange(index, 'name', e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              placeholder="Name"
              required
            />
            <input
              type="email"
              value={participant.email || ''}
              onChange={(e) => handleParticipantChange(index, 'email', e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              placeholder="Email (optional)"
            />
            <select
              value={participant.role || 'attendee'}
              onChange={(e) => handleParticipantChange(index, 'role', e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            >
              <option value="organizer">Organizer</option>
              <option value="presenter">Presenter</option>
              <option value="attendee">Attendee</option>
            </select>
            {formData.participants.length > 1 && (
              <button
                type="button"
                onClick={() => removeParticipant(index)}
                className="px-3 py-2 text-red-600 hover:text-red-800"
              >
                ✕
              </button>
            )}
          </div>
        ))}
        <button
          type="button"
          onClick={addParticipant}
          className="mt-2 px-4 py-2 text-sm text-blue-600 hover:text-blue-800"
        >
          + Add Participant
        </button>
      </div>

      {/* Tags */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Tags
        </label>
        <div className="flex flex-wrap gap-2">
          {availableTags.map(tag => (
            <button
              key={tag}
              type="button"
              onClick={() => handleTagToggle(tag)}
              className={`px-3 py-1 rounded-full text-sm ${
                formData.tags?.includes(tag)
                  ? 'bg-blue-100 text-blue-800 border-blue-300'
                  : 'bg-gray-100 text-gray-700 border-gray-300 hover:bg-gray-200'
              } border`}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {/* Upload Progress */}
      {isLoading && (
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${uploadProgress}%` }}
          />
        </div>
      )}

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isLoading}
        className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isLoading ? 'Processing Meeting...' : 'Upload & Process Meeting'}
      </button>
    </form>
  );
}
