import { soundEngine } from '../audio/soundEngine';
import {
  CARDS,
  ENEMIES,
  INVESTIGATORS,
  LOCATIONS,
  RELICS,
  REWARD_CARD_POOL,
  VIGNETTES,
  WHISPER_LINES,
} from './data';
import type {
  ActiveEnemy,
  CardDef,
  CardInstance,
  CombatLogEntry,
  CombatState,
  DiceFace,
  FateDie,
  FloatingText,
  GameState,
  InvestigatorDef,
  LocationId,
  RelicDef,
  SanityTier,
  VignetteChoice,
} from './types';

let uidSeq = 1;
export function nextUid(prefix = 'id'): string {
  uidSeq += 1;
  return `${prefix}_${uidSeq}_${Math.random().toString(36).slice(2, 6)}`;
}

export function getSanityTier(sanity: number): SanityTier {
  if (sanity >= 7) return 'lucid';
  if (sanity >= 4) return 'awakened';
  return 'abyssal';
}

export function isAwakenedSanity(sanity: number): boolean {
  return sanity <= 6;
}

export function makeCardInstance(cardId: string): CardInstance {
  const def = CARDS[cardId];
  return { ...def, uid: nextUid('card') };
}

export function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function hasRelic(state: GameState, relicId: string): boolean {
  return state.relics.some((r) => r.id === relicId);
}

function addLog(
  logs: CombatLogEntry[],
  text: string,
  tone: CombatLogEntry['tone'] = 'normal'
): CombatLogEntry[] {
  return [{ id: nextUid('log'), text, tone }, ...logs].slice(0, 18);
}

function addFloat(
  floats: FloatingText[],
  target: 'enemy' | 'player',
  text: string,
  tone: FloatingText['tone']
): FloatingText[] {
  return [...floats.slice(-6), { id: nextUid('flt'), target, text, tone }];
}

function rollSingleDie(forcedFace?: DiceFace): FateDie {
  const pool: DiceFace[] = [
    'lantern',
    'lantern',
    'lens',
    'lens',
    'harpoon',
    'harpoon',
    'tentacle',
    'tentacle',
    'elder',
  ];
  const face = forcedFace ?? pool[Math.floor(Math.random() * pool.length)];
  return { id: nextUid('die'), face, used: false, rolling: true };
}

export function buildStarterDeck(investigator: InvestigatorDef): CardInstance[] {
  const baseIds = [
    'fresnel_flare',
    'fresnel_flare',
    'brass_lantern',
    'brass_lantern',
    'keepers_ledger',
    'keepers_ledger',
    'silver_harpoon',
    'field_sketch',
    'pocket_watch',
    'necronomicon_leaf',
    ...investigator.bonusCardIds,
  ];
  return baseIds.map((id) => makeCardInstance(id));
}

export function createInitialGameState(
  investigator: InvestigatorDef = INVESTIGATORS[0],
  phase: GameState['phase'] = 'title'
): GameState {
  const startRelic = RELICS[investigator.startingRelicId];
  return {
    phase,
    investigator,
    vigor: investigator.maxVigor,
    maxVigor: investigator.maxVigor,
    sanity: investigator.startSanity,
    maxSanity: investigator.maxSanity,
    lantern: investigator.startLantern,
    maxLantern: 10,
    doom: 0,
    maxDoom: 10,
    seals: [],
    clearedLocations: [],
    currentLocation: 'lighthouse',
    deck: buildStarterDeck(investigator),
    relics: startRelic ? [startRelic] : [],
    activeVignette: null,
    vignetteResult: null,
    combat: null,
    reward: null,
    ending: null,
    endingStats: {
      turnsTotal: 0,
      encountersWon: 0,
      whispersEmbraced: 0,
      deepestSanity: investigator.startSanity,
    },
    logs: [
      {
        id: nextUid('log'),
        text: '1927年11月14日，你抵达黑礁岛。雾墙后隐约传来低沉的号角声。',
        tone: 'gold',
      },
    ],
    floatingTexts: [],
    seenTutorial: false,
  };
}

function drawCards(
  drawPile: CardInstance[],
  discardPile: CardInstance[],
  hand: CardInstance[],
  count: number
): { drawPile: CardInstance[]; discardPile: CardInstance[]; hand: CardInstance[] } {
  let d = [...drawPile];
  let disc = [...discardPile];
  const h = [...hand];

  for (let i = 0; i < count; i++) {
    if (h.length >= 9) break; // hand cap
    if (d.length === 0) {
      if (disc.length === 0) break;
      d = shuffle(disc);
      disc = [];
    }
    const next = d.shift();
    if (next) h.push(next);
  }
  return { drawPile: d, discardPile: disc, hand: h };
}

function pickRandomRelics(owned: RelicDef[], count: number): RelicDef[] {
  const ownedIds = new Set(owned.map((r) => r.id));
  const pool = Object.values(RELICS).filter((r) => !ownedIds.has(r.id));
  return shuffle(pool).slice(0, count);
}

function pickRewardCards(count = 3): CardDef[] {
  const picked = shuffle(REWARD_CARD_POOL).slice(0, count);
  return picked.map((id) => CARDS[id]);
}

