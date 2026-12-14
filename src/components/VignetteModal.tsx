import React from 'react';
import type { GameState, VignetteChoice } from '../game/types';
import { OccultGlyph } from './OccultArt';

interface VignetteModalProps {
  state: GameState;
  onChoose: (choice: VignetteChoice) => void;
  onProceed: () => void;
}

export const VignetteModal: React.FC<VignetteModalProps> = ({
  state,
  onChoose,
  onProceed,
}) => {
  const vignette = state.activeVignette;
  if (!vignette) return null;

  return (
    <div className="vignette-stage">
      <div className="vignette-dossier">
        <div className="vignette-seal-header">
          <span>FIELD ENCOUNTER · 怪谈抉择</span>
          <span className="en-sub">{vignette.enTitle}</span>
        </div>

        <h2 className="vignette-title">{vignette.title}</h2>
        <p className="vignette-prose">{vignette.prose}</p>

        {!state.vignetteResult ? (
          <div className="vignette-choices">
            {vignette.choices.map((choice) => {
              const cannotAffordLantern =
                choice.lanternCost !== undefined && state.lantern < choice.lanternCost;
              return (
                <button
                  key={choice.id}
                  type="button"
                  disabled={cannotAffordLantern}
                  className="vignette-choice-btn"
                  onClick={() => onChoose(choice)}
                >
                  <div className="vc-top">
                    <span className="vc-label">{choice.label}</span>
                    <span className="vc-tag">{choice.sublabel}</span>
                  </div>
                  <div className="vc-effect">
                    {cannotAffordLantern ? '（提灯油不足）' : choice.effectsDesc}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="vignette-outcome">
            <p className="outcome-prose">{state.vignetteResult.text}</p>
            <button
              type="button"
              className="btn-primary-beacon"
              onClick={onProceed}
            >
              <OccultGlyph kind="banish" size={18} />
              <span>直面浓雾中的阴影 · 进入对决</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
