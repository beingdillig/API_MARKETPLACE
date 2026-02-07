import React, { useState, useCallback, useRef, ChangeEvent, DragEvent } from 'react';
import { Label } from './Label';
import { ErrorMessage } from './ErrorMessage';
import { Spinner } from './Spinner';

interface FileUploadProps {
  label?: string;
  name?: string; // Optional name for the hidden input, useful for accessibility/forms
  multiple?: boolean;
  accept?: string; // e.g., "image/*, .pdf, .doc"
  className?: string;
  disabled?: boolean;
  isLoading?: boolean;
  error?: string;
  onFilesSelected: (files: File[]) => void;
}

export const FileUpload: React.FC<FileUploadProps> = ({
  label,
  name,
  multiple = false,
  accept,
  className,
  disabled = false,
  isLoading = false,
  error,
  onFilesSelected,
}) => {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFiles = useCallback((files: FileList | null) => {
    if (files && files.length > 0) {
      const newFiles = Array.from(files);
      setSelectedFiles(newFiles);
      onFilesSelected(newFiles);
    } else {
      setSelectedFiles([]);
      onFilesSelected([]);
    }
  }, [onFilesSelected]);

  const handleFileChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    processFiles(event.target.files);
  }, [processFiles]);

  const handleDragOver = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault(); // Necessary to allow drop
    event.stopPropagation();
  }, []);

  const handleDragEnter = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!disabled && !isLoading) {
      setIsDragging(true);
    }
  }, [disabled, isLoading]);

  const handleDragLeave = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    if (!disabled && !isLoading) {
      processFiles(event.dataTransfer.files);
    }
  }, [disabled, isLoading, processFiles]);

  const handleBrowseClick = useCallback(() => {
    if (!disabled && !isLoading && fileInputRef.current) {
      fileInputRef.current.click();
    }
  }, [disabled, isLoading]);

  const handleClearFiles = useCallback(() => {
    setSelectedFiles([]);
    onFilesSelected([]); // Notify parent that files are cleared
    if (fileInputRef.current) {
      fileInputRef.current.value = ''; // Clear the input value
    }
  }, [onFilesSelected]);

  const dropzoneClasses = `
    flex flex-col items-center justify-center
    w-full h-32 border-2 border-dashed rounded-lg
    transition-colors duration-200 ease-in-out
    ${disabled || isLoading ? 'bg-gray-100 border-gray-300 text-gray-400 cursor-not-allowed' : 'bg-gray-50 hover:bg-gray-100 cursor-pointer'}
    ${isDragging && !disabled && !isLoading ? 'border-blue-500 bg-blue-50' : 'border-gray-300'}
    ${error ? 'border-red-500' : ''}
  `;

  return (
    <div className={`space-y-2 ${className}`}>
      {label && <Label htmlFor={name}>{label}</Label>}

      <div
        className={dropzoneClasses}
        onDragOver={handleDragOver}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleBrowseClick}
      >
        {isLoading ? (
          <Spinner size="md" />
        ) : (
          <>
            <svg
              className="w-8 h-8 mb-4 text-gray-500 dark:text-gray-400"
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 20 16"
            >
              <path
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M13 13h3a3 3 0 0 0 0-6h-.025A5.56 5.56 0 0 0 16 6.5 5.5 5.5 0 0 0 5.207 5.021C5.137 5.017 5.071 5 5 5a4 4 0 0 0 0 8h2.167M10 15V6m0 0L7 9m3-3 3 3"
              />
            </svg>
            <p className="mb-2 text-sm text-gray-500 dark:text-gray-400">
              <span className="font-semibold">Click to upload</span> or drag and drop
            </p>
            {accept && (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {accept.split(',').map(ext => ext.trim().toUpperCase()).join(', ')}
              </p>
            )}
          </>
        )}
        <input
          id={name}
          name={name}
          type="file"
          ref={fileInputRef}
          className="hidden"
          onChange={handleFileChange}
          multiple={multiple}
          accept={accept}
          disabled={disabled || isLoading}
        />
      </div>

      {selectedFiles.length > 0 && (
        <div className="mt-2 text-sm text-gray-600">
          <p className="font-medium">Selected files:</p>
          <ul className="list-disc list-inside">
            {selectedFiles.map((file, index) => (
              <li key={index}>{file.name} ({Math.round(file.size / 1024)} KB)</li>
            ))}
          </ul>
          {!disabled && !isLoading && (
            <button
              type="button"
              onClick={handleClearFiles}
              className="mt-2 text-red-600 hover:text-red-800 text-sm font-medium"
            >
              Clear files
            </button>
          )}
        </div>
      )}

      {error && <ErrorMessage message={error} />}
    </div>
  );
};
