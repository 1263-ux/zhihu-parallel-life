import React, { useState } from "react";
import type { CompanionCharacterConfig } from "../config/character";
import { resolveCharacterAvatarFile } from "../lib/artRegistry";

interface CompanionBadgeProps {
  character: CompanionCharacterConfig;
  message: string;
  modeBadge?: string;
  compact?: boolean;
}

const InlineFoxAvatar: React.FC<{ scarfColor: string }> = ({ scarfColor }) => (
  <svg width="40" height="40" viewBox="0 0 48 48" fill="none" aria-hidden="true">
    <circle cx="24" cy="24" r="22" fill="#FFFDF8" stroke="#E5DBC7" strokeWidth="1.5" />
    {/* Fox ears */}
    <path d="M13 21L15 10L22 17Z" fill="#FFF7EB" stroke="#3B3128" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M35 21L33 10L26 17Z" fill="#FFF7EB" stroke="#3B3128" strokeWidth="1.6" strokeLinejoin="round" />
    {/* Head */}
    <ellipse cx="24" cy="25" rx="11.5" ry="9.5" fill="#FFFFFF" stroke="#3B3128" strokeWidth="1.6" />
    {/* Eyes */}
    <circle cx="20" cy="24" r="1.5" fill="#3B3128" />
    <circle cx="28" cy="24" r="1.5" fill="#3B3128" />
    {/* Nose */}
    <ellipse cx="24" cy="27" rx="1.8" ry="1.2" fill="#3B3128" />
    {/* Signature scarf */}
    <path
      d="M15 32.5C18 35 30 35 33 32.5L31.5 37.5C27 38.8 21 38.8 16.5 37.5Z"
      fill={scarfColor}
    />
    <path d="M27.5 35.5L30 42L26 41.5Z" fill={scarfColor} />
  </svg>
);

export const CompanionBadge: React.FC<CompanionBadgeProps> = ({
  character,
  message,
  modeBadge,
  compact = false,
}) => {
  const externalAvatar = resolveCharacterAvatarFile(character.avatarAssetPath);
  const [imgErr, setImgErr] = useState(false);

  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: 12,
        padding: compact ? "10px 13px" : "13px 16px",
        borderRadius: "15px 18px 16px 14px",
        background: character.surfaceTint,
        border: `1px solid ${character.borderTint}`,
      }}
    >
      <div style={{ flexShrink: 0, marginTop: 1 }}>
        {externalAvatar && !imgErr ? (
          <img
            src={`./${externalAvatar}`}
            alt={character.name}
            onError={() => setImgErr(true)}
            style={{
              width: 40,
              height: 40,
              borderRadius: "50%",
              objectFit: "cover",
              border: "1.5px solid #E5DBC7",
              background: "#FFFDF8",
            }}
          />
        ) : (
          <InlineFoxAvatar scarfColor={character.scarfColor} />
        )}
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            flexWrap: "wrap",
            marginBottom: 4,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span
              style={{
                fontFamily: "var(--font-serif)",
                fontWeight: 700,
                fontSize: 13.5,
                color: "#3B3128",
              }}
            >
              {character.name}
            </span>
            <span
              style={{
                fontSize: 11,
                color: "#557184",
                background: "rgba(255,255,255,0.72)",
                padding: "1px 8px",
                borderRadius: 999,
                border: "1px solid rgba(184, 206, 228, 0.7)",
              }}
            >
              {character.motto}
            </span>
          </div>
          {modeBadge && (
            <span style={{ fontSize: 11, color: "#6D5E50" }}>{modeBadge}</span>
          )}
        </div>

        <div
          style={{
            fontSize: compact ? 13 : 13.5,
            lineHeight: 1.62,
            color: "#3B3128",
          }}
        >
          {message}
        </div>
      </div>
    </div>
  );
};
