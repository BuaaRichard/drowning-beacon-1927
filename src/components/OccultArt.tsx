import React, { useState } from 'react';
import type { CardArtKey, DiceFace, EnemyArtKey } from '../game/types';

export const CARD_ART_IMAGES: Partial<Record<CardArtKey, string>> = {
  lantern: './assets/card_lantern.jpg',
  necronomicon: './assets/card_necronomicon.jpg',
  harpoon: './assets/card_harpoon.jpg',
  revolver: './assets/card_revolver.jpg',
  tonic: './assets/card_tonic.jpg',
};

export const ENEMY_ART_IMAGES: Record<EnemyArtKey, string> = {
  deep_one: './assets/enemy_deep_one.jpg',
  cultist: './assets/enemy_cultist.jpg',
  choir: './assets/enemy_choir.jpg',
  colour: './assets/enemy_colour.jpg',
  boss_herald: './assets/boss_herald.jpg',
};

export const CardArtwork: React.FC<{ art: CardArtKey; awakened?: boolean }> = ({
  art,
  awakened = false,
}) => {
  const imgSrc = CARD_ART_IMAGES[art];
  if (imgSrc) {
    return (
      <div className={`card-art-wrap ${awakened ? 'is-awakened' : ''}`}>
        <img src={imgSrc} alt={art} className="card-art-img" draggable={false} />
        <div className="card-art-vignette" />
      </div>
    );
  }

  // Bespoke 1920s copperplate-style occult engraving SVGs for Elder Sign, Astrolabe, and Madness
  if (art === 'elder_sign') {
    return (
      <div className={`card-art-wrap svg-art-elder ${awakened ? 'is-awakened' : ''}`}>
        <svg viewBox="0 0 200 140" className="card-art-svg">
          <defs>
            <radialGradient id="elderGlow" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#f6d37b" stopOpacity="0.6" />
              <stop offset="52%" stopColor="#1d7a6f" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#070d14" stopOpacity="0.98" />
            </radialGradient>
          </defs>
          <rect width="200" height="140" fill="url(#elderGlow)" />
          <g stroke="#d4af64" fill="none" opacity="0.45">
            <circle cx="100" cy="70" r="56" strokeWidth="1" strokeDasharray="3 4" />
            <circle cx="100" cy="70" r="46" strokeWidth="1.2" />
            <circle cx="100" cy="70" r="32" strokeWidth="0.7" />
          </g>
          {/* Classic Lovecraftian Elder Sign branching pentacle */}
          <g stroke="#f5d98c" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <path d="M100 22 L113 58 L150 58 L120 79 L131 115 L100 93 L69 115 L80 79 L50 58 L87 58 Z" opacity="0.88" />
            {/* Central burning branch / eye */}
            <path d="M100 44 L100 96" stroke="#5eead4" strokeWidth="2.2" />
            <path d="M100 60 L86 48 M100 60 L114 48 M100 72 L83 66 M100 72 L117 66 M100 84 L89 92 M100 84 L111 92" stroke="#5eead4" strokeWidth="1.7" />
          </g>
          {/* Corner creeping shadows pushed back */}
          <path d="M0 0 Q35 28 18 60 Q6 85 0 110 Z" fill="#03060b" opacity="0.85" />
          <path d="M200 0 Q165 28 182 60 Q194 85 200 110 Z" fill="#03060b" opacity="0.85" />
        </svg>
        <div className="card-art-vignette" />
      </div>
    );
  }

  if (art === 'astrolabe') {
    return (
      <div className={`card-art-wrap svg-art-astrolabe ${awakened ? 'is-awakened' : ''}`}>
        <svg viewBox="0 0 200 140" className="card-art-svg">
          <defs>
            <radialGradient id="astroBg" cx="50%" cy="48%" r="60%">
              <stop offset="0%" stopColor="#144d56" stopOpacity="0.9" />
              <stop offset="55%" stopColor="#0a1c2e" stopOpacity="0.96" />
              <stop offset="100%" stopColor="#040911" stopOpacity="1" />
            </radialGradient>
          </defs>
          <rect width="200" height="140" fill="url(#astroBg)" />
          {/* Starfield */}
          {[
            [26, 22], [44, 98], [164, 28], [176, 86], [134, 18], [62, 24],
            [28, 64], [154, 118], [88, 122], [116, 118], [182, 48], [18, 116],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r={idx % 3 === 0 ? 1.8 : 1.1} fill={idx % 2 ? '#f3d285' : '#5eead4'} opacity="0.8" />
          ))}
          {/* Brass Astrolabe rings */}
          <g stroke="#d4a853" fill="none">
            <circle cx="100" cy="70" r="52" strokeWidth="3.2" opacity="0.9" />
            <circle cx="100" cy="70" r="45" strokeWidth="1" strokeDasharray="2 3" opacity="0.7" />
            <ellipse cx="100" cy="70" rx="50" ry="20" strokeWidth="1.4" transform="rotate(-24 100 70)" opacity="0.85" />
            <ellipse cx="100" cy="70" rx="50" ry="20" strokeWidth="1.4" transform="rotate(32 100 70)" stroke="#5eead4" opacity="0.65" />
            <circle cx="100" cy="70" r="18" strokeWidth="1.8" />
            <line x1="42" y1="70" x2="158" y2="70" strokeWidth="1.1" opacity="0.7" />
            <line x1="100" y1="14" x2="100" y2="126" strokeWidth="1.1" opacity="0.7" />
            {/* Pointer needle */}
            <path d="M68 102 L132 38" stroke="#f7df9d" strokeWidth="2.2" />
            <circle cx="100" cy="70" r="4.5" fill="#f7df9d" />
            {/* Top ring handle */}
            <circle cx="100" cy="12" r="6" strokeWidth="2" />
          </g>
        </svg>
        <div className="card-art-vignette" />
      </div>
    );
  }

  // Madness / Curse bespoke haunting ink engraving
  return (
    <div className="card-art-wrap svg-art-madness">
      <svg viewBox="0 0 200 140" className="card-art-svg">
        <defs>
          <radialGradient id="madBg" cx="50%" cy="50%" r="60%">
            <stop offset="0%" stopColor="#351122" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#120918" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#050408" stopOpacity="1" />
          </radialGradient>
        </defs>
        <rect width="200" height="140" fill="url(#madBg)" />
        {/* Writhing ink tentacles */}
        <g stroke="#08040c" strokeWidth="7" fill="none" strokeLinecap="round">
          <path d="M-8 140 Q32 82 68 92 T124 44" />
          <path d="M208 134 Q158 92 134 74 T82 26" />
          <path d="M12 -10 Q56 44 42 78 T78 136" />
        </g>
        <g stroke="#b93a59" strokeWidth="1.6" fill="none" opacity="0.65">
          <path d="M-8 140 Q32 82 68 92 T124 44" />
          <path d="M208 134 Q158 92 134 74 T82 26" />
          <path d="M100 10 L118 50 L160 66 L112 88 L128 132 L84 96 L40 112 L72 68 L36 32 L86 48 Z" strokeDasharray="3 3" opacity="0.45" />
        </g>
        {/* Watching Eyes */}
        {[
          { x: 100, y: 68, s: 1.25, col: '#5eead4' },
          { x: 52, y: 46, s: 0.72, col: '#e85d75' },
          { x: 148, y: 52, s: 0.78, col: '#5eead4' },
          { x: 70, y: 104, s: 0.62, col: '#e85d75' },
          { x: 138, y: 98, s: 0.68, col: '#5eead4' },
        ].map((e, i) => (
          <g key={i} transform={`translate(${e.x}, ${e.y}) scale(${e.s})`}>
            <path d="M-22 0 Q0 -15 22 0 Q0 15 -22 0 Z" fill="#0d0812" stroke={e.col} strokeWidth="1.5" />
            <circle cx="0" cy="0" r="6.5" fill={e.col} opacity="0.85" />
            <ellipse cx="0" cy="0" rx="2.1" ry="6" fill="#06030a" />
          </g>
        ))}
      </svg>
      <div className="card-art-vignette" />
    </div>
  );
};