function applySanityLoss(
  state: GameState,
  amount: number,
  source: 'enemy' | 'self',
  reason?: string
): GameState {
  if (amount <= 0) return state;
  let next = { ...state };
  let combat = next.combat ? { ...next.combat } : null;

  if (source === 'enemy' && combat && combat.sanityShield) {
    combat.sanityShield = false;
    next.combat = combat;
    next.logs = addLog(next.logs, '海盐粉笔结界挡住了这次精神侵蚀！', 'gold');
    next.floatingTexts = addFloat(next.floatingTexts, 'player', '结界护心', 'ward');
    soundEngine.playWardBlock();
    return next;
  }

  let newSanity = next.sanity - amount;
  // Chronometer relic saves you once per encounter
  if (newSanity <= 0 && combat && !combat.chronometerUsed && hasRelic(next, 'chronometer')) {
    combat.chronometerUsed = true;
    combat.ward += 8;
    newSanity = 1;
    next.combat = combat;
    next.logs = addLog(
      next.logs,
      '【密大精密怀表】滴答作响！你在理智崩溃的刹那强行拽回心神（停在 1 SAN，护盾 +8）！',
      'gold'
    );
    next.floatingTexts = addFloat(next.floatingTexts, 'player', '怀表锚定!', 'ward');
    soundEngine.playSealForged();
  } else {
    newSanity = Math.max(0, newSanity);
    soundEngine.playSanityDrain();
    next.floatingTexts = addFloat(next.floatingTexts, 'player', `-${amount} 理智`, 'sanity');
    if (reason) {
      next.logs = addLog(next.logs, reason, 'eldritch');
    }
  }

  next.sanity = newSanity;
  next.endingStats = {
    ...next.endingStats,
    deepestSanity: Math.min(next.endingStats.deepestSanity, newSanity),
  };

  // Silver Monocle triggers on Sanity loss during combat
  if (combat && newSanity < state.sanity && hasRelic(next, 'silver_monocle')) {
    const enemy = { ...combat.enemy };
    enemy.insightProgress = Math.min(enemy.maxInsight, enemy.insightProgress + 2);
    combat = { ...combat, enemy };
    next.combat = combat;
    next.logs = addLog(next.logs, '【银框单片镜】折映异常：以疯换智，洞察 +2！', 'eldritch');
    next.floatingTexts = addFloat(next.floatingTexts, 'enemy', '+2 洞察', 'insight');
  }

  // Random eerie whisper injected into log when crossing into low sanity
  if (newSanity <= 5 && newSanity > 0 && Math.random() < 0.42) {
    const w = WHISPER_LINES[Math.floor(Math.random() * WHISPER_LINES.length)];
    next.logs = addLog(next.logs, w, 'whisper');
  }

  // Trigger Madness Ending if sanity reaches 0
  if (newSanity <= 0) {
    next.phase = 'ending';
    next.ending = 'sunken_choir';
    next.combat = null;
    soundEngine.playFoghorn(0.24);
  }

  return next;
}

function checkEnemyVictoryOrPhase(state: GameState): GameState {
  if (!state.combat) return state;
  const combat = { ...state.combat };
  const enemy = { ...combat.enemy };

  // Check Phase 2 transition for Boss
  if (
    enemy.def.isBoss &&
    enemy.phase === 1 &&
    (enemy.banishProgress >= Math.ceil(enemy.maxBanish * 0.5) ||
      enemy.insightProgress >= Math.ceil(enemy.maxInsight * 0.5))
  ) {
    enemy.phase = 2;
    enemy.intentIndex = 0;
    if (enemy.def.phase2Intents && enemy.def.phase2Intents.length > 0) {
      enemy.currentIntent = enemy.def.phase2Intents[0];
    }
    combat.enemy = enemy;
    combat.enemyAnim = 'phase';
    soundEngine.playFoghorn(0.24);
    const logs = addLog(
      state.logs,
      enemy.def.phase2Quote ?? '沉渊先驱发出震天嘶鸣，风暴彻底狂暴！',
      'danger'
    );
    return { ...state, combat, logs };
  }

  const wonByBanish = enemy.banishProgress >= enemy.maxBanish;
  const wonByInsight = enemy.insightProgress >= enemy.maxInsight;
  if (!wonByBanish && !wonByInsight) return state;

  const resolvedBy: 'banish' | 'insight' = wonByInsight ? 'insight' : 'banish';

  // Boss Victory -> Endings!
  if (enemy.def.isBoss) {
    soundEngine.playBeaconSweep();
    const isSecretEnding = resolvedBy === 'insight' && state.sanity <= 4;
    return {
      ...state,
      phase: 'ending',
      ending: isSecretEnding ? 'eyes_of_the_deep' : 'beacon_holds',
      combat: null,
      endingStats: {
        ...state.endingStats,
        encountersWon: state.endingStats.encountersWon + 1,
        resolvedBossBy: resolvedBy,
      },
      logs: addLog(
        state.logs,
        resolvedBy === 'insight'
          ? '你拼出了先驱的太古真名！星门在轰鸣中骤然闭合！'
          : '菲涅尔圣火将沉渊先驱逐回千寻海底！',
        'gold'
      ),
    };
  }

  // Standard Encounter Victory -> Reward Screen!
  soundEngine.playSealForged();
  const loc = LOCATIONS.find((l) => l.id === enemy.def.locationId)!;
  const alreadyHasSeal = state.seals.includes(loc.id);
  const newSeals = !alreadyHasSeal && loc.sealName ? [...state.seals, loc.id] : state.seals;
  const newCleared = state.clearedLocations.includes(loc.id)
    ? state.clearedLocations
    : [...state.clearedLocations, loc.id];

  let lanternGain = enemy.def.rewardLantern;
  if (enemy.def.id === 'drowned_choir' && resolvedBy === 'insight') {
    lanternGain += 2;
  }

  const nextLantern = Math.min(state.maxLantern, state.lantern + lanternGain);
  const grantsRelic =
    loc.id === 'seacave' || (!alreadyHasSeal && newSeals.length === 2);
  const relicChoices = grantsRelic ? pickRandomRelics(state.relics, 2) : undefined;

  const summaryText =
    resolvedBy === 'insight'
      ? `你洞悉了【${enemy.def.name}】背后的禁忌几何，将其逐出此地。`
      : `你以灯火与铁器强行驱逐了【${enemy.def.name}】的现世投影。`;

  return {
    ...state,
    phase: 'reward',
    lantern: nextLantern,
    seals: newSeals,
    clearedLocations: newCleared,
    combat: null,
    endingStats: {
      ...state.endingStats,
      encountersWon: state.endingStats.encountersWon + 1,
    },
    reward: {
      sourceLocation: loc.id,
      resolvedBy,
      sealGained: !alreadyHasSeal ? loc.sealName : undefined,
      lanternGained: lanternGain,
      cardChoices: pickRewardCards(3),
      relicChoices: relicChoices && relicChoices.length > 0 ? relicChoices : undefined,
      cardPicked: false,
      relicPicked: !relicChoices || relicChoices.length === 0,
      summaryText,
    },
    logs: addLog(
      state.logs,
      `${summaryText}${!alreadyHasSeal && loc.sealName ? ` 铸成【${loc.sealName}】！` : ''}`,
      'gold'
    ),
  };
}

