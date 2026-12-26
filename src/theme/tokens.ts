import { AccentThemeKey } from '../types';

export interface AccentPalette {
  key: AccentThemeKey;
  label: string;
  primary: string;
  primaryHover: string;
  primaryMuted: string;
  primaryBorder: string;
  onPrimary: string;
  glow: string;
}

export const ACCENT_THEMES: Record<AccentThemeKey, AccentPalette> = {
  lime: {
    key: 'lime',
    label: 'Signal Lime',
    primary: '#B5FF79',
    primaryHover: '#C8FF9B',
    primaryMuted: 'rgba(181, 255, 121, 0.12)',
    primaryBorder: 'rgba(181, 255, 121, 0.30)',
    onPrimary: '#081202',
    glow: '0 0 24px rgba(181, 255, 121, 0.18)',
  },
  emerald: {
    key: 'emerald',
    label: 'Emerald',
    primary: '#10B981',
    primaryHover: '#34D399',
    primaryMuted: 'rgba(16, 185, 129, 0.12)',
    primaryBorder: 'rgba(16, 185, 129, 0.30)',
    onPrimary: '#041A12',
    glow: '0 0 24px rgba(16, 185, 129, 0.18)',
  },
  cyan: {
    key: 'cyan',
    label: 'Arc Cyan',
    primary: '#22D3EE',
    primaryHover: '#67E8F9',
    primaryMuted: 'rgba(34, 211, 238, 0.12)',
    primaryBorder: 'rgba(34, 211, 238, 0.30)',
    onPrimary: '#041A20',
    glow: '0 0 24px rgba(34, 211, 238, 0.18)',
  },
  amber: {
    key: 'amber',
    label: 'Solar Amber',
    primary: '#F59E0B',
    primaryHover: '#FBBF24',
    primaryMuted: 'rgba(245, 158, 11, 0.12)',
    primaryBorder: 'rgba(245, 158, 11, 0.30)',
    onPrimary: '#1A1102',
    glow: '0 0 24px rgba(245, 158, 11, 0.18)',
  },
  violet: {
    key: 'violet',
    label: 'Pulse Violet',
    primary: '#A78BFA',
    primaryHover: '#C4B5FD',
    primaryMuted: 'rgba(167, 139, 250, 0.12)',
    primaryBorder: 'rgba(167, 139, 250, 0.30)',
    onPrimary: '#140B29',
    glow: '0 0 24px rgba(167, 139, 250, 0.18)',
  },
};

export interface AvatarOption {
  id: string;
  label: string;
  glyph: string;
  bg: string;
  imageSrc?: string;
}

export const AVATAR_OPTIONS: AvatarOption[] = [
  { id: 'custom-pfp', label: 'LIFEO Profile', glyph: 'L', bg: 'from-lime-400/20 to-emerald-600/10', imageSrc: './pfp.jpg' },
  { id: 'hex-lime', label: 'Operator', glyph: '◈', bg: 'from-lime-400/25 to-emerald-600/15' },
  { id: 'blade-cyan', label: 'Strategist', glyph: '⟡', bg: 'from-cyan-400/25 to-blue-600/15' },
  { id: 'prism-amber', label: 'Builder', glyph: '⬡', bg: 'from-amber-400/25 to-orange-600/15' },
  { id: 'nova-violet', label: 'Scholar', glyph: '✦', bg: 'from-violet-400/25 to-purple-600/15' },
  { id: 'shield-emerald', label: 'Guardian', glyph: '⬢', bg: 'from-emerald-400/25 to-teal-600/15' },
];
