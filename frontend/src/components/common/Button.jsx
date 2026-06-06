import React from 'react';

const variants = {
  primary: { background: 'var(--primary)', color: 'white', border: '1px solid var(--primary)' },
  secondary: { background: 'white', color: 'var(--primary)', border: '1px solid var(--primary)' },
  danger: { background: 'var(--danger)', color: 'white', border: '1px solid var(--danger)' },
  ghost: { background: 'transparent', color: 'var(--gray-600)', border: '1px solid var(--gray-300)' },
};

export default function Button({ children, variant = 'primary', size = 'md', disabled, onClick, type = 'button', style = {} }) {
  const base = variants[variant] || variants.primary;
  const padding = size === 'sm' ? '5px 12px' : size === 'lg' ? '10px 24px' : '7px 16px';
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{
        ...base,
        padding,
        borderRadius: 'var(--radius)',
        fontSize: size === 'sm' ? 12 : 14,
        fontWeight: 500,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.6 : 1,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        transition: 'opacity 0.15s',
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      {children}
    </button>
  );
}