export const EnemyPortrait: React.FC<{ art: EnemyArtKey; name: string }> = ({ art, name }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const src = ENEMY_ART_IMAGES[art];

  if (!imgFailed && src) {
    return (
      <img
        src={src}
        alt={name}
        className="enemy-portrait-img"
        draggable={false}
        onError={() => setImgFailed(true)}
      />
    );
  }

  // Bespoke atmospheric fallback engraving for Esoteric Priest of Dagon (if JPG isn't present)
  return (
    <svg viewBox="0 0 320 320" className="enemy-portrait-img enemy-svg-fallback">
      <defs>
        <radialGradient id="cultistBg" cx="50%" cy="44%" r="60%">
          <stop offset="0%" stopColor="#14585c" stopOpacity="0.95" />
          <stop offset="48%" stopColor="#0a1f2b" stopOpacity="0.98" />
          <stop offset="100%" stopColor="#04080f" stopOpacity="1" />
        </radialGradient>
        <radialGradient id="idolGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#6fffe9" stopOpacity="0.95" />
          <stop offset="55%" stopColor="#14b8a6" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#14b8a6" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="320" height="320" fill="url(#cultistBg)" />
      {/* Gothic stone arch behind */}
      <path d="M40 320 L40 120 Q40 24 160 16 Q280 24 280 120 L280 320" fill="none" stroke="#2c444d" strokeWidth="6" opacity="0.6" />
      <path d="M62 320 L62 128 Q62 46 160 38 Q258 46 258 128 L258 320" fill="none" stroke="#d4a853" strokeWidth="1.2" opacity="0.35" />
      {/* Flickering chapel candles */}
      {[[66, 232], [86, 250], [254, 232], [234, 250]].map(([cx, cy], i) => (
        <g key={i}>
          <rect x={cx - 4} y={cy} width="8" height="44" fill="#c7b28e" opacity="0.7" />
          <ellipse cx={cx} cy={cy - 8} rx="5" ry="9" fill="#f7c86a" opacity="0.88" />
          <circle cx={cx} cy={cy - 8} r="18" fill="#f5b950" opacity="0.16" />
        </g>
      ))}
      {/* Cowled silhouette of the Esoteric Priest */}
      <path d="M78 320 L102 178 Q106 112 160 76 Q214 112 218 178 L242 320 Z" fill="#071119" stroke="#2a585e" strokeWidth="2.5" />
      {/* Deep hood shadow + pale glowing eyes */}
      <path d="M122 142 Q160 88 198 142 Q188 188 160 194 Q132 188 122 142 Z" fill="#020508" stroke="#3c6d6c" strokeWidth="1.5" />
      <ellipse cx="145" cy="144" rx="4.5" ry="2.6" fill="#7fffe8" />
      <ellipse cx="175" cy="144" rx="4.5" ry="2.6" fill="#7fffe8" />
      {/* Raised bronze Dagon idol glowing between hands */}
      <circle cx="160" cy="222" r="56" fill="url(#idolGlow)" />
      <path d="M160 182 L176 218 L168 256 L152 256 L144 218 Z" fill="#1e5652" stroke="#9dfce9" strokeWidth="1.6" />
      <path d="M138 228 Q160 202 182 228 M142 242 Q160 226 178 242" fill="none" stroke="#d4af64" strokeWidth="2" />
      <circle cx="160" cy="210" r="5" fill="#9dfce9" />
    </svg>
  );
};

