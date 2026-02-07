import React, { useRef, useEffect, useCallback } from 'react';
import { Button } from './Button';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode; // Add missing description prop
  children: React.ReactNode;
  footerContent?: React.ReactNode;
  className?: string;
  disableCloseOnOverlayClick?: boolean;
  disableCloseOnEscape?: boolean;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  footerContent,
  className = '',
  disableCloseOnOverlayClick = false,
  disableCloseOnEscape = false,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);

  // Handle click outside
  const handleOverlayClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (modalRef.current && !modalRef.current.contains(event.target as Node) && !disableCloseOnOverlayClick) {
        onClose();
      }
    },
    [onClose, disableCloseOnOverlayClick]
  );

  // Handle Escape key press
  const handleEscapePress = useCallback(
    (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !disableCloseOnEscape) {
        onClose();
      }
    },
    [onClose, disableCloseOnEscape]
  );

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      document.addEventListener('keydown', handleEscapePress);
      modalRef.current?.focus();
    } else {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', handleEscapePress);
    }

    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', handleEscapePress);
    };
  }, [isOpen, handleEscapePress]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={handleOverlayClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'modal-title' : undefined}
      aria-describedby={description ? 'modal-description' : undefined}
    >
      <div
        ref={modalRef}
        className={`relative w-full max-w-lg rounded-lg bg-white shadow-xl focus:outline-none ${className}`}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b p-4">
          <div className="pr-4">
            {title && (
              <h3 id="modal-title" className="text-xl font-semibold text-gray-900">
                {title}
              </h3>
            )}
            {description && (
              <p id="modal-description" className="mt-1 text-sm text-gray-500">
                {description}
              </p>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label="Close modal"
            className="ml-auto text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            <svg
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </Button>
        </div>

        {/* Modal Body */}
        <div className="max-h-[70vh] overflow-y-auto p-4">{children}</div>

        {/* Modal Footer */}
        {footerContent && (
          <div className="flex justify-end gap-2 border-t p-4">{footerContent}</div>
        )}
      </div>
    </div>
  );
};
