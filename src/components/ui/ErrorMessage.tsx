import React from 'react';

interface ErrorMessageProps {
  message?: string | null;
  className?: string;
}

const ErrorMessage: React.FC<ErrorMessageProps> = ({ message, className }) => {
  if (!message) {
    return null;
  }

  return (
    <div className={`text-red-500 text-sm mt-1 ${className || ''}`} role="alert">
      {message}
    </div>
  );
};

export { ErrorMessage };