export const DiceIcon: React.FC<{ face: DiceFace; className?: string }> = ({ face, className = '' }) => {
  switch (face) {
    case 'lantern':
      return (
        <svg viewBox="0 0 32 32" className={`die-svg ${className}`}>
          <path d="M12 6 H20 M10 10 H22 L20 24 H12 Z M11 26 H21" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M16 12 C18.5 15 18.5 19 16 21 C13.5 19 13.5 15 16 12 Z" fill="currentColor" />
        </svg>
      );
    case 'lens':
      return (
        <svg viewBox="0 0 32 32" className={`die-svg ${className}`}>
          <circle cx="14" cy="14" r="7.5" fill="none" stroke="currentColor" strokeWidth="2.2" />
          <circle cx="14" cy="14" r="3" fill="currentColor" opacity="0.5" />
          <line x1="19.5" y1="19.5" x2="26.5" y2="26.5" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'harpoon':
      return (
        <svg viewBox="0 0 32 32" className={`die-svg ${className}`}>
          <line x1="7" y1="25" x2="24" y2="8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M25 7 L15 9 L20 12 L23 17 Z" fill="currentColor" />
          <path d="M11 21 L7 18 M11 21 L14 25" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'elder':
      return (
        <svg viewBox="0 0 32 32" className={`die-svg ${className}`}>
          <path d="M16 4 L19.2 12.6 L28 12.6 L21 17.8 L23.6 26.5 L16 21.2 L8.4 26.5 L11 17.8 L4 12.6 L12.8 12.6 Z" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
          <line x1="16" y1="10" x2="16" y2="22" stroke="currentColor" strokeWidth="1.8" />
          <path d="M16 14 L13 12 M16 14 L19 12" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      );
    case 'tentacle':
      return (
        <svg viewBox="0 0 32 32" className={`die-svg ${className}`}>
          <path d="M8 26 C8 16 14 18 16 12 C18 6 24 6 24 11 C24 15 19 15 19 11" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="11" cy="21" r="1.4" fill="currentColor" />
          <circle cx="14" cy="17" r="1.4" fill="currentColor" />
          <circle cx="19" cy="14" r="1.3" fill="currentColor" />
        </svg>
      );
  }
};

export const OccultGlyph: React.FC<{
  kind: 'vigor' | 'sanity' | 'lantern' | 'doom' | 'seal' | 'ward' | 'ap' | 'banish' | 'insight' | 'sound' | 'mute' | 'deck' | 'skull' | 'compass';
  size?: number;
}> = ({ kind, size = 18 }) => {
  const s = { width: size, height: size, display: 'inline-block', verticalAlign: 'middle', flexShrink: 0 };
  switch (kind) {
    case 'vigor':
      return (
        <svg viewBox="0 0 24 24" style={s} fill="currentColor">
          <path d="M12 21s-7.5-4.7-9.5-9.2C1 8.5 3.1 4.5 6.8 4.5c2.1 0 3.9 1.2 5.2 3 1.3-1.8 3.1-3 5.2-3 3.7 0 5.8 4 4.3 7.3C19.5 16.3 12 21 12 21z" />
        </svg>
      );
    case 'sanity':
      return (
        <svg viewBox="0 0 24 24" style={s} fill="none" stroke="currentColor" strokeWidth="1.9">
          <path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z" />
          <circle cx="12" cy="12" r="3.2" fill="currentColor" />
        </svg>
      );
    case 'lantern':
      return (
        <svg viewBox="0 0 24 24" style={s} fill="none" stroke="currentColor" strokeWidth="1.9">
          <path d="M9 4h6M8 7h8l-1.5 11h-5L8 7zM7 20h10" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12 9.5c1.6 2 1.6 4.2 0 5.6-1.6-1.4-1.6-3.6 0-5.6z" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'doom':
      return (
        <svg viewBox="0 0 24 24" style={s} fill="none" stroke="currentColor" strokeWidth="1.9">
          <path d="M18.5 14.5A7.5 7.5 0 0 1 9.5 5.5a7.5 7.5 0 1 0 9 9z" fill="currentColor" opacity="0.3" />
          <path d="M18.5 14.5A7.5 7.5 0 0 1 9.5 5.5a7.5 7.5 0 1 0 9 9z" />
          <circle cx="16" cy="7" r="1.4" fill="currentColor" />
        </svg>
      );
    case 'seal':
      return (
        <svg viewBox="0 0 24 24" style={s} fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 2.5L14.6 9.3L21.5 9.3L15.9 13.6L18 20.5L12 16.2L6 20.5L8.1 13.6L2.5 9.3L9.4 9.3Z" />
        </svg>
      );
    case 'ward':
      return (
        <svg viewBox="0 0 24 24" style={s} fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 3l7.5 3v5.5c0 4.6-3.1 8.4-7.5 9.8-4.4-1.4-7.5-5.2-7.5-9.8V6L12 3z" fill="currentColor" opacity="0.22" />
          <path d="M12 3l7.5 3v5.5c0 4.6-3.1 8.4-7.5 9.8-4.4-1.4-7.5-5.2-7.5-9.8V6L12 3z" />
        </svg>
      );
    case 'ap':
      return (
        <svg viewBox="0 0 24 24" style={s} fill="currentColor">
          <path d="M12 2l2.6 6.4L21 11l-6.4 2.6L12 20l-2.6-6.4L3 11l6.4-2.6L12 2z" />
        </svg>
      );
    case 'banish':
      return (
        <svg viewBox="0 0 24 24" style={s} fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M5 19L19 5M19 5h-7M19 5v7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'insight':
      return (
        <svg viewBox="0 0 24 24" style={s} fill="none" stroke="currentColor" strokeWidth="1.9">
          <circle cx="10.5" cy="10.5" r="6" />
          <path d="M15 15l5.5 5.5" strokeLinecap="round" />
          <circle cx="10.5" cy="10.5" r="2" fill="currentColor" />
        </svg>
      );
    case 'sound':
      return (
        <svg viewBox="0 0 24 24" style={s} fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" opacity="0.25" />
          <path d="M4 9h4l5-4v14l-5-4H4zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" strokeLinecap="round" />
        </svg>
      );
    case 'mute':
      return (
        <svg viewBox="0 0 24 24" style={s} fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M4 9h4l5-4v14l-5-4H4zM16 9l5 6M21 9l-5 6" strokeLinecap="round" />
        </svg>
      );
    case 'deck':
      return (
        <svg viewBox="0 0 24 24" style={s} fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="5" y="4" width="11" height="15" rx="1.5" />
          <path d="M9 21h9.5a1.5 1.5 0 0 0 1.5-1.5V7" />
        </svg>
      );
    case 'skull':
      return (
        <svg viewBox="0 0 24 24" style={s} fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 3c-4.4 0-7.5 3.1-7.5 7 0 2.5 1.3 4.6 3 5.8V19h9v-3.2c1.7-1.2 3-3.3 3-5.8 0-3.9-3.1-7-7.5-7z" />
          <circle cx="9.2" cy="10.8" r="1.4" fill="currentColor" />
          <circle cx="14.8" cy="10.8" r="1.4" fill="currentColor" />
          <path d="M10 19v-2.5M14 19v-2.5" />
        </svg>
      );
    case 'compass':
      return (
        <svg viewBox="0 0 24 24" style={s} fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="9" />
          <path d="M15.5 8.5l-2.2 5.2-5.2 2.2 2.2-5.2 5.2-2.2z" fill="currentColor" opacity="0.45" />
        </svg>
      );
  }
};