export function startCombat(
  state: GameState,
  enemyId: string,
  bonus = { ward: 0, enemyBanish: 0, enemyInsight: 0, extraDraw: 0 }
): GameState {
  const def = ENEMIES[enemyId];
  const isBoss = Boolean(def.isBoss);
  const hasFullSeals = state.seals.length >= 3;

  // Boss scaling based on whether player forged 3 Seals or got forced at Doom 10
  const maxBanish = isBoss ? (hasFullSeals ? def.maxBanish : 60) : def.maxBanish;
  const maxInsight = isBoss ? (hasFullSeals ? def.maxInsight : 50) : def.maxInsight;
  const armor = isBoss ? (hasFullSeals ? 0 : 2) : def.armor ?? 0;

  const enemy: ActiveEnemy = {
    def,
    banishProgress: bonus.enemyBanish,
    maxBanish,
    insightProgress: bonus.enemyInsight,
    maxInsight,
    armor,
    blinded: 0,
    exposed: 0,
    intentIndex: 0,
    currentIntent: def.intents[0],
    phase: 1,
    chantInterrupted: false,
  };

  let lantern = state.lantern;
  let ward = bonus.ward;
  let maxAp = 3;
  let ap = 3;

  if (hasRelic(state, 'brass_lamp')) {
    ward += 3;
    lantern = Math.min(state.maxLantern, lantern + 1);
  }
  if (isBoss && hasFullSeals) {
    lantern = Math.min(state.maxLantern, lantern + 3);
    ward += 4;
  }
  if (hasRelic(state, 'deep_one_scale') && isAwakenedSanity(state.sanity)) {
    ap += 1;
    ward += 2;
  }

  const shuffledDeck = shuffle(state.deck.map((c) => ({ ...c })));
  const startDrawCount =
    5 + bonus.extraDraw + (hasRelic(state, 'drowned_compass') ? 1 : 0);
  const drawn = drawCards(shuffledDeck, [], [], startDrawCount);

  const dice: FateDie[] = [rollSingleDie(), rollSingleDie()];
  if (hasRelic(state, 'elder_tablet')) {
    dice.push(rollSingleDie('elder'));
  }

  soundEngine.playDiceRoll();
  if (isBoss) soundEngine.playFoghorn(0.22);

  const combat: CombatState = {
    enemy,
    turn: 1,
    ap,
    maxAp,
    ward,
    sanityShield: false,
    drawPile: drawn.drawPile,
    hand: drawn.hand,
    discardPile: drawn.discardPile,
    exhaustPile: [],
    dice,
    rerolledThisTurn: false,
    nextDrawBonus: 0,
    beaconCharge: isBoss && hasFullSeals ? 1 : 0,
    chronometerUsed: false,
    isBossFight: isBoss,
  };

  let logs = addLog(state.logs, def.introQuote, isBoss ? 'danger' : 'eldritch');
  if (isBoss && hasFullSeals) {
    logs = addLog(
      logs,
      '三枚旧印齐鸣！大灯塔燃起【圣火灼伤】削弱先驱，提灯油 +3，主灯预充能 1/3！',
      'gold'
    );
  } else if (isBoss) {
    logs = addLog(
      logs,
      '星辰提前归位！旧印尚未集齐，沉渊先驱以完全形态降临！',
      'danger'
    );
  }

  return {
    ...state,
    phase: 'combat',
    lantern,
    activeVignette: null,
    vignetteResult: null,
    combat,
    logs,
    floatingTexts: [],
  };
}

export function travelToLocation(state: GameState, locationId: LocationId): GameState {
  if (state.phase !== 'chart') return state;
  soundEngine.playUiClick();

  if (locationId === 'lighthouse') {
    return {
      ...state,
      currentLocation: 'lighthouse',
    };
  }

  const loc = LOCATIONS.find((l) => l.id === locationId)!;
  const freeTravel = hasRelic(state, 'drowned_compass') && state.lantern <= 3;
  const cost = freeTravel ? 0 : loc.lanternCost;
  const nextLantern = Math.max(0, state.lantern - cost);
  const nextDoom = Math.min(state.maxDoom, state.doom + 1);

  const vignette = VIGNETTES[locationId];
  const alreadyCleared = state.clearedLocations.includes(locationId);

  // If already cleared, jump straight into a skirmish for extra loot/deckbuilding
  if (alreadyCleared && loc.enemyId) {
    const afterTravel: GameState = {
      ...state,
      currentLocation: locationId,
      lantern: nextLantern,
      doom: nextDoom,
      logs: addLog(state.logs, `你重返【${loc.name}】，浓雾中仍有残存的异形游荡。`, 'normal'),
    };
    return startCombat(afterTravel, loc.enemyId);
  }

  return {
    ...state,
    phase: 'vignette',
    currentLocation: locationId,
    lantern: nextLantern,
    doom: nextDoom,
    activeVignette: vignette,
    vignetteResult: null,
    logs: addLog(
      state.logs,
      `你提灯踏入【${loc.name}】。（星位倒计时 ${nextDoom}/${state.maxDoom}）`,
      'normal'
    ),
  };
}

export function lighthouseRest(state: GameState): GameState {
  soundEngine.playCardPlay('recovery');
  const nextDoom = Math.min(state.maxDoom, state.doom + 1);
  const nextState: GameState = {
    ...state,
    lantern: Math.min(state.maxLantern, state.lantern + 4),
    vigor: Math.min(state.maxVigor, state.vigor + 3),
    sanity: Math.min(state.maxSanity, state.sanity + 2),
    doom: nextDoom,
    logs: addLog(
      state.logs,
      '你在灯塔内修整灯芯并喝下热茶：提灯油 +4、体力 +3、理智 +2。（星位倒计时 +1）',
      'gold'
    ),
  };

  if (nextDoom >= state.maxDoom) {
    return startCombat(nextState, 'boss_herald');
  }
  return nextState;
}

