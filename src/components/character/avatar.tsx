import type { AvatarConfig } from "@/db/schema";

const SKIN_TONES = ["#FDDBB4", "#F5C18A", "#D4956A", "#A0624A", "#6B3A2E"];
const HAIR_COLORS = ["#2C1810", "#6B4226", "#C4832B", "#D4A843", "#E8E8E8"];

interface AvatarProps {
  config: AvatarConfig;
  size?: number;
  className?: string;
  "aria-hidden"?: boolean;
}

export function Avatar({ config, size = 80, className, "aria-hidden": ariaHidden }: AvatarProps) {
  const skin = SKIN_TONES[config.skinTone] ?? SKIN_TONES[2]!;
  const hair = HAIR_COLORS[config.hair % HAIR_COLORS.length]!;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden={ariaHidden}
      role={ariaHidden ? undefined : "img"}
    >
      {/* Background */}
      <circle cx="40" cy="40" r="40" fill="var(--color-muted, #f1f5f9)" />

      {/* Body */}
      <OutfitLayer outfitId={config.outfitId} skin={skin} />

      {/* Head */}
      <ellipse cx="40" cy="28" rx="14" ry="15" fill={skin} />

      {/* Eyes */}
      <EyeLayer eyeStyle={config.eyeStyle} />

      {/* Nose (simple dot) */}
      <circle cx="40" cy="32" r="1.2" fill={skin === SKIN_TONES[0] ? "#d4a0a0" : "#5a3020"} opacity="0.5" />

      {/* Mouth */}
      <path d="M36 36 Q40 39 44 36" stroke="#8b5a4a" strokeWidth="1.2" fill="none" strokeLinecap="round" />

      {/* Hair */}
      <HairLayer hairStyle={config.hair} color={hair} />

      {/* Wheelchair accessory */}
      {config.hasWheelchair ? <WheelchairLayer /> : null}
    </svg>
  );
}

// ─── Outfit layers ────────────────────────────────────────────────────────────

const OUTFIT_COLORS = ["#4a6fa5", "#5c8a5c", "#8a5c7a"];

function OutfitLayer({ outfitId, skin }: { outfitId: number; skin: string }) {
  const color = OUTFIT_COLORS[outfitId % OUTFIT_COLORS.length]!;
  const shade = outfitId === 0 ? "#3a5a8a" : outfitId === 1 ? "#4a7a4a" : "#7a4a6a";

  return (
    <g>
      {/* Neck */}
      <rect x="36" y="41" width="8" height="6" fill={skin} />
      {/* Shoulders */}
      <path d="M22 58 Q24 47 36 45 L44 45 Q56 47 58 58 L58 72 L22 72 Z" fill={color} />
      {/* Collar shading */}
      <path d="M36 45 L40 50 L44 45" fill={shade} opacity="0.4" />
    </g>
  );
}

// ─── Eye layers ───────────────────────────────────────────────────────────────

