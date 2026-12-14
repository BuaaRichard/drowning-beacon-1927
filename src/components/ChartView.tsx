import React, { useState } from 'react';
import { LOCATIONS } from '../game/data';
import { hasRelic } from '../game/engine';
import type { GameState, LocationId } from '../game/types';
import { OccultGlyph } from './OccultArt';

interface ChartViewProps {
  state: GameState;
  onTravel: (locationId: LocationId) => void;
  onRest: () => void;
  onPurgeCard: (cardUid: string) => void;
  onIgniteBeacon: () => void;
}

export const ChartView: React.FC<ChartViewProps> = ({
  state,
  onTravel,
  onRest,
  onPurgeCard,
  onIgniteBeacon,
}) => {
  const [selectedLocId, setSelectedLocId] = useState<LocationId>(
    state.seals.length >= 3 ? 'lighthouse' : 'wreck'
  );
  const [showPurgePicker, setShowPurgePicker] = useState(false);

  const selectedLoc = LOCATIONS.find((l) => l.id === selectedLocId) ?? LOCATIONS[0];
  const isCleared = state.clearedLocations.includes(selectedLoc.id);
  const hasSeal = state.seals.includes(selectedLoc.id);
  const sealsReady = state.seals.length >= 3;
  const freeTravel = hasRelic(state, 'drowned_compass') && state.lantern <= 3;
  const travelCost = selectedLoc.id === 'lighthouse' || freeTravel ? 0 : selectedLoc.lanternCost;

  const lighthouseLoc = LOCATIONS[0];

  return (
    <div className="chart-workspace">
      <div className="chart-map-column">
        <div className="chart-frame">
          <img
            src="./assets/map_blackreef.jpg"
            alt="黑礁岛海图"
            className="chart-map-img"
            draggable={false}
          />
          <div className="chart-tint-overlay" />

          {/* Dashed navigation arcs from Lighthouse to outer locations */}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="chart-routes-svg">
            {LOCATIONS.filter((l) => l.id !== 'lighthouse').map((loc) => {
              const sealed = state.seals.includes(loc.id);
              const active = selectedLocId === loc.id;
              return (
                <line
                  key={loc.id}
                  x1={lighthouseLoc.x}
                  y1={lighthouseLoc.y}
                  x2={loc.x}
                  y2={loc.y}
                  className={`route-line ${sealed ? 'is-sealed' : ''} ${active ? 'is-active' : ''}`}
                />
              );
            })}
          </svg>

          {/* Interactive Location Nodes aligned directly to painted landmarks */}
          {LOCATIONS.map((loc) => {
            const sealed = state.seals.includes(loc.id);
            const selected = selectedLocId === loc.id;
            const isLighthouse = loc.id === 'lighthouse';
            return (
              <button
                key={loc.id}
                type="button"
                className={`map-node ${selected ? 'is-selected' : ''} ${sealed ? 'is-sealed' : ''} ${isLighthouse ? 'is-lighthouse' : ''} ${isLighthouse && sealsReady ? 'is-beacon-ready' : ''}`}
                style={{ left: `${loc.x}%`, top: `${loc.y}%` }}
                onClick={() => {
                  setSelectedLocId(loc.id);
                  setShowPurgePicker(false);
                }}
              >
                <span className="node-pulse" />
                <span className="node-core">
                  {isLighthouse ? (
                    <OccultGlyph kind="lantern" size={16} />
                  ) : sealed ? (
                    <OccultGlyph kind="seal" size={15} />
                  ) : (
                    <OccultGlyph kind="compass" size={14} />
                  )}
                </span>
                <span className="node-label">
                  <strong>{loc.name}</strong>
                  {isLighthouse ? (
                    <em>{sealsReady ? '★ 可点燃圣火' : '庇护所'}</em>
                  ) : sealed ? (
                    <em className="sealed-tag">已铸印</em>
                  ) : (
                    <em>{loc.sealName}</em>
                  )}
                </span>
              </button>
            );
          })}

          <div className="chart-caption-bar">
            <span>黑礁孤岛航海图 · 1927年冬</span>
            <span>
              {sealsReady
                ? '✦ 三枚旧印已齐备！返回中央【孤岛灯塔】点燃菲涅尔圣火，迎战最终先驱！'
                : `目标：探索孤岛外围地点，集齐 3 枚旧印（当前 ${state.seals.length}/3）`}
            </span>
          </div>
        </div>
      </div>

      {/* Right Dossier & Action Panel */}
      <aside className="chart-dossier">
        <div className="dossier-card">
          <div className="dossier-kicker">{selectedLoc.enName}</div>
          <h2 className="dossier-title">
            {selectedLoc.name}
            {hasSeal && <span className="dossier-seal-badge">✦ 已获{selectedLoc.sealName}</span>}
          </h2>
          <p className="dossier-desc">{selectedLoc.desc}</p>

          <div className="dossier-meta-grid">
            <div className="dossier-meta">
              <span className="meta-k">潜伏威胁</span>
              <span className="meta-v">{selectedLoc.threatLabel}</span>
            </div>
            <div className="dossier-meta">
              <span className="meta-k">预期收获</span>
              <span className="meta-v">{selectedLoc.rewardLabel}</span>
            </div>
          </div>

          {selectedLoc.id === 'lighthouse' ? (
            <div className="lighthouse-actions">
              {sealsReady && (
                <button
                  type="button"
                  className="btn-primary-beacon full-w"
                  onClick={onIgniteBeacon}
                >
                  <OccultGlyph kind="seal" size={18} />
                  <span>点燃三印圣火 · 迎战「沉渊先驱」</span>
                </button>
              )}

              <button type="button" className="btn-dossier-action" onClick={onRest}>
                <div>
                  <strong>修整灯芯与休整</strong>
                  <small>提灯油 +4 · 体力 +3 · 理智 +2</small>
                </div>
                <span className="cost-pill doom">星位 +1</span>
              </button>

              <button
                type="button"
                className="btn-dossier-action"
                onClick={() => setShowPurgePicker((v) => !v)}
              >
                <div>
                  <strong>灯前焚卷（净化牌库）</strong>
                  <small>永久移除 1 张冗余牌或疯狂诅咒</small>
                </div>
                <span className="cost-pill doom">星位 +1</span>
              </button>

              {!sealsReady && (
                <button
                  type="button"
                  className="btn-dossier-action danger-outline"
                  onClick={onIgniteBeacon}
                >
                  <div>
                    <strong>强行启动大灯塔（提前决战）</strong>
                    <small>旧印未齐（{state.seals.length}/3），先驱将以完全体降临！</small>
                  </div>
                  <span className="cost-pill danger">极危</span>
                </button>
              )}

              {showPurgePicker && (
                <div className="purge-drawer">
                  <div className="purge-title">点击要永久焚毁的卡牌：</div>
                  <div className="purge-list">
                    {state.deck.map((c) => (
                      <button
                        key={c.uid}
                        type="button"
                        className={`purge-item cat-${c.category}`}
                        onClick={() => {
                          onPurgeCard(c.uid);
                          setShowPurgePicker(false);
                        }}
                      >
                        <span>{c.name}</span>
                        <em>焚毁</em>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="expedition-actions">
              <button
                type="button"
                className="btn-primary-beacon full-w"
                onClick={() => onTravel(selectedLoc.id)}
              >
                <OccultGlyph kind="lantern" size={18} />
                <span>
                  {isCleared ? `再次深入 ${selectedLoc.name}（狩猎补强）` : `提灯探索 ${selectedLoc.name}`}
                </span>
              </button>
              <div className="travel-cost-note">
                <span>
                  出行消耗：{travelCost === 0 ? '0 提灯油（沉船罗盘免耗）' : `${travelCost} 提灯油`} · 星位倒计时 +1
                </span>
                {state.lantern === 0 && (
                  <span className="warn-dark">⚠ 提灯已熄！黑暗中敌方伤害 +2 且每回合掉理智！建议先在灯塔补油。</span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Archival Event Log */}
        <div className="archival-log-box">
          <div className="log-header">守夜档案纪要</div>
          <div className="log-entries">
            {state.logs.slice(0, 7).map((entry) => (
              <div key={entry.id} className={`log-line tone-${entry.tone}`}>
                {entry.text}
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
};