export function lighthousePurgeCard(state: GameState, cardUid: string): GameState {
  const card = state.deck.find((c) => c.uid === cardUid);
  if (!card) return state;
  soundEngine.playCardPlay('light');
  const nextDoom = Math.min(state.maxDoom, state.doom + 1);
  const nextState: GameState = {
    ...state,
    deck: state.deck.filter((c) => c.uid !== cardUid),
    doom: nextDoom,
    logs: addLog(
      state.logs,
      `你在灯火前焚毁了【${card.name}】，将它从记忆与牌库中彻底剔除。（星位倒计时 +1）`,
      'gold'
    ),
  };

  if (nextDoom >= state.maxDoom) {
    return startCombat(nextState, 'boss_herald');
  }
  return nextState;
}

export function igniteGreatBeacon(state: GameState): GameState {
  soundEngine.playBeaconSweep();
  return startCombat(state, 'boss_herald');
}

export function resolveVignetteChoice(state: GameState, choice: VignetteChoice): GameState {
  if (!state.activeVignette) return state;
  soundEngine.playUiClick();

  let next = { ...state };
  if (choice.lanternCost) {
    next.lantern = Math.max(0, next.lantern - choice.lanternCost);
  }
  if (choice.grantLantern) {
    next.lantern = Math.min(next.maxLantern, next.lantern + choice.grantLantern);
  }
  if (choice.grantVigor) {
    next.vigor = Math.min(next.maxVigor, next.vigor + choice.grantVigor);
  }
  if (choice.vigorCost) {
    next.vigor = Math.max(1, next.vigor - choice.vigorCost);
  }
  if (choice.grantSanity) {
    next.sanity = Math.min(next.maxSanity, next.sanity + choice.grantSanity);
  }
  if (choice.addCardId) {
    next.deck = [...next.deck, makeCardInstance(choice.addCardId)];
  }
  if (choice.grantRelic) {
    const picks = pickRandomRelics(next.relics, 1);
    if (picks.length > 0) {
      next.relics = [...next.relics, picks[0]];
      next.logs = addLog(next.logs, `获得遗物【${picks[0].name}】！`, 'gold');
    }
  }
  if (choice.sanCost) {
    next = applySanityLoss(next, choice.sanCost, 'self', `你在探索中直面诡异，失去 ${choice.sanCost} 理智。`);
    if (next.phase === 'ending') return next;
  }

  const loc = LOCATIONS.find((l) => l.id === state.activeVignette!.locationId)!;
  next.vignetteResult = {
    text: choice.outcomeText,
    pendingEncounterId: loc.enemyId ?? null,
    startBonus: {
      ward: choice.grantWard ?? 0,
      enemyBanish: choice.enemyPreBanish ?? 0,
      enemyInsight: choice.enemyPreInsight ?? 0,
      extraDraw: choice.extraStartDraw ?? 0,
    },
  };
  return next;
}

export function proceedAfterVignette(state: GameState): GameState {
  if (!state.vignetteResult || !state.vignetteResult.pendingEncounterId) {
    return { ...state, phase: 'chart', activeVignette: null, vignetteResult: null };
  }
  return startCombat(
    state,
    state.vignetteResult.pendingEncounterId,
    state.vignetteResult.startBonus
  );
}

