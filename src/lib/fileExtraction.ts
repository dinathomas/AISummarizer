import pdf from 'pdf-parse';
import mammoth from 'mammoth';
import { ApiError } from '@/types/api';

// Supported file types
export const SUPPORTED_FILE_TYPES = {
  'text/plain': ['.txt'],
  'text/markdown': ['.md'],
  'application/pdf': ['.pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
} as const;

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

// File type validation
export const validateFileType = (file: File): boolean => {
  const supportedTypes = Object.keys(SUPPORTED_FILE_TYPES);
  return supportedTypes.includes(file.type);
};

export const validateFileSize = (file: File): boolean => {
  return file.size <= MAX_FILE_SIZE;
};

// Extract text from different file types
export const extractTextFromFile = async (file: File): Promise<string> => {
  try {
    const buffer = await file.arrayBuffer();
    const uint8Array = new Uint8Array(buffer);

    switch (file.type) {
      case 'text/plain':
      case 'text/markdown':
        return extractTextFromPlainText(uint8Array);

      case 'application/pdf':
        return await extractTextFromPDF(uint8Array);

      case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
        return await extractTextFromDocx(uint8Array);

      default:
        throw new Error(`Unsupported file type: ${file.type}`);
    }
  } catch (error) {
    console.error('Text extraction error:', error);
    
    const apiError: ApiError = {
      message: `Failed to extract text from ${file.name}. ${error instanceof Error ? error.message : 'Unknown error'}`,
      statusCode: 400,
      type: 'validation',
    };
    throw apiError;
  }
};

// Extract text from plain text files
const extractTextFromPlainText = (buffer: Uint8Array): string => {
  try {
    const decoder = new TextDecoder('utf-8');
    return decoder.decode(buffer);
  } catch (error) {
    throw new Error('Failed to decode text file. Please ensure it\'s a valid UTF-8 encoded file.');
  }
};

// Extract text from PDF files
const extractTextFromPDF = async (buffer: Uint8Array): Promise<string> => {
  try {
    const data = await pdf(buffer);
    
    if (!data.text || data.text.trim().length === 0) {
      throw new Error('No text content found in PDF. The PDF might be image-based or corrupted.');
    }
    
    return data.text;
  } catch (error) {
    if (error instanceof Error && error.message.includes('No text content')) {
      throw error;
    }
    throw new Error('Failed to parse PDF file. Please ensure it\'s a valid PDF document.');
  }
};

// Extract text from DOCX files
const extractTextFromDocx = async (buffer: Uint8Array): Promise<string> => {
  try {
    const result = await mammoth.extractRawText({ buffer });
    
    if (!result.value || result.value.trim().length === 0) {
      throw new Error('No text content found in DOCX file.');
    }
    
    // Log any warnings from mammoth
    if (result.messages && result.messages.length > 0) {
      console.warn('DOCX extraction warnings:', result.messages);
    }
    
    return result.value;
  } catch (error) {
    if (error instanceof Error && error.message.includes('No text content')) {
      throw error;
    }
    throw new Error('Failed to parse DOCX file. Please ensure it\'s a valid Word document.');
  }
};

// Get file extension from filename
export const getFileExtension = (filename: string): string => {
  return filename.toLowerCase().substring(filename.lastIndexOf('.'));
};

// Validate file extension matches MIME type
export const validateFileExtension = (file: File): boolean => {
  const extension = getFileExtension(file.name);
  const supportedExtensions = SUPPORTED_FILE_TYPES[file.type as keyof typeof SUPPORTED_FILE_TYPES];
  
  return supportedExtensions ? supportedExtensions.includes(extension) : false;
};

// Get human-readable file size
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// Clean extracted text (remove excessive whitespace, etc.)
export const cleanExtractedText = (text: string): string => {
  return text
    .replace(/\r\n/g, '\n') // Normalize line endings
    .replace(/\n{3,}/g, '\n\n') // Reduce multiple line breaks
    .replace(/[ \t]{2,}/g, ' ') // Reduce multiple spaces/tabs
    .trim();
};
