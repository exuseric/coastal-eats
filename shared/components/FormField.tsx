import { AnyFieldApi } from '@tanstack/react-form-nextjs';
import {HTMLInputTypeAttribute, InputHTMLAttributes} from 'react';

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
    field: AnyFieldApi;
    label: string;
}

export function FormInput({ field, label, type = 'text', placeholder }: FormFieldProps) {
    const hasError = field.state.meta.isTouched && field.state.meta.errors.length > 0;

    return (
        <div className="flex flex-col gap-1.5">
            <label htmlFor={field.name} className="text-sm font-medium text-heading">
                {label}
            </label>
            <input
                id={field.name}
                name={field.name}
                type={type}
                placeholder={placeholder}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
                aria-invalid={hasError}
                aria-describedby={hasError ? `${field.name}-error` : undefined}
                className={`input ${hasError ? 'input-error' : ''}`}
            />
            {hasError && (
                <span id={`${field.name}-error`} role="alert" className="text-xs bg-error-container/10 text-on-error-container p-1">
                    {field.state.meta.errors[0]?.message}
                </span>
            )}
        </div>
    );
}