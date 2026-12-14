import React from 'react';
import { soundEngine } from '../audio/soundEngine';
import type { CardDef } from '../game/types';
import { CardArtwork, OccultGlyph } from './OccultArt';

interface CardViewProps {
  card: CardDef;
  awakened: boolean;
  abyssal?: boolean;
  playable?: boolean;
  disabledReason?: string;
  compact?: boolean;
  onClick?: () => void;
}

const CATEGORY_LABELS: Record<CardDef['category'], string> = {
  light: '照明驱逐',
  insight: '调查洞察',
  occult: '禁忌秘术',
  recovery: '理智补给',
  madness: '疯狂诅咒',
};

export const CardView: React.FC<CardViewProps> = ({
  card,
  awakened,
  abyssal = false,
  playable = true,
  disabledReason,
  compact = false,
  onClick,
}) => {
  const isEmpowered = Boolean(card.hasAwakened && awakened);
  const displayDesc =
    isEmpowered && card.awakenedDesc ? card.awakenedDesc : card.desc;

  return (
    <button
      type="button"
      className={`occult-card cat-${card.category} ${isEmpowered ? 'is-awakened' : ''} ${abyssal && card.category === 'occult' ? 'is-abyssal' : ''} ${playable ? 'is-playable' : 'is-disabled'} ${compact ? 'is-compact' : ''}`}
      onClick={playable ? onClick : undefined}
      onMouseEnter={() => {
        if (playable && onClick) soundEngine.playCardHover();
      }}
      title={disabledReason || card.flavor}
    >
      <div className="card-corner-tl">
        <span className="card-cost-orb">{card.cost}</span>
        {card.lanternCost ? (
          <span className="card-oil-cost" title={`需消耗 ${card.lanternCost} 点提灯油`}>
            <OccultGlyph kind="lantern" size={11} />
            {card.lanternCost}
          </span>
        ) : null}
      </div>

      <div className="card-cat-ribbon">
        <span>{CATEGORY_LABELS[card.category]}</span>
        {card.exhaust && <span className="exhaust-dot">消耗</span>}
      </div>

      <CardArtwork art={card.art} awakened={isEmpowered} />

      <div className="card-body">
        <div className="card-title-row">
          <strong className="card-name">{card.name}</strong>
          <span className="card-en">{card.enName}</span>
        </div>

        {card.hasAwakened && (
          <div className={`awakened-strip ${isEmpowered ? 'active' : ''}`}>
            {isEmpowered ? '✦ 启示已觉醒' : '◇ 理智 ≤ 6 触发启示'}
          </div>
        )}

        <p className="card-desc">{displayDesc}</p>
      </div>

      {!compact && <div className="card-flavor-bar">{card.flavor}</div>}
    </button>
  );
};
