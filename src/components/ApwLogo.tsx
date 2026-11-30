import React from 'react';

interface ApwLogoProps {
  variant?: 'light' | 'dark' | 'mark';
  className?: string;
}

/**
 * Vector reproduction of the Arch Point Wellness Pvt. Ltd. (APW) logo:
 * Dual blue/navy and gold/orange segmented rainbow arc terminating at an orange point,
 * paired with ARCH POINT (R) WELLNESS PVT. LTD. wordmark.
 */
export const ApwLogo: React.FC<ApwLogoProps> = ({ variant = 'light', className = '' }) => {
  const isDarkBg = variant === 'dark';
  const textColor = isDarkBg ? '#FAF6EF' : '#1E3269';
  const outerBlue = isDarkBg ? '#93C5FD' : '#003C91';
  const outerLeftTip = isDarkBg ? '#BFDBFE' : '#001C78';
  const innerGold = '#F9C200';
  const accentOrange = '#EE7C15';

  if (variant === 'mark') {
    return (
      <svg
        viewBox="0 0 120 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className || 'h-8 w-10'}
        role="img"
        aria-label="Arch Point Wellness"
      >
        {/* Outer left segment */}
        <path
          d="M10 52 C14 42, 19 34, 24 28 L31 28 C25 36, 20 44, 17 52 Z"
          fill={outerLeftTip}
        />
        {/* Outer main sweeping arc */}
        <path
          d="M27 25 C46 7, 74 4, 98 20 L95 22 C73 9, 48 11, 32 25 Z"
          fill={outerBlue}
        />
        {/* Outer right tip past diagonal notch */}
        <path d="M100 21.5 C103 23.8, 106 26.2, 108.5 28.5 C105.5 26.8, 102.5 25, 98.5 22.8 Z" fill={outerBlue} />
        {/* Inner left orange block */}
        <path
          d="M20 52 C24 43, 29 36, 35 29 L46 29 C39 36, 33 44, 30 52 Z"
          fill={accentOrange}
        />
        {/* Inner main gold arc */}
        <path
          d="M38 26 C55 11, 78 10, 96 23 L94 26 C77 15, 58 17, 46 26 Z"
          fill={innerGold}
        />
        {/* Inner right tip past diagonal notch */}
        <path d="M98 24.5 C101.5 27, 104.5 29.4, 107.5 31.8 C104 29.8, 100.5 27.6, 96.5 25.8 Z" fill={innerGold} />
        {/* Signature orange focal dot */}
        <circle cx="110" cy="36" r="4.5" fill={accentOrange} />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 420 132"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className || 'h-12 w-auto'}
      role="img"
      aria-label="Arch Point Wellness Pvt. Ltd."
    >
      {/* Left lower outer navy tip below horizontal split */}
      <path
        d="M5 98 C10 83, 16 71, 22 62 L35 62 C28 73, 22 85, 19 98 Z"
        fill={outerLeftTip}
      />
      {/* Left lower inner orange wedge below horizontal split */}
      <path
        d="M25 98 C30 85, 37 73, 45 62 L73 62 C63 74, 54 85, 49 98 Z"
        fill={accentOrange}
      />
      {/* Upper outer royal blue arc up to diagonal notch */}
      <path
        d="M26 57 C69 12, 165 -2, 238 14 C258 18.5, 275 26, 289 35.5 L285 38 C264 25, 238 16, 206 13 C140 7, 74 22, 38 57 Z"
        fill={outerBlue}
      />
      {/* Upper outer tip beyond diagonal notch */}
      <path
        d="M292 37.5 C300 43, 306 48.2, 311 53 C305 49, 297.5 44, 288 39.5 Z"
        fill={outerBlue}
      />
      {/* Upper inner warm gold arc up to diagonal notch */}
      <path
        d="M49 57 C90 19, 174 8, 236 25 C255 30, 271 37.5, 284 46.5 L281 49.5 C262 38, 238 30, 208 28 C149 24, 96 36, 75 57 Z"
        fill={innerGold}
      />
      {/* Upper inner tip beyond diagonal notch */}
      <path
        d="M287 48.5 C295 53.8, 301 58.2, 307 62.2 C300 59, 292.5 54.6, 284 50.5 Z"
        fill={innerGold}
      />
      {/* Arch Point orange dot */}
      <circle cx="315" cy="61" r="6.5" fill={accentOrange} />

      {/* Wordmark: ARCH POINT */}
      <text
        x="85"
        y="99"
        fill={textColor}
        fontFamily="'DM Sans', Arial, sans-serif"
        fontWeight="800"
        fontSize="35"
        letterSpacing="2.4"
      >
        ARCH POINT
      </text>

      {/* Registered mark */}
      <circle cx="394" cy="68" r="10.5" stroke={textColor} strokeWidth="1.8" />
      <text
        x="394"
        y="72.5"
        textAnchor="middle"
        fill={textColor}
        fontFamily="'DM Sans', Arial, sans-serif"
        fontWeight="700"
        fontSize="12"
      >
        R
      </text>

      {/* Subtitle: WELLNESS PVT. LTD. */}
      <text
        x="236"
        y="124"
        textAnchor="middle"
        fill={textColor}
        fontFamily="'Fraunces', Georgia, serif"
        fontWeight="500"
        fontSize="21.5"
        letterSpacing="2.8"
      >
        WELLNESS PVT. LTD.
      </text>
    </svg>
  );
};

export const APW_LOGO_PRINT_SVG = `<svg viewBox="0 0 420 132" width="168" height="53" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Arch Point Wellness Pvt. Ltd.">
  <path d="M5 98 C10 83, 16 71, 22 62 L35 62 C28 73, 22 85, 19 98 Z" fill="#001C78"/>
  <path d="M25 98 C30 85, 37 73, 45 62 L73 62 C63 74, 54 85, 49 98 Z" fill="#EE7C15"/>
  <path d="M26 57 C69 12, 165 -2, 238 14 C258 18.5, 275 26, 289 35.5 L285 38 C264 25, 238 16, 206 13 C140 7, 74 22, 38 57 Z" fill="#003C91"/>
  <path d="M292 37.5 C300 43, 306 48.2, 311 53 C305 49, 297.5 44, 288 39.5 Z" fill="#003C91"/>
  <path d="M49 57 C90 19, 174 8, 236 25 C255 30, 271 37.5, 284 46.5 L281 49.5 C262 38, 238 30, 208 28 C149 24, 96 36, 75 57 Z" fill="#F9C200"/>
  <path d="M287 48.5 C295 53.8, 301 58.2, 307 62.2 C300 59, 292.5 54.6, 284 50.5 Z" fill="#F9C200"/>
  <circle cx="315" cy="61" r="6.5" fill="#EE7C15"/>
  <text x="85" y="99" fill="#1E3269" font-family="Arial, sans-serif" font-weight="800" font-size="35" letter-spacing="2.4">ARCH POINT</text>
  <circle cx="394" cy="68" r="10.5" stroke="#1E3269" stroke-width="1.8"/>
  <text x="394" y="72.5" text-anchor="middle" fill="#1E3269" font-family="Arial, sans-serif" font-weight="700" font-size="12">R</text>
  <text x="236" y="124" text-anchor="middle" fill="#1E3269" font-family="Georgia, serif" font-weight="500" font-size="21.5" letter-spacing="2.8">WELLNESS PVT. LTD.</text>
</svg>`;
