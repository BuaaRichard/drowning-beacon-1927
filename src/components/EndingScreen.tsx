import React from 'react';
import { ENDINGS } from '../game/data';
import type { GameState } from '../game/types';
import { OccultGlyph } from './OccultArt';

interface EndingScreenProps {
  state: GameState;
  onRestart: () => void;
}

export const EndingScreen: React.FC<EndingScreenProps> = ({ state, onRestart }) => {
  if (!state.ending) return null;
  const info = ENDINGS[state.ending];
  const bgUrl =
    state.ending === 'beacon_holds'
      ? './assets/title_lighthouse.jpg'
      : './assets/boss_herald.jpg';

  return (
    <div className={`ending-screen tone-${info.tone}`}>
      <div className="ending-bg" style={{ backgroundImage: `url('${bgUrl}')` }} />
      <div className="ending-scrim" />

      <div className="ending-dossier">
        <div className="ending-kicker">MISKATONIC CASE CLOSED · {info.enTitle}</div>
        <h1 className="ending-title">{info.title}</h1>
        <div className="ending-subtitle">{info.subtitle}</div>

        <p className="ending-prose">{info.prose}</p>
        <blockquote className="ending-epilogue">{info.epilogue}</blockquote>

        <div className="ending-stats-grid">
          <div className="es-item">
            <span>调查员</span>
            <strong>{state.investigator.name}</strong>
          </div>
          <div className="es-item">
            <span>铸成旧印</span>
            <strong>{state.seals.length} / 3</strong>
          </div>
          <div className="es-item">
            <span>胜出遭遇</span>
            <strong>{state.endingStats.encountersWon} 场</strong>
          </div>
          <div className="es-item">
            <span>倾听低语</span>
            <strong>{state.endingStats.whispersEmbraced} 次</strong>
          </div>
          <div className="es-item">
            <span>最低理智</span>
            <strong>{state.endingStats.deepestSanity} SAN</strong>
          </div>
          <div className="es-item">
            <span>终局星位</span>
            <strong>
              {state.doom} / {state.maxDoom}
            </strong>
          </div>
        </div>

        <div className="ending-hint">
          共 4 种克苏鲁结局可供发掘：驱逐先驱（孤灯长明）、在理智 ≤ 4 时以洞察破译先驱真名（深渊窥秘者）、理智归零（归海合唱）、体力耗尽（黑礁永夜）。
        </div>

        <button type="button" className="btn-primary-beacon" onClick={onRestart}>
          <OccultGlyph kind="lantern" size={18} />
          <span>重返 1927 · 开启新一轮守夜</span>
        </button>
      </div>
    </div>
  );
};
