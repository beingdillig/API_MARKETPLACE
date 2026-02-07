import { useState, useCallback } from 'react';
import { FormValidationErrors } from '../types/common';

/**
 * Type definition for a validation function.
 * It takes the form values and returns an object mapping field names to error messages.
 */
type ValidateFunction<T> = (values: T) => FormValidationErrors<T>;

/**
 * A custom React hook for managing form state and validation.
 * It provides utilities for handling input changes, form submission, and error display.
 *
 * @template T The type of the form data object.
 * @param {T} initialState The initial state of the form data.
 * @param {ValidateFunction<T>} validate A function that performs validation on the form data.
 * @returns An object containing form data, errors, and handler functions.
 */
function useFormValidation<T extends Record<string, any>>(
  initialState: T,
  validate: ValidateFunction<T>
) {
  const [formData, setFormData] = useState<T>(initialState);
  const [errors, setErrors] = useState<FormValidationErrors<T>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  /**
   * Handles changes to form input elements.
   * Updates the formData state and clears any existing error for the changed field.
   */
  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const target = e.target as HTMLInputElement;
    const { name, type, value } = target;
    
    setFormData(prevData => ({
      ...prevData,
      [name]: type === 'checkbox' ? target.checked : value,
    }));

    // Clear error for the changed field immediately if it exists
    if (errors[name as keyof T]) {
      setErrors(prevErrors => {
        const newErrors = { ...prevErrors };
        delete newErrors[name as keyof T];
        return newErrors;
      });
    }
  }, [errors]); // `errors` is a dependency because we read its current state to clear specific errors

  /**
   * Handles form submission.
   * Performs validation and, if successful, executes the provided callback function.
   * Sets `isSubmitting` to true during the process.
   *
   * @param {(values: T) => Promise<void> | void} callback The function to execute if validation passes.
   */
  const handleSubmit = useCallback(async (callback: (values: T) => Promise<void> | void) => {
    setIsSubmitting(true);
    const validationErrors = validate(formData);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length === 0) {
      try {
        await callback(formData);
      } catch (err) {
        // Handle potential errors from the callback itself if needed
        console.error('Form submission callback failed:', err);
      }
    }
    setIsSubmitting(false);
  }, [formData, validate]);

  /**
   * Resets the form to its initial state, clearing all data and errors.
   */
  const resetForm = useCallback(() => {
    setFormData(initialState);
    setErrors({});
    setIsSubmitting(false);
  }, [initialState]);

  return {
    formData,
    setFormData, // Allows external setting of form data
    errors,
    setErrors,   // Allows external setting of errors (e.g., from API response)
    handleChange,
    handleSubmit,
    resetForm,
    isSubmitting,
  };
}

export default useFormValidation;