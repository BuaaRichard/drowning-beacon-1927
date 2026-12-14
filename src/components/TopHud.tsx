import React from 'react';
import { getSanityTier } from '../game/engine';
import type { GameState } from '../game/types';
import { OccultGlyph } from './OccultArt';

interface TopHudProps {
  state: GameState;
  muted: boolean;
  onToggleMute: () => void;
  onOpenDeck: () => void;
  onOpenGuide: () => void;
  onRestart: () => void;
}

export const TopHud: React.FC<TopHudProps> = ({
  state,
  muted,
  onToggleMute,
  onOpenDeck,
  onOpenGuide,
  onRestart,
}) => {
  const sanTier = getSanityTier(state.sanity);
  const tierLabel =
    sanTier === 'lucid'
      ? '清明'
      : sanTier === 'awakened'
        ? '✦ 启示阈值'
        : '◉ 渊薮低语';

  return (
    <header className={`top-hud tier-${sanTier}`}>
      <div className="hud-left">
        <div className="hud-identity">
          <span className="hud-inv-name">{state.investigator.name}</span>
          <span className={`hud-san-badge badge-${sanTier}`} title="理智 ≤ 6 激活卡牌【启示】强效；理智归零将坠入疯狂结局">
            {tierLabel}
          </span>
        </div>

        <div className="hud-vitals">
          <div className={`vital-pill vital-vigor ${state.vigor <= 3 ? 'is-critical' : ''}`} title="体力 (Vigor)：归零则陨落">
            <OccultGlyph kind="vigor" size={15} />
            <span className="vital-label">体力</span>
            <span className="vital-val">
              {state.vigor}/{state.maxVigor}
            </span>
          </div>

          <div className={`vital-pill vital-sanity tier-${sanTier}`} title="理智 (Sanity)：≤6 激活启示卡牌；≤3 渊薮增强秘术；0 坠入疯狂">
            <OccultGlyph kind="sanity" size={16} />
            <span className="vital-label">理智</span>
            <span className="vital-val">
              {state.sanity}/{state.maxSanity}
            </span>
          </div>

          <div className={`vital-pill vital-lantern ${state.lantern === 0 ? 'is-critical' : ''}`} title="提灯油 (Lantern)：出海探索与重掷骨骰消耗；归零时黑暗强化敌人并每回合扣理智">
            <OccultGlyph kind="lantern" size={16} />
            <span className="vital-label">提灯</span>
            <span className="vital-val">
              {state.lantern}/{state.maxLantern}
            </span>
          </div>
        </div>
      </div>

      <div className="hud-center">
        <div className="seal-tracker" title="集齐 3 枚旧印后可在孤岛灯塔点燃圣火，大幅削弱最终古神先驱">
          <span className="tracker-label">旧印</span>
          <div className="seal-slots">
            {[0, 1, 2].map((i) => {
              const lit = i < state.seals.length;
              return (
                <span key={i} className={`seal-pip ${lit ? 'is-lit' : ''}`}>
                  <OccultGlyph kind="seal" size={14} />
                </span>
              );
            })}
          </div>
          <span className="tracker-num">{Math.min(state.seals.length, 3)}/3</span>
        </div>

        <div className={`doom-tracker ${state.doom >= 7 ? 'is-urgent' : ''}`} title="星位倒计时：达到 10/10 时星辰归位，沉渊先驱将强制降临！">
          <OccultGlyph kind="doom" size={15} />
          <span className="tracker-label">星位</span>
          <div className="doom-bar-mini">
            <div
              className="doom-bar-fill"
              style={{ width: `${(state.doom / state.maxDoom) * 100}%` }}
            />
          </div>
          <span className="tracker-num">
            {state.doom}/{state.maxDoom}
          </span>
        </div>
      </div>

      <div className="hud-right">
        <div className="relic-strip">
          {state.relics.map((relic) => (
            <div key={relic.id} className="relic-chip" title={`${relic.name}：${relic.desc}`}>
              <span className="relic-dot" />
              <span className="relic-chip-name">{relic.name}</span>
              <div className="relic-tooltip">
                <strong>{relic.name}</strong>
                <span className="rt-en">{relic.enName}</span>
                <p>{relic.desc}</p>
                <em>{relic.flavor}</em>
              </div>
            </div>
          ))}
        </div>

        <div className="hud-actions">
          <button type="button" className="hud-btn" onClick={onOpenDeck} title="查看完整调查牌库">
            <OccultGlyph kind="deck" size={15} />
            <span>牌库 {state.deck.length}</span>
          </button>
          <button type="button" className="hud-btn" onClick={onOpenGuide} title="查看规则手册与机制说明">
            <span>手册</span>
          </button>
          <button
            type="button"
            className="hud-btn icon-only"
            onClick={onToggleMute}
            title={muted ? '开启环境音与音效' : '静音'}
          >
            <OccultGlyph kind={muted ? 'mute' : 'sound'} size={15} />
          </button>
          <button type="button" className="hud-btn subtle" onClick={onRestart} title="重新开始守夜">
            <span>重开</span>
          </button>
        </div>
      </div>
    </header>
  );
};
