
import React from 'react';

interface FormFieldProps {
  label: string;
  children: React.ReactNode;
}

export const BookingFormField = ({ label, children }: FormFieldProps) => (
  <div className="space-y-2">
    <label className="text-sm font-medium">{label}</label>
    {children}
  </div>
);
