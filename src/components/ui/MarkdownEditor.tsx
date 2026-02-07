import React from 'react';
import { Label } from './Label';
import { ErrorMessage } from './ErrorMessage';

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  className?: string;
  label?: string;
  error?: string;
  name?: string;
  readOnly?: boolean;
  disabled?: boolean;
}

export const MarkdownEditor: React.FC<MarkdownEditorProps> = ({
  value,
  onChange,
  placeholder = "Write your Markdown here...",
  rows = 10,
  className = "",
  label,
  error,
  name,
  readOnly = false,
  disabled = false,
}) => {
  const handleChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (!readOnly && !disabled) {
      onChange(event.target.value);
    }
  };

  const baseClasses = "block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6";
  const errorClasses = error ? "ring-red-500 focus:ring-red-500" : "";
  const readOnlyOrDisabledClasses = (readOnly || disabled) ? "bg-gray-50 cursor-not-allowed opacity-75" : "";

  return (
    <div className={`relative ${className}`}>
      {label && <Label htmlFor={name}>{label}</Label>}
      <textarea
        id={name}
        name={name}
        value={value}
        onChange={handleChange}
        placeholder={placeholder}
        rows={rows}
        className={`${baseClasses} ${errorClasses} ${readOnlyOrDisabledClasses} mt-1`}
        readOnly={readOnly}
        disabled={disabled}
      />
      {error && <ErrorMessage message={error} className="mt-1" />}
    </div>
  );
};