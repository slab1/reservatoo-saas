import React from 'react';

interface FormFieldProps {
  label: string;
  children: React.ReactNode;
  required?: boolean;
  description?: string;
  className?: string;
  labelClassName?: string;
  htmlFor?: string;
}

export const BookingFormField: React.FC<FormFieldProps> = ({
  label,
  children,
  required,
  description,
  className,
  labelClassName,
  htmlFor,
}) => {
  return (
    <div className={`space-y-2 ${className}`}>
      <label htmlFor={htmlFor} className={`text-sm font-medium ${labelClassName}`}>
        {label}
        {required && <span className="text-destructive">*</span>}
      </label>
      {description && (
        <p className="text-xs text-muted-foreground">
          {description}
        </p>
      )}
      {children}
    </div>
  );
};