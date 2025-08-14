import { ERROR_MESSAGES } from '@/types/api';

// File validation constants
export const FILE_CONSTRAINTS = {
  MAX_SIZE: 10 * 1024 * 1024, // 10MB
  MIN_SIZE: 1, // 1 byte
  SUPPORTED_TYPES: {
    'text/plain': {
      extensions: ['.txt'],
      description: 'Plain text files',
    },
    'text/markdown': {
      extensions: ['.md'],
      description: 'Markdown files',
    },
    'application/pdf': {
      extensions: ['.pdf'],
      description: 'PDF documents',
    },
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': {
      extensions: ['.docx'],
      description: 'Word documents',
    },
  } as const,
} as const;

export interface FileValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

// Comprehensive file validation
export const validateFile = (file: File): FileValidationResult => {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check if file exists
  if (!file) {
    errors.push(ERROR_MESSAGES.NO_FILE_SELECTED);
    return { isValid: false, errors, warnings };
  }

  // Validate file size
  if (file.size === 0) {
    errors.push('File is empty');
  } else if (file.size > FILE_CONSTRAINTS.MAX_SIZE) {
    errors.push(ERROR_MESSAGES.FILE_TOO_LARGE);
  }

  // Validate file type
  const supportedTypes = Object.keys(FILE_CONSTRAINTS.SUPPORTED_TYPES);
  if (!supportedTypes.includes(file.type)) {
    errors.push(ERROR_MESSAGES.UNSUPPORTED_FILE_TYPE);
  }

  // Validate file extension
  const extension = getFileExtension(file.name);
  if (!extension) {
    errors.push('File must have a valid extension');
  } else {
    const typeConfig = FILE_CONSTRAINTS.SUPPORTED_TYPES[file.type as keyof typeof FILE_CONSTRAINTS.SUPPORTED_TYPES];
    if (typeConfig && !typeConfig.extensions.includes(extension)) {
      errors.push(`File extension ${extension} does not match the file type ${file.type}`);
    }
  }

  // Validate filename
  if (file.name.length > 255) {
    errors.push('Filename is too long (maximum 255 characters)');
  }

  if (file.name.includes('..') || file.name.includes('/') || file.name.includes('\\')) {
    errors.push('Filename contains invalid characters');
  }

  // Add warnings for large files
  if (file.size > 5 * 1024 * 1024) { // 5MB
    warnings.push('Large file detected. Processing may take longer.');
  }

  // Add warnings for specific file types
  if (file.type === 'application/pdf') {
    warnings.push('PDF processing may take longer for image-heavy documents.');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
};

// Get file extension from filename
export const getFileExtension = (filename: string): string => {
  const lastDotIndex = filename.lastIndexOf('.');
  return lastDotIndex !== -1 ? filename.toLowerCase().substring(lastDotIndex) : '';
};

// Get human-readable file size
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// Get file type description
export const getFileTypeDescription = (mimeType: string): string => {
  const typeConfig = FILE_CONSTRAINTS.SUPPORTED_TYPES[mimeType as keyof typeof FILE_CONSTRAINTS.SUPPORTED_TYPES];
  return typeConfig ? typeConfig.description : 'Unknown file type';
};

// Get all supported extensions as a string
export const getSupportedExtensionsString = (): string => {
  const allExtensions = Object.values(FILE_CONSTRAINTS.SUPPORTED_TYPES)
    .flatMap(config => config.extensions);
  return allExtensions.join(', ');
};

// Check if file type is supported
export const isSupportedFileType = (mimeType: string): boolean => {
  return Object.keys(FILE_CONSTRAINTS.SUPPORTED_TYPES).includes(mimeType);
};

// Validate multiple files (for future batch upload feature)
export const validateFiles = (files: File[]): FileValidationResult => {
  const allErrors: string[] = [];
  const allWarnings: string[] = [];

  if (files.length === 0) {
    allErrors.push(ERROR_MESSAGES.NO_FILE_SELECTED);
    return { isValid: false, errors: allErrors, warnings: allWarnings };
  }

  if (files.length > 1) {
    allErrors.push('Multiple file upload is not supported. Please select one file at a time.');
    return { isValid: false, errors: allErrors, warnings: allWarnings };
  }

  const result = validateFile(files[0]);
  return result;
};

// Security validation for file content (basic checks)
export const performSecurityValidation = (file: File): FileValidationResult => {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check for suspicious file names
  const suspiciousPatterns = [
    /\.exe$/i,
    /\.bat$/i,
    /\.cmd$/i,
    /\.scr$/i,
    /\.vbs$/i,
    /\.js$/i,
    /\.jar$/i,
  ];

  const filename = file.name.toLowerCase();
  if (suspiciousPatterns.some(pattern => pattern.test(filename))) {
    errors.push('File type is not allowed for security reasons');
  }

  // Check for double extensions
  const parts = file.name.split('.');
  if (parts.length > 2) {
    warnings.push('File has multiple extensions. Please verify this is the correct file.');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
};
