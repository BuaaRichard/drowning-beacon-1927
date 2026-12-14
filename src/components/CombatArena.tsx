import React from 'react';
import { isAwakenedSanity } from '../game/engine';
import type { DiceFace, GameState } from '../game/types';
import { CardView } from './CardView';
import { DiceIcon, EnemyPortrait, OccultGlyph } from './OccultArt';

interface CombatArenaProps {
  state: GameState;
  onPlayCard: (uid: string) => void;
  onUseDie: (dieId: string) => void;
  onRerollDice: () => void;
  onBeaconSweep: () => void;
  onEndTurn: () => void;
  onDismissTutorial: () => void;
}

const DIE_META: Record<DiceFace, { name: string; effect: string; short: string }> = {
  lantern: {
    name: '提灯骨骰',
    short: '+3盾 +1油',
    effect: '点击使用：获得 +3 护盾并回复 +1 提灯油',
  },
  lens: {
    name: '线索骨骰',
    short: '+3洞察',
    effect: '点击使用：对目标造成 +3 洞察',
  },
  harpoon: {
    name: '铁矛骨骰',
    short: '+3驱逐',
    effect: '点击使用：对目标造成 +3 驱逐伤害',
  },
  elder: {
    name: '旧印骨骰',
    short: '全能+1AP',
    effect: '稀有旧印！点击使用：+4 驱逐、+4 洞察、+1 行动点！',
  },
  tentacle: {
    name: '深渊触须',
    short: '倾听低语',
    effect: '可留着不点（无惩罚），或点击【倾听低语】：-1 理智 → +1 行动点、+3 洞察、抽 1 张牌！',
  },
};

