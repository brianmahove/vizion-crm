import React from 'react';

const inputStyle = {
  width: '100%',
  padding: '8px 12px',
  border: '1px solid var(--gray-300)',
  borderRadius: 'var(--radius)',
  fontSize: 14,
  color: 'var(--gray-800)',
  background: 'white',
  outline: 'none',
  transition: 'border-color 0.15s',
};

export function FormField({ label, required, children, error }) {
  return (
    <div style={{ marginBottom: 16 }}>
      {label && (
        <label style={{ display: 'block', fontSize: 13, fontWeight: 500, marginBottom: 6, color: 'var(--gray-700)' }}>
          {label}{required && <span style={{ color: 'var(--danger)' }}> *</span>}
        </label>
      )}
      {children}
      {error && <p style={{ fontSize: 12, color: 'var(--danger)', marginTop: 4 }}>{error}</p>}
    </div>
  );
}

export function Input({ label, required, error, ...props }) {
  return (
    <FormField label={label} required={required} error={error}>
      <input style={inputStyle} {...props} />
    </FormField>
  );
}

export function Select({ label, required, error, children, ...props }) {
  return (
    <FormField label={label} required={required} error={error}>
      <select style={{ ...inputStyle, cursor: 'pointer' }} {...props}>
        {children}
      </select>
    </FormField>
  );
}

export function Textarea({ label, required, error, rows = 3, ...props }) {
  return (
    <FormField label={label} required={required} error={error}>
      <textarea style={{ ...inputStyle, resize: 'vertical', minHeight: rows * 24 }} {...props} />
    </FormField>
  );
}
