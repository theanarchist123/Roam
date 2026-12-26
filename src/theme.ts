export const color = {
  ink: '#0B0B1A',
  muted: '#6B7280',
  white: '#FFFFFF',
  surface: '#F4F5F7',
  border: '#E5E7EB',
  yellow: '#FFC629',
  amber: '#FFAA00',
  lavender: '#C9B4FF',
  lavenderLight: '#F0EBFF',
  purple: '#5636C9',
  glass: 'rgba(255,255,255,0.74)',
  shade: 'rgba(11,11,26,0.73)',
  danger: '#AE232D',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, edge: 20, xl: 24, xxl: 32, section: 40 } as const;
export const radius = { input: 18, card: 22, sheet: 32, pill: 999 } as const;
export const font = { regular: 'Jakarta', medium: 'JakartaMedium', semibold: 'JakartaSemibold', bold: 'JakartaBold' } as const;
export const layout = { maxWidth: 492, tabHeight: 84, touch: 48 } as const;
