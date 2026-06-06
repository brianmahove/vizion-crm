export const colors = {
  primary: '#1A4F8A',
  accent: '#2E86C1',
  accentLight: '#d6eaf8',
  success: '#27ae60',
  warning: '#f39c12',
  danger: '#e74c3c',
  dangerLight: '#fdecea',
  white: '#ffffff',
  gray50: '#f9fafb',
  gray100: '#f3f4f6',
  gray200: '#e5e7eb',
  gray300: '#d1d5db',
  gray400: '#9ca3af',
  gray500: '#6b7280',
  gray600: '#4b5563',
  gray700: '#374151',
  gray800: '#1f2937',
  gray900: '#111827',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const radius = {
  sm: 4,
  md: 8,
  lg: 12,
  full: 999,
};

export const typography = {
  h1: { fontSize: 24, fontWeight: '700', color: colors.gray900 },
  h2: { fontSize: 18, fontWeight: '600', color: colors.gray900 },
  h3: { fontSize: 15, fontWeight: '600', color: colors.gray800 },
  body: { fontSize: 14, color: colors.gray700 },
  caption: { fontSize: 12, color: colors.gray500 },
  ref: { fontFamily: 'Courier New', fontSize: 11, fontWeight: '600', color: colors.primary },
};

export const shadow = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
};
