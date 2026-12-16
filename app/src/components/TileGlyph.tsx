import React from 'react';
import { SpecialType, TileColor } from '../types/game';

interface GlazeGlyphProps {
  color: TileColor;
  className?: string;
}

/**
 * Distinct geometric kiln glyphs paired with each glaze color so gameplay is
 * 100% colorblind-accessible (never hue-only signaling).
 */
export const GlazeGlyph: React.FC<GlazeGlyphProps> = ({ color, className = 'w-6 h-6' }) => {
  switch (color) {
    case 'cobalt':
      // Wave crest
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M3.5 14.5C5.5 11.5 8 11.5 10 14.5C12 17.5 14.5 17.5 16.5 14.5C18 12.2 19.5 12 20.5 13.2"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M5 9.5C7 6.8 9.5 6.8 11.5 9.5C13.5 12.2 16 12.2 18 9.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.75"
          />
        </svg>
      );
    case 'amber':
      // Sunburst
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="4.2" fill="currentColor" />
          <path
            d="M12 3.2V5.6M12 18.4V20.8M3.2 12H5.6M18.4 12H20.8M5.8 5.8L7.5 7.5M16.5 16.5L18.2 18.2M18.2 5.8L16.5 7.5M7.5 16.5L5.8 18.2"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'jade':
      // Botanical leaf
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M19 5C12.5 5 7.2 8.2 5.8 14.5C5.5 16 6 17.8 7.5 18.5C13.8 17.5 18.2 12.6 19 5Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
            fill="currentColor"
            fillOpacity="0.22"
          />
          <path
            d="M6.5 18L14 10.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'cinnabar':
      // Kiln flame diamond
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 3.5L19 12L12 20.5L5 12L12 3.5Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
            fill="currentColor"
            fillOpacity="0.22"
          />
          <path d="M12 8.2L15 12L12 15.8L9 12L12 8.2Z" fill="currentColor" />
        </svg>
      );
    case 'plum':
      // Crescent moon
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M16.8 14.9A6.6 6.6 0 0 1 9.1 7.2a6.8 6.8 0 1 0 7.7 7.7Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
            fill="currentColor"
            fillOpacity="0.25"
          />
        </svg>
      );
  }
};

interface SpecialGlyphProps {
  special: SpecialType;
  className?: string;
}

export const SpecialGlyph: React.FC<SpecialGlyphProps> = ({ special, className = 'w-7 h-7' }) => {
  if (special === 'line_h') {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
        <path d="M3 14H25" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M8 9L3 14L8 19" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M20 9L25 14L20 19" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="14" cy="14" r="3" fill="currentColor" />
      </svg>
    );
  }
  if (special === 'line_v') {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
        <path d="M14 3V25" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M9 8L14 3L19 8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M9 20L14 25L19 20" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="14" cy="14" r="3" fill="currentColor" />
      </svg>
    );
  }
  if (special === 'bomb') {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
        <circle cx="14" cy="15" r="7.5" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="2.3" />
        <circle cx="14" cy="15" r="3.2" fill="currentColor" />
        <path d="M14 4V7.5M19 5.5L17.5 8.5M9 5.5L10.5 8.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (special === 'prism') {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
        <polygon
          points="14,2.5 24,9.5 20.5,22.5 7.5,22.5 4,9.5"
          fill="currentColor"
          fillOpacity="0.2"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <polygon points="14,6.5 19.5,14 14,21.5 8.5,14" fill="currentColor" />
      </svg>
    );
  }
  return null;
};

export const CrateGlyph: React.FC<{ hp: number }> = ({ hp }) => (
  <svg viewBox="0 0 40 40" fill="none" className="w-full h-full" aria-hidden="true">
    <rect
      x="3"
      y="3"
      width="34"
      height="34"
      rx="6"
      fill={hp >= 2 ? '#5C4433' : '#4A3A2E'}
      stroke={hp >= 2 ? '#D4A373' : '#9C7B5E'}
      strokeWidth={hp >= 2 ? '2.4' : '1.6'}
    />
    <path d="M9 9H31V31H9V9Z" stroke="#E6CCB2" strokeOpacity={hp >= 2 ? 0.45 : 0.25} strokeWidth="1.2" />
    {hp >= 2 ? (
      <>
        <circle cx="10" cy="10" r="1.8" fill="#F59E0B" />
        <circle cx="30" cy="10" r="1.8" fill="#F59E0B" />
        <circle cx="10" cy="30" r="1.8" fill="#F59E0B" />
        <circle cx="30" cy="30" r="1.8" fill="#F59E0B" />
        <path d="M15 20H25M20 15V25" stroke="#FDE68A" strokeWidth="2" strokeLinecap="round" />
      </>
    ) : (
      <path
        d="M11 12L18 19L15 24L22 29M27 11L21 17"
        stroke="#1C1410"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    )}
  </svg>
);

export const SunstoneLogoMark: React.FC<{ className?: string }> = ({ className = 'w-11 h-11' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <rect x="4" y="4" width="40" height="40" rx="10" fill="#18202C" stroke="#D97706" strokeWidth="1.8" />
    <path d="M24 9L37 24L24 39L11 24L24 9Z" fill="#F59E0B" fillOpacity="0.16" stroke="#F59E0B" strokeWidth="1.8" />
    <circle cx="24" cy="24" r="5.5" fill="#FBBF24" />
    <path d="M24 13V16M24 32V35M13 24H16M32 24H35" stroke="#FDE68A" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);
