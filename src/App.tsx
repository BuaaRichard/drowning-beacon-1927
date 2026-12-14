import { useEffect, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { AtmosphereCanvas } from './components/AtmosphereCanvas';
import { ChartView } from './components/ChartView';
import { CombatArena } from './components/CombatArena';
import { EndingScreen } from './components/EndingScreen';
import { DeckModal, GuideModal } from './components/Modals';
import { RewardOverlay } from './components/RewardOverlay';
import { TitleScreen } from './components/TitleScreen';
import { TopHud } from './components/TopHud';
import { VignetteModal } from './components/VignetteModal';
import { INVESTIGATORS } from './game/data';
import {
  createInitialGameState,
  endPlayerTurn,
  getSanityTier,
  igniteGreatBeacon,
  lighthousePurgeCard,
  lighthouseRest,
  pickRewardCard,
  pickRewardRelic,
  playCard,
  proceedAfterVignette,
  rerollFateDice,
  resolveVignetteChoice,
  returnToChart,
  travelToLocation,
  triggerBeaconSweep,
  useFateDie,
} from './game/engine';
import type { GameState, InvestigatorDef } from './game/types';
import './App.css';

export function App() {
  const [selectedInv, setSelectedInv] = useState<InvestigatorDef>(INVESTIGATORS[0]);
  const [state, setState] = useState<GameState>(() =>
    createInitialGameState(INVESTIGATORS[0], 'title')
  );
  const [muted, setMuted] = useState(false);
  const [showDeck, setShowDeck] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [beaconFlash, setBeaconFlash] = useState(false);

  // Sync procedural audio engine mood with current Sanity & Vigor
  useEffect(() => {
    soundEngine.updateVitals(state.sanity, state.vigor);
  }, [state.sanity, state.vigor]);

  // Auto-clear transient enemy/player animations so repeat hits re-trigger cleanly
  useEffect(() => {
    if (!state.combat?.enemyAnim && !state.combat?.playerAnim) return;
    const t = window.setTimeout(() => {
      setState((prev) =>
        prev.combat
          ? {
              ...prev,
              combat: { ...prev.combat, enemyAnim: null, playerAnim: null },
            }
          : prev
      );
    }, 420);
    return () => window.clearTimeout(t);
  }, [state.combat?.enemyAnim, state.combat?.playerAnim]);

  const handleStartGame = () => {
    soundEngine.init();
    soundEngine.playSealForged();
    setState(createInitialGameState(selectedInv, 'chart'));
  };

  const handleRestart = () => {
    soundEngine.playUiClick();
    setShowDeck(false);
    setState(createInitialGameState(selectedInv, 'title'));
  };

  const handleToggleMute = () => {
    soundEngine.init();
    const isMuted = soundEngine.toggleMute();
    setMuted(isMuted);
  };

  const handleBeaconSweep = () => {
    setBeaconFlash(true);
    window.setTimeout(() => setBeaconFlash(false), 1100);
    setState((prev) => triggerBeaconSweep(prev));
  };

  const sanTier = getSanityTier(state.sanity);

  return (
    <div className={`app-root san-${sanTier} phase-${state.phase}`}>
      <AtmosphereCanvas
        sanity={state.sanity}
        maxSanity={state.maxSanity}
        doom={state.doom}
        maxDoom={state.maxDoom}
        phase={state.phase}
        beaconFlash={beaconFlash}
      />

      {beaconFlash && <div className="beacon-flash-overlay" aria-hidden="true" />}
      <div className={`sanity-vignette san-${sanTier}`} aria-hidden="true" />

      {state.phase === 'title' ? (
        <TitleScreen
          selected={selectedInv}
          onSelect={(inv) => {
            soundEngine.init();
            soundEngine.playUiClick();
            setSelectedInv(inv);
          }}
          onStart={handleStartGame}
          onOpenGuide={() => {
            soundEngine.init();
            soundEngine.playUiClick();
            setShowGuide(true);
          }}
        />
      ) : state.phase === 'ending' ? (
        <EndingScreen state={state} onRestart={handleRestart} />
      ) : (
        <div className="game-shell">
          <TopHud
            state={state}
            muted={muted}
            onToggleMute={handleToggleMute}
            onOpenDeck={() => {
              soundEngine.playUiClick();
              setShowDeck(true);
            }}
            onOpenGuide={() => {
              soundEngine.playUiClick();
              setShowGuide(true);
            }}
            onRestart={handleRestart}
          />

          <main className="game-stage">
            {state.phase === 'chart' && (
              <ChartView
                state={state}
                onTravel={(locId) => setState((prev) => travelToLocation(prev, locId))}
                onRest={() => setState((prev) => lighthouseRest(prev))}
                onPurgeCard={(uid) => setState((prev) => lighthousePurgeCard(prev, uid))}
                onIgniteBeacon={() => setState((prev) => igniteGreatBeacon(prev))}
              />
            )}

            {state.phase === 'vignette' && (
              <VignetteModal
                state={state}
                onChoose={(choice) => setState((prev) => resolveVignetteChoice(prev, choice))}
                onProceed={() => setState((prev) => proceedAfterVignette(prev))}
              />
            )}

            {state.phase === 'combat' && (
              <CombatArena
                state={state}
                onPlayCard={(uid) => setState((prev) => playCard(prev, uid))}
                onUseDie={(dieId) => setState((prev) => useFateDie(prev, dieId))}
                onRerollDice={() => setState((prev) => rerollFateDice(prev))}
                onBeaconSweep={handleBeaconSweep}
                onEndTurn={() => setState((prev) => endPlayerTurn(prev))}
                onDismissTutorial={() =>
                  setState((prev) => ({ ...prev, seenTutorial: true }))
                }
              />
            )}

            {state.phase === 'reward' && (
              <RewardOverlay
                state={state}
                onPickCard={(cardId) => setState((prev) => pickRewardCard(prev, cardId))}
                onPickRelic={(relicId) => setState((prev) => pickRewardRelic(prev, relicId))}
                onReturnChart={() => setState((prev) => returnToChart(prev))}
              />
            )}
          </main>
        </div>
      )}

      {showDeck && <DeckModal state={state} onClose={() => setShowDeck(false)} />}
      {showGuide && <GuideModal onClose={() => setShowGuide(false)} />}
    </div>
  );
}

export default App;