export function playCard(state: GameState, cardUid: string): GameState {
  if (state.phase !== 'combat' || !state.combat) return state;
  const combat = { ...state.combat };
  const cardIdx = combat.hand.findIndex((c) => c.uid === cardUid);
  if (cardIdx === -1) return state;
  const card = combat.hand[cardIdx];

  if (card.unplayable) return state;
  if (combat.ap < card.cost) return state;
  if (card.lanternCost && state.lantern < card.lanternCost) return state;

  let next: GameState = { ...state, floatingTexts: [] };
  const enemy = { ...combat.enemy };
  const awakened = isAwakenedSanity(next.sanity);
  const abyssal = next.sanity <= 3;

  // Spend costs & remove from hand
  combat.ap -= card.cost;
  if (card.lanternCost) {
    next.lantern = Math.max(0, next.lantern - card.lanternCost);
  }
  combat.hand = combat.hand.filter((c) => c.uid !== cardUid);
  if (card.exhaust) {
    combat.exhaustPile = [...combat.exhaustPile, card];
  } else {
    combat.discardPile = [...combat.discardPile, card];
  }

  // Boss Lighthouse Fresnel Capacitor charges on Light cards!
  if (combat.isBossFight && card.category === 'light' && combat.beaconCharge < 3) {
    combat.beaconCharge = Math.min(3, combat.beaconCharge + 1);
  }

  soundEngine.playCardPlay(card.category);

  const dealBanish = (base: number) => {
    const scrimBonus = hasRelic(next, 'scrimshaw_ward') ? 2 : 0;
    const exposedBonus = enemy.exposed > 0 ? 2 : 0;
    const dmg = Math.max(1, base + scrimBonus + exposedBonus - enemy.armor);
    enemy.banishProgress = Math.min(enemy.maxBanish, enemy.banishProgress + dmg);
    combat.enemyAnim = 'hit';
    next.floatingTexts = addFloat(next.floatingTexts, 'enemy', `-${dmg} 驱逐`, 'banish');
    next.logs = addLog(
      next.logs,
      `打出【${card.name}】造成 ${dmg} 点驱逐${enemy.armor > 0 ? `（护甲抵消 ${enemy.armor}）` : ''}。`,
      'normal'
    );
  };

  const gainInsight = (base: number) => {
    const abyssBonus = abyssal && card.category === 'occult' ? 1 : 0;
    const exposedBonus = enemy.exposed > 0 ? 2 : 0;
    const total = base + abyssBonus + exposedBonus;
    enemy.insightProgress = Math.min(enemy.maxInsight, enemy.insightProgress + total);
    combat.enemyAnim = 'insight';
    next.floatingTexts = addFloat(next.floatingTexts, 'enemy', `+${total} 洞察`, 'insight');
    next.logs = addLog(next.logs, `打出【${card.name}】获得 +${total} 点洞察。`, 'eldritch');
  };

  const gainWard = (amt: number) => {
    combat.ward += amt;
    combat.playerAnim = 'ward';
    next.floatingTexts = addFloat(next.floatingTexts, 'player', `+${amt} 护盾`, 'ward');
  };

  const drawNow = (n: number) => {
    const res = drawCards(combat.drawPile, combat.discardPile, combat.hand, n);
    combat.drawPile = res.drawPile;
    combat.discardPile = res.discardPile;
    combat.hand = res.hand;
  };

  let selfSanityLoss = 0;

  switch (card.id) {
    case 'fresnel_flare':
      if (awakened) {
        dealBanish(6);
        enemy.blinded += 2;
        next.logs = addLog(next.logs, '【启示】强光刺瞎异形，敌方本回合攻击 -2！', 'gold');
      } else {
        dealBanish(5);
      }
      break;

    case 'brass_lantern':
      if (awakened) {
        gainWard(7);
        next.lantern = Math.min(next.maxLantern, next.lantern + 1);
        next.floatingTexts = addFloat(next.floatingTexts, 'player', '+1 灯油', 'lantern');
      } else {
        gainWard(5);
      }
      break;

    case 'silver_harpoon': {
      const attacking =
        enemy.currentIntent.type === 'attack' || enemy.currentIntent.type === 'tidal_surge';
      dealBanish(attacking ? 9 : 6);
      break;
    }

    case 'webley_revolver':
      dealBanish(4);
      dealBanish(4);
      combat.nextDrawBonus += 1;
      break;

    case 'salt_circle':
      gainWard(7);
      combat.sanityShield = true;
      next.logs = addLog(next.logs, '粉笔结界成型：免疫本回合下一次理智侵蚀。', 'gold');
      break;

    case 'phosphor_flare':
      enemy.armor = 0;
      dealBanish(12);
      drawNow(1);
      next.logs = addLog(next.logs, '磷火镁光撕裂了敌方的全部护甲！', 'gold');
      break;

    case 'lighthouse_prism':
      if (awakened) {
        gainWard(10);
        dealBanish(9);
        gainInsight(6);
        enemy.blinded += 2;
      } else {
        gainWard(8);
        dealBanish(7);
        gainInsight(4);
      }
      break;

    case 'keepers_ledger':
      if (awakened) {
        gainInsight(7);
        selfSanityLoss = 1;
      } else {
        gainInsight(4);
      }
      break;

    case 'field_sketch':
      gainInsight(3);
      gainWard(3);
      drawNow(1);
      break;

    case 'rlyeh_astrolabe':
      gainInsight(awakened ? 8 : 5);
      combat.dice = [...combat.dice, rollSingleDie()];
      soundEngine.playDiceRoll();
      if (awakened) selfSanityLoss = 1;
      break;

    case 'miskatonic_cipher':
      drawNow(2);
      gainInsight(3);
      break;

    case 'brass_dividers':
      gainInsight(4);
      if (enemy.insightProgress >= Math.floor(enemy.maxInsight * 0.4)) {
        combat.ap += 1;
        next.logs = addLog(next.logs, '【海图三角尺】夹角闭合，返还 +1 行动点！', 'gold');
      }
      break;

    case 'abyssal_sounding':
      dealBanish(3);
      gainInsight(3);
      enemy.exposed += 1;
      next.logs = addLog(next.logs, '铅锤触底：目标本回合【显形】（受驱逐/洞察 +2）！', 'eldritch');
      break;

    case 'necronomicon_leaf':
      if (awakened) {
        dealBanish(8);
        gainInsight(7);
        selfSanityLoss = 2;
      } else {
        gainInsight(2);
        drawNow(1);
      }
      break;

    case 'elder_sign_ward':
      gainWard(6);
      gainInsight(3);
      if (enemy.currentIntent.type === 'chant') {
        enemy.chantInterrupted = true;
        next.logs = addLog(next.logs, '【旧印护符】大放金光，彻底打断了敌方的唤潮咏唱！', 'gold');
      }
      break;

    case 'sunken_bell': {
      const mult = abyssal ? 2 : 1;
      dealBanish(5 * mult);
      gainInsight(5 * mult);
      selfSanityLoss = 1;
      break;
    }

    case 'echo_of_carcosa':
      combat.ap += 2;
      drawNow(2);
      selfSanityLoss = 2;
      next.logs = addLog(next.logs, '你借来了卡科萨的虚妄时间：+2 行动点，抽 2 张牌！', 'eldritch');
      break;

    case 'blackreef_ichor':
      next.vigor = Math.max(1, next.vigor - 2);
      next.floatingTexts = addFloat(next.floatingTexts, 'player', '-2 体力', 'damage');
      dealBanish(10);
      next.lantern = Math.min(next.maxLantern, next.lantern + 2);
      break;

    case 'gaze_abyss':
      gainInsight(10);
      if (enemy.insightProgress >= enemy.maxInsight) {
        next.sanity = Math.min(next.maxSanity, next.sanity + 3);
        next.logs = addLog(next.logs, '你彻悟了它的形态，理智反而重归澄明（+3 SAN）！', 'gold');
      } else {
        selfSanityLoss = 2;
      }
      break;

    case 'laudanum_tincture': {
      next.sanity = Math.min(next.maxSanity, next.sanity + 3);
      next.floatingTexts = addFloat(next.floatingTexts, 'player', '+3 理智', 'ward');
      const madIdx = combat.hand.findIndex((c) => c.category === 'madness');
      if (madIdx !== -1) {
        const purged = combat.hand[madIdx];
        combat.hand = combat.hand.filter((_, i) => i !== madIdx);
        combat.exhaustPile = [...combat.exhaustPile, purged];
        next.logs = addLog(next.logs, `镇静酊压下了心悸，顺带净化了手牌中的【${purged.name}】！`, 'gold');
      }
      break;
    }

    case 'pocket_watch':
      next.sanity = Math.min(next.maxSanity, next.sanity + 1);
      gainWard(4);
      break;

    case 'spiced_rum':
      next.vigor = Math.min(next.maxVigor, next.vigor + 3);
      next.lantern = Math.min(next.maxLantern, next.lantern + 2);
      gainWard(3);
      next.floatingTexts = addFloat(next.floatingTexts, 'player', '+3 体力', 'ward');
      break;

    case 'curse_whisper':
      gainInsight(4);
      selfSanityLoss = 1;
      next.logs = addLog(next.logs, '你直面耳畔的低语，强行从中榨取出 +4 洞察。', 'eldritch');
      break;

    case 'curse_undertow':
      next.logs = addLog(next.logs, '你狠狠咬破舌尖，摆脱了溺水幻觉。', 'normal');
      break;
  }

  combat.enemy = enemy;
  next.combat = combat;

  // Check if enemy defeated BEFORE self sanity loss ends the run if lethal insight/banish occurred
  const postVictory = checkEnemyVictoryOrPhase(next);
  if (postVictory.phase !== 'combat') {
    return postVictory;
  }
  next = postVictory;

  if (selfSanityLoss > 0) {
    next = applySanityLoss(next, selfSanityLoss, 'self');
  }

  return next;
}

