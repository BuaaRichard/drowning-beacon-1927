import React from 'react';
import { isAwakenedSanity } from '../game/engine';
import type { GameState } from '../game/types';
import { CardView } from './CardView';
import { OccultGlyph } from './OccultArt';

interface RewardOverlayProps {
  state: GameState;
  onPickCard: (cardId: string) => void;
  onPickRelic: (relicId: string) => void;
  onReturnChart: () => void;
}

export const RewardOverlay: React.FC<RewardOverlayProps> = ({
  state,
  onPickCard,
  onPickRelic,
  onReturnChart,
}) => {
  const reward = state.reward;
  if (!reward) return null;

  const awakened = isAwakenedSanity(state.sanity);

  return (
    <div className="reward-stage">
      <div className="reward-panel">
        <div className="reward-header">
          <div className="reward-kicker">
            {reward.resolvedBy === 'insight' ? '✦ 禁忌破译成功' : '✦ 异形已被驱逐'}
          </div>
          <h2>{reward.summaryText}</h2>
          <div className="reward-badges">
            {reward.sealGained && (
              <span className="r-badge seal">
                <OccultGlyph kind="seal" size={15} /> 铸成【{reward.sealGained}】 ({state.seals.length}/3)
              </span>
            )}
            {reward.lanternGained > 0 && (
              <span className="r-badge oil">
                <OccultGlyph kind="lantern" size={15} /> 搜获提灯油 +{reward.lanternGained}
              </span>
            )}
          </div>
        </div>

        {/* Optional Relic Draft */}
        {reward.relicChoices && reward.relicChoices.length > 0 && (
          <div className="reward-section">
            <div className="rs-title">
              {reward.relicPicked ? '✦ 已收容古老遗物' : '选择 1 件克苏鲁遗物加入行囊：'}
            </div>
            <div className="relic-draft-grid">
              {reward.relicChoices.map((relic) => (
                <button
                  key={relic.id}
                  type="button"
                  disabled={reward.relicPicked}
                  className={`relic-draft-card ${reward.relicPicked ? 'is-locked' : ''}`}
                  onClick={() => onPickRelic(relic.id)}
                >
                  <div className="rdc-head">
                    <strong>{relic.name}</strong>
                    <span>{relic.enName}</span>
                  </div>
                  <p>{relic.desc}</p>
                  <em>{relic.flavor}</em>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Card Draft (Pick 1 of 3) */}
        <div className="reward-section">
          <div className="rs-title">
            {reward.cardPicked
              ? '✦ 已将新线索编入牌库'
              : '从残骸与笔记中选择 1 张卡牌加入调查牌库（也可跳过）：'}
          </div>
          <div className="card-draft-row">
            {reward.cardChoices.map((card) => (
              <CardView
                key={card.id}
                card={card}
                awakened={awakened}
                playable={!reward.cardPicked}
                onClick={() => onPickCard(card.id)}
              />
            ))}
          </div>
        </div>

        <div className="reward-footer">
          <button type="button" className="btn-primary-beacon" onClick={onReturnChart}>
            <OccultGlyph kind="compass" size={18} />
            <span>
              {state.doom >= state.maxDoom
                ? '星辰已归位 · 迎战沉渊先驱！'
                : state.seals.length >= 3
                  ? '旧印已齐 · 返回灯塔点燃圣火'
                  : '返回黑礁海图继续调查'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
