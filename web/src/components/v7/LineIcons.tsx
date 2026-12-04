import React from "react";

interface IconProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
}

export const IconSplit: React.FC<IconProps> = ({ size = 16, color = "currentColor", strokeWidth = 1.5 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3v18" />
    <path d="M8 8l-4 4 4 4" />
    <path d="M16 8l4 4-4 4" />
  </svg>
);

export const IconRain: React.FC<IconProps> = ({ size = 15, color = "currentColor", strokeWidth = 1.4 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round">
    <path d="M8 5l-2 6M14 4l-2 7M19 7l-2 6M10 14l-2 6M16 14l-2 6" />
  </svg>
);

export const IconLeaf: React.FC<IconProps> = ({ size = 15, color = "currentColor", strokeWidth = 1.4 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 20v-6" />
    <path d="M12 14C7 14 4 10 5 5c3 1 5.5 2.5 7 5 1.5-2.5 4-4 7-5 1 5-2 9-7 9z" />
  </svg>
);

export const IconCompass: React.FC<IconProps> = ({ size = 15, color = "currentColor", strokeWidth = 1.4 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="9" />
    <polygon points="16 8 14 14 8 16 10 10 16 8" />
  </svg>
);

export const IconArchive: React.FC<IconProps> = ({ size = 15, color = "currentColor", strokeWidth = 1.4 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="4" rx="1" />
    <path d="M5 8v11a1 1 0 001 1h12a1 1 0 001-1V8" />
    <path d="M10 13h4" />
  </svg>
);

export const IconSound: React.FC<IconProps & { muted?: boolean }> = ({
  size = 15,
  color = "currentColor",
  strokeWidth = 1.4,
  muted = false,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    {muted ? (
      <path d="M22 9l-6 6M16 9l6 6" />
    ) : (
      <>
        <path d="M15.5 8.5a5 5 0 010 7" />
        <path d="M18.5 5.5a9 9 0 010 13" />
      </>
    )}
  </svg>
);

export const IconDownload: React.FC<IconProps> = ({ size = 15, color = "currentColor", strokeWidth = 1.5 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3v12" />
    <path d="M7 11l5 5 5-5" />
    <path d="M4 20h16" />
  </svg>
);

export const IconFilm: React.FC<IconProps> = ({ size = 15, color = "currentColor", strokeWidth = 1.5 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <polygon points="10 9 16 12 10 15 10 9" />
  </svg>
);

export const IconRewind: React.FC<IconProps> = ({ size = 14, color = "currentColor", strokeWidth = 1.5 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 12a9 9 0 103-6.7L3 8" />
    <path d="M3 3v5h5" />
  </svg>
);

export const IconQuoteHigh: React.FC<IconProps> = ({ size = 14, color = "currentColor", strokeWidth = 1.5 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3l2.6 5.4L20.5 9.3l-4.2 4.1 1 5.8L12 16.4l-5.3 2.8 1-5.8L3.5 9.3l5.9-.9L12 3z" />
  </svg>
);

export const IconQuoteSilent: React.FC<IconProps> = ({ size = 14, color = "currentColor", strokeWidth = 1.5 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3c2 2.5 2 4.5 0 6.5-2-2-2-4 0-6.5z" />
    <rect x="9" y="11" width="6" height="10" rx="1" />
    <path d="M7 21h10" />
  </svg>
);

export const IconAlert: React.FC<IconProps> = ({ size = 15, color = "currentColor", strokeWidth = 1.5 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 8v5" />
    <circle cx="12" cy="16.5" r="0.6" fill={color} />
  </svg>
);

export const IconSliceKind: React.FC<IconProps & { kind: string }> = ({
  size = 14,
  color = "currentColor",
  strokeWidth = 1.5,
  kind,
}) => {
  if (kind === "email") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M3 7l9 6 9-6" />
      </svg>
    );
  }
  if (kind === "sms-bill") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <path d="M2 10h20" />
      </svg>
    );
  }
  if (kind === "medical") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
        <path d="M14 2v6h6M8 13h8M8 17h5" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z" />
    </svg>
  );
};