export function useFateDie(state: GameState, dieId: string): GameState {
  if (state.phase !== 'combat' || !state.combat) return state;
  const combat = { ...state.combat };
  const die = combat.dice.find((d) => d.id === dieId);
  if (!die || die.used) return state;

  let next: GameState = { ...state, floatingTexts: [] };
  const enemy = { ...combat.enemy };
  combat.dice = combat.dice.map((d) => (d.id === dieId ? { ...d, used: true } : d));

  const scrimBonus = hasRelic(next, 'scrimshaw_ward') ? 2 : 0;
  const exposedBonus = enemy.exposed > 0 ? 2 : 0;

  soundEngine.playDiceUse(die.face === 'tentacle');

  switch (die.face) {
    case 'lantern':
      combat.ward += 3;
      next.lantern = Math.min(next.maxLantern, next.lantern + 1);
      if (combat.isBossFight && combat.beaconCharge < 3) {
        combat.beaconCharge += 1;
      }
      combat.playerAnim = 'ward';
      next.floatingTexts = addFloat(next.floatingTexts, 'player', '+3 护盾 +1 灯油', 'lantern');
      next.logs = addLog(next.logs, '【提灯骨骰】点亮微光：护盾 +3，提灯油 +1。', 'gold');
      break;

    case 'lens': {
      const val = 3 + exposedBonus;
      enemy.insightProgress = Math.min(enemy.maxInsight, enemy.insightProgress + val);
      combat.enemyAnim = 'insight';
      next.floatingTexts = addFloat(next.floatingTexts, 'enemy', `+${val} 洞察`, 'insight');
      next.logs = addLog(next.logs, `【线索骨骰】捕风捉影：洞察 +${val}。`, 'eldritch');
      break;
    }

    case 'harpoon': {
      const dmg = Math.max(1, 3 + scrimBonus + exposedBonus - enemy.armor);
      enemy.banishProgress = Math.min(enemy.maxBanish, enemy.banishProgress + dmg);
      combat.enemyAnim = 'hit';
      next.floatingTexts = addFloat(next.floatingTexts, 'enemy', `-${dmg} 驱逐`, 'banish');
      next.logs = addLog(next.logs, `【铁矛骨骰】果断掷击：驱逐 +${dmg}。`, 'normal');
      break;
    }

    case 'elder': {
      const dmg = Math.max(1, 4 + scrimBonus + exposedBonus - enemy.armor);
      const ins = 4 + exposedBonus;
      enemy.banishProgress = Math.min(enemy.maxBanish, enemy.banishProgress + dmg);
      enemy.insightProgress = Math.min(enemy.maxInsight, enemy.insightProgress + ins);
      combat.ap += 1;
      combat.enemyAnim = 'insight';
      next.floatingTexts = addFloat(next.floatingTexts, 'enemy', `旧印! -${dmg} / +${ins}`, 'insight');
      next.logs = addLog(next.logs, `【旧印骨骰】大显神威！驱逐 +${dmg}、洞察 +${ins}、行动点 +1！`, 'gold');
      break;
    }

    case 'tentacle': {
      // Faustian Temptation! Embrace the Whisper
      const eyeRelic = hasRelic(next, 'eye_of_dagon');
      const ins = 3 + exposedBonus + (eyeRelic ? 3 : 0);
      enemy.insightProgress = Math.min(enemy.maxInsight, enemy.insightProgress + ins);
      combat.ap += 1;
      const drawn = drawCards(combat.drawPile, combat.discardPile, combat.hand, 1);
      combat.drawPile = drawn.drawPile;
      combat.discardPile = drawn.discardPile;
      combat.hand = drawn.hand;
      if (eyeRelic) {
        next.vigor = Math.min(next.maxVigor, next.vigor + 1);
      }
      next.endingStats = {
        ...next.endingStats,
        whispersEmbraced: next.endingStats.whispersEmbraced + 1,
      };
      combat.enemyAnim = 'insight';
      next.floatingTexts = addFloat(next.floatingTexts, 'enemy', `低语! +${ins} 洞察`, 'insight');
      next.logs = addLog(
        next.logs,
        `你选择了【倾听低语】：行动点 +1、抽 1 张牌、洞察 +${ins}（付出 1 理智代价）！`,
        'eldritch'
      );
      combat.enemy = enemy;
      next.combat = combat;
      const afterCheck = checkEnemyVictoryOrPhase(next);
      if (afterCheck.phase !== 'combat') return afterCheck;
      return applySanityLoss(afterCheck, 1, 'self');
    }
  }

  combat.enemy = enemy;
  next.combat = combat;
  return checkEnemyVictoryOrPhase(next);
}

