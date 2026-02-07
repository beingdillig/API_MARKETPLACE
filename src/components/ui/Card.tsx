import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
}

export const Card: React.FC<CardProps> = ({ children, className, ...props }) => {
  const baseStyles = 'bg-white rounded-lg shadow-md p-6 border border-gray-200';
  const combinedStyles = `${baseStyles} ${className || ''}`.trim();

  return (
    <div className={combinedStyles} {...props}>
      {children}
    </div>
  );
};