'use client';

import { useState, useEffect } from 'react';

interface DatabaseStatusProps {
  className?: string;
}

export default function DatabaseStatus({ className = '' }: DatabaseStatusProps) {
  const [isConfigured, setIsConfigured] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkDatabaseStatus = async () => {
      try {
        const response = await fetch('/api/test-db');
        const data = await response.json();
        setIsConfigured(data.connected);
      } catch (error) {
        console.error('Failed to check database status:', error);
        setIsConfigured(false);
      } finally {
        setIsLoading(false);
      }
    };

    checkDatabaseStatus();
  }, []);

  if (isLoading) {
    return (
      <div className={`flex items-center space-x-2 ${className}`}>
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse"></div>
        <span className="text-sm text-gray-500">Checking database status...</span>
      </div>
    );
  }

  if (isConfigured) {
    return (
      <div className={`flex items-center space-x-2 ${className}`}>
        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
        <span className="text-sm text-green-700 dark:text-green-400">
          Database connected
        </span>
      </div>
    );
  }

  return (
    <div className={`${className}`}>
      <div className="flex items-center space-x-2 mb-2">
        <div className="w-2 h-2 bg-amber-500 rounded-full"></div>
        <span className="text-sm text-amber-700 dark:text-amber-400">
          Using mock data store
        </span>
      </div>
      <div className="text-xs text-amber-600 dark:text-amber-300">
        <p>Meetings will not persist after server restart.</p>
        <p>
          <a 
            href="/SUPABASE_SETUP.md" 
            target="_blank" 
            className="underline hover:text-amber-800 dark:hover:text-amber-200"
          >
            Configure Supabase
          </a> for persistent storage.
        </p>
      </div>
    </div>
  );
}