export function rerollFateDice(state: GameState): GameState {
  if (state.phase !== 'combat' || !state.combat) return state;
  const combat = { ...state.combat };
  if (combat.rerolledThisTurn || state.lantern < 1) return state;
  if (!combat.dice.some((d) => !d.used)) return state;

  soundEngine.playDiceRoll();
  combat.rerolledThisTurn = true;
  combat.dice = combat.dice.map((d) => (d.used ? d : rollSingleDie()));

  return {
    ...state,
    lantern: state.lantern - 1,
    combat,
    logs: addLog(state.logs, '你拨亮提灯重掷宿命骨骰！（耗 1 提灯油）', 'gold'),
  };
}

export function triggerBeaconSweep(state: GameState): GameState {
  if (state.phase !== 'combat' || !state.combat) return state;
  const combat = { ...state.combat };
  if (!combat.isBossFight || combat.beaconCharge < 3) return state;

  soundEngine.playBeaconSweep();
  const enemy = { ...combat.enemy };
  enemy.armor = 0;
  enemy.blinded += 3;
  enemy.banishProgress = Math.min(enemy.maxBanish, enemy.banishProgress + 12);
  enemy.insightProgress = Math.min(enemy.maxInsight, enemy.insightProgress + 9);

  combat.beaconCharge = 0;
  combat.enemy = enemy;
  combat.enemyAnim = 'hit';
  combat.playerAnim = 'beacon';

  const next: GameState = {
    ...state,
    combat,
    floatingTexts: [
      { id: nextUid('flt'), target: 'enemy', text: '圣光横扫! -12 / +9', tone: 'lantern' },
    ],
    logs: addLog(
      state.logs,
      '【旋转菲涅尔主灯束！】炽热金光贯穿风暴，对沉渊先驱造成 12 点驱逐、9 点洞察并致盲！',
      'gold'
    ),
  };

  return checkEnemyVictoryOrPhase(next);
}

