import React from 'react';

export default function Card({ children, style = {}, padding = '20px' }) {
  return (
    <div style={{
      background: 'var(--white)',
      borderRadius: 'var(--radius)',
      boxShadow: 'var(--shadow-sm)',
      border: '1px solid var(--gray-200)',
      padding,
      ...style,
    }}>
      {children}
    </div>
  );
}