function EyeLayer({ eyeStyle }: { eyeStyle: number }) {
  if (eyeStyle === 1) {
    // Almond
    return (
      <g>
        <ellipse cx="34" cy="28" rx="3.5" ry="2.5" fill="white" />
        <ellipse cx="34" cy="28" rx="2" ry="1.8" fill="#3a2a1a" />
        <ellipse cx="46" cy="28" rx="3.5" ry="2.5" fill="white" />
        <ellipse cx="46" cy="28" rx="2" ry="1.8" fill="#3a2a1a" />
      </g>
    );
  }
  if (eyeStyle === 2) {
    // Wide + lashes
    return (
      <g>
        <ellipse cx="34" cy="28" rx="4" ry="3" fill="white" />
        <ellipse cx="34" cy="28" rx="2.5" ry="2.2" fill="#2a1a0a" />
        <line x1="31" y1="25.5" x2="30" y2="24" stroke="#2a1a0a" strokeWidth="0.8" />
        <line x1="34" y1="25" x2="34" y2="23.5" stroke="#2a1a0a" strokeWidth="0.8" />
        <line x1="37" y1="25.5" x2="38" y2="24" stroke="#2a1a0a" strokeWidth="0.8" />
        <ellipse cx="46" cy="28" rx="4" ry="3" fill="white" />
        <ellipse cx="46" cy="28" rx="2.5" ry="2.2" fill="#2a1a0a" />
        <line x1="43" y1="25.5" x2="42" y2="24" stroke="#2a1a0a" strokeWidth="0.8" />
        <line x1="46" y1="25" x2="46" y2="23.5" stroke="#2a1a0a" strokeWidth="0.8" />
        <line x1="49" y1="25.5" x2="50" y2="24" stroke="#2a1a0a" strokeWidth="0.8" />
      </g>
    );
  }
  // Default round
  return (
    <g>
      <circle cx="34" cy="28" r="3.5" fill="white" />
      <circle cx="34" cy="28" r="2" fill="#3a2a1a" />
      <circle cx="46" cy="28" r="3.5" fill="white" />
      <circle cx="46" cy="28" r="2" fill="#3a2a1a" />
      <circle cx="35" cy="27" r="0.8" fill="white" />
      <circle cx="47" cy="27" r="0.8" fill="white" />
    </g>
  );
}

// ─── Hair layers ──────────────────────────────────────────────────────────────

function HairLayer({ hairStyle, color }: { hairStyle: number; color: string }) {
  switch (hairStyle % 5) {
    case 0: // Short
      return (
        <path
          d="M26 25 Q26 13 40 12 Q54 13 54 25 Q54 18 40 17 Q26 18 26 25 Z"
          fill={color}
        />
      );
    case 1: // Long straight
      return (
        <g fill={color}>
          <path d="M26 25 Q26 13 40 12 Q54 13 54 25 Q54 18 40 17 Q26 18 26 25 Z" />
          <path d="M26 25 L24 55 Q26 58 28 55 L30 30" opacity="0.9" />
          <path d="M54 25 L56 55 Q54 58 52 55 L50 30" opacity="0.9" />
        </g>
      );
    case 2: // Curly
      return (
        <g fill={color}>
          <path d="M26 25 Q26 10 40 10 Q54 10 54 25 Q54 15 40 14 Q26 15 26 25 Z" />
          <circle cx="28" cy="22" r="4" />
          <circle cx="52" cy="22" r="4" />
          <circle cx="32" cy="14" r="3.5" />
          <circle cx="48" cy="14" r="3.5" />
          <circle cx="40" cy="11" r="4" />
        </g>
      );
    case 3: // Ponytail
      return (
        <g fill={color}>
          <path d="M26 25 Q26 13 40 12 Q54 13 54 25 Q54 18 40 17 Q26 18 26 25 Z" />
          <path d="M52 20 Q60 22 58 38 Q56 42 54 38 Q56 28 50 24 Z" />
        </g>
      );
    case 4: // Bun
      return (
        <g fill={color}>
          <path d="M26 27 Q26 15 40 14 Q54 15 54 27 Q54 20 40 19 Q26 20 26 27 Z" />
          <circle cx="40" cy="11" r="6" />
          <circle cx="40" cy="11" r="3" fill="none" stroke={color} strokeWidth="1.5" opacity="0.5" />
        </g>
      );
    default:
      return null;
  }
}

// ─── Wheelchair ───────────────────────────────────────────────────────────────

function WheelchairLayer() {
  return (
    <g fill="none" stroke="#64748b" strokeWidth="1.5">
      <circle cx="28" cy="66" r="7" />
      <circle cx="52" cy="66" r="7" />
      <path d="M34 60 L46 60 L50 66" strokeLinecap="round" />
      <path d="M34 60 L32 52 L40 50" strokeLinecap="round" />
      <circle cx="28" cy="66" r="2.5" fill="#64748b" />
      <circle cx="52" cy="66" r="2.5" fill="#64748b" />
    </g>
  );
}