export function endPlayerTurn(state: GameState): GameState {
  if (state.phase !== 'combat' || !state.combat) return state;
  let next: GameState = { ...state, floatingTexts: [] };
  let combat = { ...state.combat };

  // 1. Resolve end-of-turn curses still lingering in hand
  let endTurnSanLoss = 0;
  let endTurnLanternLoss = 0;
  for (const card of combat.hand) {
    if (card.id === 'curse_whisper') endTurnSanLoss += 1;
    if (card.id === 'curse_undertow') endTurnLanternLoss += 1;
  }

  // Discard remaining hand
  combat.discardPile = [...combat.discardPile, ...combat.hand];
  combat.hand = [];
  next.combat = combat;

  if (endTurnSanLoss > 0) {
    next = applySanityLoss(
      next,
      endTurnSanLoss,
      'self',
      `滞留手牌的【深渊低语】啃噬了你 ${endTurnSanLoss} 点理智！`
    );
    if (next.phase === 'ending') return next;
    combat = { ...next.combat! };
  }
  if (endTurnLanternLoss > 0) {
    next.lantern = Math.max(0, next.lantern - endTurnLanternLoss);
    next.logs = addLog(next.logs, `【溺水幻觉】打湿了灯芯，提灯油 -${endTurnLanternLoss}！`, 'danger');
  }

  // 2. Enemy executes its telegraphed intent!
  const enemy = { ...combat.enemy };
  const intent = enemy.currentIntent;
  const inDarkness = next.lantern <= 0;
  const darkBonus = inDarkness ? 2 : 0;

  const dealPhysical = (raw: number) => {
    const dmg = Math.max(0, raw + darkBonus - enemy.blinded);
    const blocked = Math.min(combat.ward, dmg);
    combat.ward -= blocked;
    const hpLoss = dmg - blocked;
    if (hpLoss > 0) {
      next.vigor = Math.max(0, next.vigor - hpLoss);
      combat.playerAnim = 'hit';
      soundEngine.playDamage(hpLoss >= 6);
      next.floatingTexts = addFloat(next.floatingTexts, 'player', `-${hpLoss} 体力`, 'damage');
      next.logs = addLog(
        next.logs,
        `【${enemy.def.name}】施展「${intent.label}」：护盾格挡 ${blocked}，你受到 ${hpLoss} 点伤害！`,
        'danger'
      );
    } else {
      soundEngine.playWardBlock();
      next.floatingTexts = addFloat(next.floatingTexts, 'player', `完美格挡 (${blocked})`, 'ward');
      next.logs = addLog(
        next.logs,
        `你的护盾稳稳挡住了【${enemy.def.name}】的「${intent.label}」！`,
        'gold'
      );
    }
  };

  if (intent.type === 'attack') {
    dealPhysical(intent.value);
  } else if (intent.type === 'tidal_surge') {
    dealPhysical(intent.value);
    const oilLoss = intent.secondaryValue ?? 1;
    next.lantern = Math.max(0, next.lantern - oilLoss);
    next.logs = addLog(next.logs, `冰冷海潮浇暗了灯火：提灯油 -${oilLoss}！`, 'danger');
  } else if (intent.type === 'gaze') {
    if (intent.secondaryValue) dealPhysical(intent.secondaryValue);
    next.combat = combat;
    next = applySanityLoss(
      next,
      intent.value,
      'enemy',
      `【${enemy.def.name}】发动「${intent.label}」，理智 -${intent.value}！`
    );
    if (next.phase === 'ending') return next;
    combat = { ...next.combat! };
    // Special counterplay for The Colour in the Fog: gazing reveals weakness!
    if (enemy.def.id === 'unspeakable_fog') {
      enemy.insightProgress = Math.min(enemy.maxInsight, enemy.insightProgress + 2);
      next.logs = addLog(next.logs, '在直视异色的剧痛中，你捕捉到了它的几何弱点（洞察 +2）！', 'eldritch');
    }
  } else if (intent.type === 'snuff') {
    next.lantern = Math.max(0, next.lantern - intent.value);
    next.floatingTexts = addFloat(next.floatingTexts, 'player', `-${intent.value} 灯油`, 'lantern');
    next.logs = addLog(next.logs, `【${enemy.def.name}】熄灭了 ${intent.value} 点提灯油！`, 'danger');
    if (intent.secondaryValue) {
      dealPhysical(intent.secondaryValue);
    } else {
      next.combat = combat;
      next = applySanityLoss(next, 1, 'enemy');
      if (next.phase === 'ending') return next;
      combat = { ...next.combat! };
    }
  } else if (intent.type === 'chant') {
    if (enemy.chantInterrupted) {
      next.logs = addLog(next.logs, `【${enemy.def.name}】的唤潮咏唱已被旧印打断！`, 'gold');
    } else {
      next.doom = Math.min(next.maxDoom, next.doom + intent.value);
      next.floatingTexts = addFloat(next.floatingTexts, 'player', `星位 +${intent.value}`, 'doom');
      next.logs = addLog(
        next.logs,
        `诡异的咏唱在礁湾回荡——【星位倒计时】推进至 ${next.doom}/${next.maxDoom}！`,
        'danger'
      );
      if (intent.secondaryValue) {
        next.combat = combat;
        next = applySanityLoss(next, intent.secondaryValue, 'enemy');
        if (next.phase === 'ending') return next;
        combat = { ...next.combat! };
      }
    }
  } else if (intent.type === 'corrupt') {
    if (intent.secondaryValue && enemy.def.id === 'unspeakable_fog') {
      dealPhysical(intent.secondaryValue);
    }
    if (enemy.def.id === 'drowned_choir') {
      combat.discardPile = [...combat.discardPile, makeCardInstance('curse_undertow')];
    } else if (enemy.def.isBoss && enemy.phase === 2) {
      combat.discardPile = [
        ...combat.discardPile,
        makeCardInstance('curse_whisper'),
        makeCardInstance('curse_undertow'),
      ];
    } else {
      combat.discardPile = [...combat.discardPile, makeCardInstance('curse_whisper')];
    }
    if (enemy.def.id === 'deep_one_stalker') {
      next.doom = Math.min(next.maxDoom, next.doom + 1);
      next.logs = addLog(next.logs, '深潜者发出先祖长嚎：【星位倒计时 +1】，牌库混入低语！', 'danger');
    } else {
      next.logs = addLog(next.logs, `【${enemy.def.name}】将疯狂诅咒塞入了你的弃牌堆！`, 'eldritch');
    }
    const sanHit = enemy.def.isBoss ? (intent.secondaryValue ?? 1) : 1;
    next.combat = combat;
    next = applySanityLoss(next, sanHit, 'enemy');
    if (next.phase === 'ending') return next;
    combat = { ...next.combat! };
  }

  // Check Vigor death
  if (next.vigor <= 0) {
    soundEngine.playFoghorn(0.24);
    return {
      ...next,
      phase: 'ending',
      ending: 'light_extinguished',
      combat: null,
    };
  }

  // Check if insight from Fog gaze won the fight
  combat.enemy = enemy;
  next.combat = combat;
  const midCheck = checkEnemyVictoryOrPhase(next);
  if (midCheck.phase !== 'combat') return midCheck;
  next = midCheck;
  combat = { ...next.combat! };

  // 3. Darkness penalty at start of new turn if Lantern === 0
  if (next.lantern <= 0) {
    next = applySanityLoss(
      next,
      1,
      'self',
      '【熄灯暗夜】提灯已熄，黑暗中的不可名状之物正贴近你的脊背（理智 -1）！'
    );
    if (next.phase === 'ending') return next;
    combat = { ...next.combat! };
  }

  // 4. Advance enemy intent & start next player turn
  const intentPool =
    enemy.phase === 2 && enemy.def.phase2Intents ? enemy.def.phase2Intents : enemy.def.intents;
  enemy.intentIndex = (enemy.intentIndex + 1) % intentPool.length;
  enemy.currentIntent = intentPool[enemy.intentIndex];
  enemy.blinded = 0;
  enemy.exposed = 0;
  enemy.chantInterrupted = false;

  combat.turn += 1;
  combat.ap = combat.maxAp;
  combat.ward = hasRelic(next, 'deep_one_scale') && isAwakenedSanity(next.sanity) ? 2 : 0;
  combat.sanityShield = false;
  combat.rerolledThisTurn = false;
  combat.enemyAnim = null;
  combat.playerAnim = null;

  const drawCount = 5 + combat.nextDrawBonus;
  combat.nextDrawBonus = 0;
  const drawn = drawCards(combat.drawPile, combat.discardPile, [], drawCount);
  combat.drawPile = drawn.drawPile;
  combat.discardPile = drawn.discardPile;
  combat.hand = drawn.hand;
  combat.dice = [rollSingleDie(), rollSingleDie()];
  combat.enemy = enemy;

  soundEngine.playDiceRoll();

  next.endingStats = {
    ...next.endingStats,
    turnsTotal: next.endingStats.turnsTotal + 1,
  };
  next.combat = combat;

  return next;
}

export function pickRewardCard(state: GameState, cardId: string): GameState {
  if (!state.reward || state.reward.cardPicked) return state;
  soundEngine.playCardPlay('insight');
  const added = makeCardInstance(cardId);
  return {
    ...state,
    deck: [...state.deck, added],
    reward: { ...state.reward, cardPicked: true },
    logs: addLog(state.logs, `将【${added.name}】编入调查牌库。`, 'gold'),
  };
}

export function pickRewardRelic(state: GameState, relicId: string): GameState {
  if (!state.reward || state.reward.relicPicked) return state;
  const relic = RELICS[relicId];
  if (!relic) return state;
  soundEngine.playSealForged();
  return {
    ...state,
    relics: [...state.relics, relic],
    reward: { ...state.reward, relicPicked: true },
    logs: addLog(state.logs, `获得了神秘遗物【${relic.name}】！`, 'gold'),
  };
}

export function returnToChart(state: GameState): GameState {
  soundEngine.playUiClick();
  const base: GameState = {
    ...state,
    phase: 'chart',
    reward: null,
    currentLocation: 'lighthouse',
  };

  // If Doom already reached maxDoom during an expedition, the Stars Align immediately!
  if (base.doom >= base.maxDoom) {
    return startCombat(base, 'boss_herald');
  }
  return base;
}
