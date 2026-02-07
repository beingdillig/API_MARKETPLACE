import React from 'react';
import { Label } from './Label';
import { ErrorMessage } from './ErrorMessage';

// Base props common to both input and textarea
interface CommonInputProps {
  label?: string;
  name: string; // Ensure name is always present for form handling
  error?: string;
  className?: string; // Additional classes for the input/textarea element itself
}

// Props for a standard input element
interface StandardInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'name'>, CommonInputProps {
  textarea?: false; // Explicitly mark as not a textarea
}

// Props for a textarea element
interface TextareaInputProps extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'name'>, CommonInputProps {
  textarea: true; // Explicitly mark as a textarea
  rows?: number; // Number of rows for textarea
}

// Discriminated union type for InputProps
type InputProps = StandardInputProps | TextareaInputProps;

const baseInputClasses = `
  block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm
  ring-1 ring-inset ring-gray-300 placeholder:text-gray-400
  focus:ring-2 focus:ring-inset focus:ring-indigo-600
  sm:text-sm sm:leading-6
  transition-colors duration-200 ease-in-out
`;

const errorInputClasses = `
  ring-red-500 focus:ring-red-500
`;

const disabledInputClasses = `
  bg-gray-100 text-gray-500 cursor-not-allowed
`;

export const Input = React.forwardRef<
  HTMLInputElement | HTMLTextAreaElement,
  InputProps
>(({ label, name, error, className, textarea, ...props }, ref) => {
  const inputId = props.id || name;

  const combinedInputClasses = [
    baseInputClasses,
    error ? errorInputClasses : '',
    props.disabled ? disabledInputClasses : '',
    className,
  ].filter(Boolean).join(' ').trim();

  return (
    <div className="mb-4">
      {label && (
        <Label htmlFor={inputId} className="mb-1">
          {label}
          {props.required && <span className="text-red-500 ml-1">*</span>}
        </Label>
      )}
      {textarea ? (
        <textarea
          id={inputId}
          name={name}
          rows={(props as TextareaInputProps).rows || 3}
          className={combinedInputClasses}
          ref={ref as React.Ref<HTMLTextAreaElement>}
          {...(props as React.TextareaHTMLAttributes<HTMLTextAreaElement>)}
        />
      ) : (
        <input
          id={inputId}
          name={name}
          className={combinedInputClasses}
          ref={ref as React.Ref<HTMLInputElement>}
          {...(props as React.InputHTMLAttributes<HTMLInputElement>)}
        />
      )}
      {error && <ErrorMessage message={error} className="mt-1" />}
    </div>
  );
});

Input.displayName = 'Input';