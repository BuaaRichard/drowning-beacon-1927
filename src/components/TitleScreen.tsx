import React from 'react';
import { INVESTIGATORS, RELICS } from '../game/data';
import type { InvestigatorDef } from '../game/types';
import { OccultGlyph } from './OccultArt';

interface TitleScreenProps {
  selected: InvestigatorDef;
  onSelect: (inv: InvestigatorDef) => void;
  onStart: () => void;
  onOpenGuide: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  selected,
  onSelect,
  onStart,
  onOpenGuide,
}) => {
  return (
    <div className="title-screen">
      <div
        className="title-backdrop"
        style={{ backgroundImage: "url('./assets/title_lighthouse.jpg')" }}
      />
      <div className="title-vignette" />

      <div className="title-content">
        <div className="title-archive-tag">MISKATONIC MARITIME ARCHIVE · CASE 1927-XI</div>

        <h1 className="title-main">
          <span className="title-cn">沉渊灯塔：1927</span>
          <span className="title-en">THE DROWNING BEACON</span>
        </h1>

        <p className="title-epigraph">
          “前任守灯人消失后的第七天，潮汐开始逆向漫过黑礁。
          <br />
          在星辰彻底归位之前，你必须于孤岛四隅铸成三枚旧印——并决定是以灯火驱逐深渊，还是以疯狂洞悉其真名。”
        </p>

        <div className="investigator-picker">
          <div className="picker-heading">选择本次守夜调查员档案</div>
          <div className="picker-grid">
            {INVESTIGATORS.map((inv) => {
              const active = inv.id === selected.id;
              const relic = RELICS[inv.startingRelicId];
              return (
                <button
                  key={inv.id}
                  type="button"
                  className={`inv-card ${active ? 'is-selected' : ''}`}
                  onClick={() => onSelect(inv)}
                >
                  <div className="inv-card-head">
                    <div>
                      <div className="inv-name">{inv.name}</div>
                      <div className="inv-role">
                        {inv.title} · <span>{inv.enTitle}</span>
                      </div>
                    </div>
                    <div className="inv-stats-mini">
                      <span className="stat-v">
                        <OccultGlyph kind="vigor" size={12} /> {inv.maxVigor}
                      </span>
                      <span className="stat-s">
                        <OccultGlyph kind="sanity" size={13} /> {inv.startSanity}/{inv.maxSanity}
                      </span>
                    </div>
                  </div>
                  <div className="inv-trait">{inv.traitDesc}</div>
                  <div className="inv-relic-line">
                    初始遗物：<strong>{relic.name}</strong>
                  </div>
                  <div className="inv-quote">{inv.quote}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="title-cta-row">
          <button type="button" className="btn-primary-beacon" onClick={onStart}>
            <OccultGlyph kind="lantern" size={19} />
            <span>点燃提灯 · 开始守夜</span>
          </button>
          <button type="button" className="btn-secondary-occult" onClick={onOpenGuide}>
            <OccultGlyph kind="compass" size={16} />
            <span>玩法与机制速览</span>
          </button>
        </div>

        <div className="title-pillars">
          <span>✦ 战术卡牌 + 宿命骨骰</span>
          <span>✦ 理智即视野：SAN ≤ 6 唤醒禁忌真义</span>
          <span>✦ 驱逐 / 洞察双轨破局 · 四大克苏鲁结局</span>
        </div>
      </div>
    </div>
  );
};
