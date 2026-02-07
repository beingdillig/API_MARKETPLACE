import React from 'react';

interface SpinnerProps {
  /**
   * Defines the size of the spinner.
   * @default 'md'
   */
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /**
   * Additional CSS classes to apply to the spinner.
   * Use Tailwind CSS classes for custom colors (e.g., 'text-blue-500') or other styles.
   */
  className?: string;
}

/**
 * A simple animated spinner component for indicating loading states.
 * The color of the spinner can be controlled by passing a `text-` color class via the `className` prop.
 */
export const Spinner: React.FC<SpinnerProps> = ({ size = 'md', className = '' }) => {
  const sizeClasses = {
    sm: 'h-4 w-4 border-2',
    md: 'h-6 w-6 border-2',
    lg: 'h-8 w-8 border-2',
    xl: 'h-10 w-10 border-2',
  };

  return (
    <div
      className={`
        animate-spin
        rounded-full
        ${sizeClasses[size]}
        border-solid
        border-current
        border-t-transparent
        ${className}
      `}
      role="status"
      aria-label="Loading"
    >
      <span className="sr-only">Loading...</span>
    </div>
  );
};
