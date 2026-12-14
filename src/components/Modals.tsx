import React from 'react';
import { isAwakenedSanity } from '../game/engine';
import type { GameState } from '../game/types';
import { CardView } from './CardView';

export const DeckModal: React.FC<{ state: GameState; onClose: () => void }> = ({
  state,
  onClose,
}) => {
  const awakened = isAwakenedSanity(state.sanity);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-shell wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <h3>调查档案牌库（共 {state.deck.length} 张）</h3>
            <p>
              当前理智 {state.sanity}/{state.maxSanity} —{' '}
              {awakened ? '✦ 启示阈值已开启，禁忌卡牌正展现隐藏真义' : '清明状态（理智 ≤ 6 时将解锁卡牌启示强效）'}
            </p>
          </div>
          <button type="button" className="modal-close" onClick={onClose}>
            关闭
          </button>
        </div>

        <div className="deck-modal-grid">
          {state.deck.map((card) => (
            <CardView key={card.uid} card={card} awakened={awakened} compact />
          ))}
        </div>
      </div>
    </div>
  );
};

export const GuideModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-shell" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <h3>密斯卡托尼克守夜指南 · 核心机制</h3>
            <p>THE DROWNING BEACON — FIELD MANUAL</p>
          </div>
          <button type="button" className="modal-close" onClick={onClose}>
            明白，继续守夜
          </button>
        </div>

        <div className="guide-grid">
          <div className="guide-block">
            <h4>1. 双轨胜负：驱逐 vs 洞察</h4>
            <p>
              面对克苏鲁异形，硬拼并非唯一出路。每位敌人都拥有<strong>【驱逐进度】</strong>与<strong>【洞察进度】</strong>两条进度条——<strong>填满任意一条即可胜出！</strong>高护甲异形适合走洞察路线破译其真名。
            </p>
          </div>
          <div className="guide-block">
            <h4>2. 理智即视野：启示阈值 (SAN ≤ 6)</h4>
            <p>
              理智越低并非纯负面！当理智降至 <strong>4–6（启示）</strong>时，带有启示标记的卡牌与《死灵之书残页》会展现荧光真义、威力暴涨；降至 <strong>1–3（渊薮）</strong>时秘术更进一步增强，但理智归零将立刻坠入疯狂结局。
            </p>
          </div>
          <div className="guide-block">
            <h4>3. 宿命骨骰 & 倾听低语</h4>
            <p>
              每回合自动掷出 2 枚鲸骨骰，<strong>点击即可免费生效</strong>。掷出<strong>【深渊触须】</strong>时，你可无视它，或冒险<strong>【倾听低语】</strong>：献祭 1 理智换取 +1 行动点、+3 洞察并抽 1 张牌！
            </p>
          </div>
          <div className="guide-block">
            <h4>4. 铸印、星位倒计时与大灯塔决战</h4>
            <p>
              探索黑礁岛外围 4 处险境并收集 <strong>3 枚旧印</strong>，随后在中央<strong>【孤岛灯塔】</strong>点燃圣火，削弱并迎战最终古神<strong>「沉渊先驱」</strong>！若星位倒计时达到 10/10，先驱将在星辰归位下强制降临。
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
