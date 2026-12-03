import React from "react";
import type { RoastMood } from "../types/domain";
import { getKanshanWatercolorSpritePosition } from "../lib/artRegistry";

interface KanshanPortraitProps {
  mood?: RoastMood;
  size?: number;
  useAltCharacter?: boolean;
  altLabel?: string;
}

/**
 * Renders the hand-painted watercolor Liu Kanshan 2x2 expression sheet cleanly
 * (replaces crude geometric SVG stick-fox).
 */
export const KanshanPortrait: React.FC<KanshanPortraitProps> = ({
  mood = "sip-tea",
  size = 56,
  useAltCharacter = false,
  altLabel = "刘看山",
}) => {
  if (useAltCharacter) {
    return (
      <div
        role="img"
        aria-label={altLabel}
        style={{
          width: size,
          height: size,
          borderRadius: "50%",
          background: "#FAF6EE",
          border: "1.5px solid #E5DBC7",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: Math.round(size * 0.45),
          flexShrink: 0,
        }}
      >
        🦊
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={altLabel}
      style={{
        width: size,
        height: size,
        borderRadius: 14,
        overflow: "hidden",
        backgroundColor: "#FAF6EE",
        border: "1px solid rgba(206, 192, 168, 0.72)",
        boxShadow: "0 4px 12px rgba(59, 49, 40, 0.08)",
        flexShrink: 0,
        position: "relative",
      }}
    >
      <div
        style={{
          width: "100%",
          height: "100%",
          backgroundImage: "url(./art/v6/kanshan-sheet.jpg)",
          backgroundSize: "204% 204%",
          backgroundPosition: getKanshanWatercolorSpritePosition(mood),
          backgroundRepeat: "no-repeat",
          transform: "scale(1.06)",
        }}
      />
    </div>
  );
};