export const CombatArena: React.FC<CombatArenaProps> = ({
  state,
  onPlayCard,
  onUseDie,
  onRerollDice,
  onBeaconSweep,
  onEndTurn,
  onDismissTutorial,
}) => {
  const combat = state.combat;
  if (!combat) return null;

  const { enemy } = combat;
  const awakened = isAwakenedSanity(state.sanity);
  const abyssal = state.sanity <= 3;

  const banishPct = Math.min(100, (enemy.banishProgress / enemy.maxBanish) * 100);
  const insightPct = Math.min(100, (enemy.insightProgress / enemy.maxInsight) * 100);

  const intent = enemy.currentIntent;
  const inDarkness = state.lantern <= 0;
  const darkExtra = inDarkness ? 2 : 0;
  const effectiveAttack =
    intent.type === 'attack' || intent.type === 'tidal_surge'
      ? Math.max(0, intent.value + darkExtra - enemy.blinded)
      : intent.secondaryValue && (intent.type === 'gaze' || intent.type === 'snuff' || (intent.type === 'corrupt' && enemy.def.id === 'unspeakable_fog'))
        ? Math.max(0, intent.secondaryValue + darkExtra - enemy.blinded)
        : 0;

  const canReroll =
    !combat.rerolledThisTurn &&
    state.lantern >= 1 &&
    combat.dice.some((d) => !d.used);

  return (
    <div className={`combat-arena ${combat.isBossFight ? 'is-boss' : ''} ${combat.playerAnim === 'hit' ? 'screen-shake' : ''}`}>
      {/* First-combat concise learning banner */}
      {!state.seenTutorial && (
        <div className="combat-tip-banner">
          <span>
            <strong>战术提示：</strong>
            填满<strong>【驱逐】</strong>或<strong>【洞察】</strong>任意一条即可战胜异形！点击<strong>宿命骨骰</strong>可免费触发额外动作；理智降至 <strong>≤ 6</strong> 将唤醒卡牌的<strong>【启示】</strong>强效。
          </span>
          <button type="button" onClick={onDismissTutorial}>
            明白
          </button>
        </div>
      )}

      {/* UPPER BATTLEFIELD: Enemy Portrait + Bars + Intent + Log */}
      <div className="combat-upper">
        {/* Left Boss Fresnel Beacon Lever (or Player Tactical Status) */}
        <div className="combat-side-left">
          <div className="tactical-status-card">
            <div className="ts-head">
              <span>第 {combat.turn} 回合</span>
              {inDarkness && <span className="darkness-alert">⚠ 熄灯暗夜</span>}
            </div>

            <div className="ts-ap-row">
              <div className="ap-orb-group">
                {Array.from({ length: Math.max(combat.maxAp, combat.ap) }).map((_, i) => (
                  <span key={i} className={`ap-crystal ${i < combat.ap ? 'is-lit' : ''}`}>
                    <OccultGlyph kind="ap" size={14} />
                  </span>
                ))}
              </div>
              <span className="ap-text">
                行动点 <strong>{combat.ap}</strong>/{combat.maxAp}
              </span>
            </div>

            <div className="ts-defense-row">
              <div className={`ward-badge ${combat.ward > 0 ? 'has-ward' : ''}`}>
                <OccultGlyph kind="ward" size={16} />
                <span>护盾</span>
                <strong>{combat.ward}</strong>
              </div>
              {combat.sanityShield && (
                <div className="san-shield-badge">✦ 粉笔结界</div>
              )}
            </div>

            {/* Player Floating Feedback */}
            <div className="float-zone player-floats">
              {state.floatingTexts
                .filter((f) => f.target === 'player')
                .map((f) => (
                  <span key={f.id} className={`float-pill tone-${f.tone}`}>
                    {f.text}
                  </span>
                ))}
            </div>
          </div>

          {/* Boss Arena Special Mechanic: Fresnel Lighthouse Capacitor */}
          {combat.isBossFight && (
            <div className={`beacon-capacitor ${combat.beaconCharge >= 3 ? 'is-charged' : ''}`}>
              <div className="bc-title">
                <OccultGlyph kind="lantern" size={16} />
                <span>菲涅尔旋转主灯</span>
              </div>
              <div className="bc-pips">
                {[0, 1, 2].map((i) => (
                  <span key={i} className={`bc-pip ${i < combat.beaconCharge ? 'lit' : ''}`} />
                ))}
              </div>
              <p className="bc-desc">
                打出【照明】牌或提灯骰充能 ({combat.beaconCharge}/3)
              </p>
              <button
                type="button"
                disabled={combat.beaconCharge < 3}
                className="btn-beacon-lever"
                onClick={onBeaconSweep}
              >
                {combat.beaconCharge >= 3 ? '拉动主灯横扫！(-12驱/+9洞)' : '主镜蓄能中…'}
              </button>
            </div>
          )}

          {/* Whalebone Fate Dice Tray */}
          <div className="dice-tray">
            <div className="dice-tray-head">
              <span>宿命骨骰（免费点击）</span>
              <button
                type="button"
                className="btn-reroll"
                disabled={!canReroll}
                onClick={onRerollDice}
                title="每回合一次：消耗 1 点提灯油重掷所有未使用的骨骰"
              >
                重掷 (-1油)
              </button>
            </div>
            <div className="dice-row">
              {combat.dice.map((die) => {
                const meta = DIE_META[die.face];
                return (
                  <button
                    key={die.id}
                    type="button"
                    disabled={die.used}
                    className={`fate-die face-${die.face} ${die.used ? 'is-used' : ''}`}
                    onClick={() => onUseDie(die.id)}
                    title={meta.effect}
                  >
                    <DiceIcon face={die.face} />
                    <span className="die-short">{die.used ? '已用' : meta.short}</span>
                  </button>
                );
              })}
            </div>
            {combat.dice.some((d) => !d.used && d.face === 'tentacle') && (
              <div className="tentacle-hint">
                🐙 触须骰可忽略，或点击【倾听低语】：-1理智 换 +1AP、+3洞察、抽1牌
              </div>
            )}
          </div>
        </div>

        {/* CENTER STAGE: Enemy Portrait + Intent + Dual Banish/Insight Bars */}
        <div className="combat-center-enemy">
          <div className={`enemy-intent-banner intent-${intent.type} ${enemy.chantInterrupted ? 'is-interrupted' : ''}`}>
            <span className="intent-kicker">敌方下回合意图</span>
            <div className="intent-main">
              <strong>{intent.label}</strong>
              {enemy.chantInterrupted ? (
                <span className="intent-val interrupted">✦ 已被旧印打断</span>
              ) : (
                <span className="intent-val">
                  {effectiveAttack > 0 && `⚔ ${effectiveAttack}伤害 `}
                  {(intent.type === 'gaze' || intent.type === 'corrupt' || intent.type === 'chant') &&
                    `👁 侵蚀理智 `}
                  {intent.type === 'chant' && `☽ 星位+${intent.value} `}
                  {intent.type === 'snuff' && `🕯 灯油-${intent.value}`}
                </span>
              )}
            </div>
            <div className="intent-desc">{intent.desc}</div>
          </div>

          <div className={`enemy-portrait-frame anim-${combat.enemyAnim || 'idle'} ${enemy.phase === 2 ? 'is-phase2' : ''}`}>
            <EnemyPortrait art={enemy.def.art} name={enemy.def.name} />
            <div className="enemy-frame-ornament" />

            {/* Enemy Status Badges */}
            <div className="enemy-badges">
              {enemy.def.isBoss && (
                <span className="e-badge boss">
                  {enemy.phase === 2 ? '二阶段 · 潮汐狂啸' : '终焉古神'}
                </span>
              )}
              {enemy.armor > 0 && (
                <span className="e-badge armor" title="每次驱逐伤害减少此数值">
                  护甲 {enemy.armor}
                </span>
              )}
              {enemy.blinded > 0 && (
                <span className="e-badge blind">灼盲 -{enemy.blinded}攻</span>
              )}
              {enemy.exposed > 0 && (
                <span className="e-badge exposed">显形 +2易伤</span>
              )}
            </div>

            {/* Enemy Floating Numbers */}
            <div className="float-zone enemy-floats">
              {state.floatingTexts
                .filter((f) => f.target === 'enemy')
                .map((f) => (
                  <span key={f.id} className={`float-pill tone-${f.tone}`}>
                    {f.text}
                  </span>
                ))}
            </div>
          </div>

          <div className="enemy-title-plate">
            <h2>{enemy.def.name}</h2>
            <span>{enemy.def.enName}</span>
            <p className="enemy-trait" title={enemy.def.traitDesc}>
              特性【{enemy.def.traitName}】：{enemy.def.traitDesc}
            </p>
          </div>

          {/* DUAL VICTORY BARS: BANISH vs INSIGHT */}
          <div className="dual-bars">
            <div className="progress-track banish">
              <div className="pt-head">
                <span className="pt-label">
                  <OccultGlyph kind="banish" size={14} /> 驱逐进度（火光与铁器）
                </span>
                <span className="pt-val">
                  {enemy.banishProgress} / {enemy.maxBanish}
                </span>
              </div>
              <div className="pt-rail">
                <div className="pt-fill banish" style={{ width: `${banishPct}%` }} />
              </div>
            </div>

            <div className="progress-track insight">
              <div className="pt-head">
                <span className="pt-label">
                  <OccultGlyph kind="insight" size={14} /> 洞察进度（破译真名与弱点）
                </span>
                <span className="pt-val">
                  {enemy.insightProgress} / {enemy.maxInsight}
                </span>
              </div>
              <div className="pt-rail">
                <div className="pt-fill insight" style={{ width: `${insightPct}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT SIDE: Archival Combat Log + End Turn Controls */}
        <div className="combat-side-right">
          <div className="archival-log-box combat-log">
            <div className="log-header">调查战况实录</div>
            <div className="log-entries">
              {state.logs.slice(0, 8).map((entry) => (
                <div key={entry.id} className={`log-line tone-${entry.tone}`}>
                  {entry.text}
                </div>
              ))}
            </div>
          </div>

          <div className="turn-controls-panel">
            <div className="pile-counters">
              <span title="抽牌堆剩余张数">抽牌 {combat.drawPile.length}</span>
              <span title="弃牌堆张数">弃牌 {combat.discardPile.length}</span>
              <span title="本场已消耗卡牌">消耗 {combat.exhaustPile.length}</span>
            </div>

            <button
              type="button"
              className="btn-end-turn"
              onClick={onEndTurn}
            >
              <span>结束回合</span>
              <small>迎接敌方行动</small>
            </button>
          </div>
        </div>
      </div>

      {/* BOTTOM HAND TRAY */}
      <section className="hand-tray" aria-label="手牌区">
        <div className="hand-cards">
          {combat.hand.map((card) => {
            const lackAp = combat.ap < card.cost;
            const lackOil = Boolean(card.lanternCost && state.lantern < card.lanternCost);
            const playable = !card.unplayable && !lackAp && !lackOil;
            const disabledReason = lackAp
              ? '行动点不足'
              : lackOil
                ? '提灯油不足'
                : undefined;

            return (
              <CardView
                key={card.uid}
                card={card}
                awakened={awakened}
                abyssal={abyssal}
                playable={playable}
                disabledReason={disabledReason}
                onClick={() => onPlayCard(card.uid)}
              />
            );
          })}
          {combat.hand.length === 0 && (
            <div className="hand-empty">手牌已出尽，请点击右侧【结束回合】。</div>
          )}
        </div>
      </section>
    </div>
  );
};
