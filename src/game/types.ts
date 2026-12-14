export type CardCategory = 'light' | 'insight' | 'occult' | 'recovery' | 'madness';

export type CardArtKey =
  | 'lantern'
  | 'necronomicon'
  | 'harpoon'
  | 'elder_sign'
  | 'revolver'
  | 'astrolabe'
  | 'tonic'
  | 'madness';

export type EnemyArtKey =
  | 'deep_one'
  | 'cultist'
  | 'choir'
  | 'colour'
  | 'boss_herald';

export type LocationId =
  | 'lighthouse'
  | 'wreck'
  | 'chapel'
  | 'outpost'
  | 'seacave';

export type SanityTier = 'lucid' | 'awakened' | 'abyssal';

export type DiceFace = 'lantern' | 'lens' | 'harpoon' | 'elder' | 'tentacle';

export interface FateDie {
  id: string;
  face: DiceFace;
  used: boolean;
  rolling?: boolean;
}

export interface CardDef {
  id: string;
  name: string;
  enName: string;
  category: CardCategory;
  cost: number; // AP cost
  lanternCost?: number;
  art: CardArtKey;
  rarity: 'starter' | 'common' | 'rare' | 'curse';
  exhaust?: boolean;
  unplayable?: boolean;
  hasAwakened?: boolean;
  desc: string;
  awakenedDesc?: string;
  flavor: string;
  upgraded?: boolean;
}

export interface CardInstance extends CardDef {
  uid: string;
}

export interface RelicDef {
  id: string;
  name: string;
  enName: string;
  icon: 'lamp' | 'monocle' | 'scrimshaw' | 'tablet' | 'compass' | 'scale' | 'watch' | 'eye';
  desc: string;
  flavor: string;
}

export interface InvestigatorDef {
  id: 'arthur' | 'evelyn' | 'silas';
  name: string;
  title: string;
  enTitle: string;
  maxVigor: number;
  maxSanity: number;
  startSanity: number;
  startLantern: number;
  startingRelicId: string;
  bonusCardIds: string[];
  quote: string;
  traitDesc: string;
}

export type IntentType = 'attack' | 'gaze' | 'snuff' | 'chant' | 'corrupt' | 'tidal_surge';

export interface EnemyIntent {
  type: IntentType;
  label: string;
  value: number;
  secondaryValue?: number;
  desc: string;
}

export interface EnemyDef {
  id: string;
  name: string;
  enName: string;
  art: EnemyArtKey;
  locationId: LocationId;
  maxBanish: number;
  maxInsight: number;
  isBoss?: boolean;
  armor?: number; // reduces Banish damage unless broken
  traitName: string;
  traitDesc: string;
  introQuote: string;
  phase2Quote?: string;
  intents: EnemyIntent[];
  phase2Intents?: EnemyIntent[];
  rewardClues: number;
  rewardLantern: number;
}

export interface ActiveEnemy {
  def: EnemyDef;
  banishProgress: number;
  maxBanish: number;
  insightProgress: number;
  maxInsight: number;
  armor: number;
  blinded: number; // reduces attack damage this turn
  exposed: number; // increases banish & insight received this turn
  intentIndex: number;
  currentIntent: EnemyIntent;
  phase: 1 | 2;
  chantInterrupted: boolean;
}

export interface VignetteChoice {
  id: string;
  label: string;
  sublabel: string;
  effectsDesc: string;
  sanCost?: number;
  vigorCost?: number;
  lanternCost?: number;
  doomDelta?: number;
  grantWard?: number;
  grantLantern?: number;
  grantSanity?: number;
  grantVigor?: number;
  enemyPreBanish?: number;
  enemyPreInsight?: number;
  extraStartDraw?: number;
  addCardId?: string;
  addMadness?: boolean;
  grantRelic?: boolean;
  outcomeText: string;
}

export interface VignetteDef {
  id: string;
  locationId: LocationId;
  title: string;
  enTitle: string;
  prose: string;
  choices: VignetteChoice[];
}

export interface LocationNodeDef {
  id: LocationId;
  name: string;
  enName: string;
  sealName?: string;
  x: number; // % on map
  y: number; // % on map
  lanternCost: number;
  threatLabel: string;
  rewardLabel: string;
  desc: string;
  enemyId?: string;
}

export type GamePhase =
  | 'title'
  | 'chart'
  | 'vignette'
  | 'combat'
  | 'reward'
  | 'ending';

export type EndingType =
  | 'beacon_holds'
  | 'eyes_of_the_deep'
  | 'sunken_choir'
  | 'light_extinguished';

export interface FloatingText {
  id: string;
  target: 'enemy' | 'player';
  text: string;
  tone: 'banish' | 'insight' | 'damage' | 'sanity' | 'ward' | 'lantern' | 'doom';
}

export interface CombatLogEntry {
  id: string;
  text: string;
  tone: 'normal' | 'eldritch' | 'danger' | 'gold' | 'whisper';
}

export interface CombatState {
  enemy: ActiveEnemy;
  turn: number;
  ap: number;
  maxAp: number;
  ward: number;
  sanityShield: boolean; // prevents next enemy sanity loss this turn
  drawPile: CardInstance[];
  hand: CardInstance[];
  discardPile: CardInstance[];
  exhaustPile: CardInstance[];
  dice: FateDie[];
  rerolledThisTurn: boolean;
  nextDrawBonus: number;
  beaconCharge: number; // Boss arena Fresnel Beacon capacitor (0..3)
  chronometerUsed: boolean;
  isBossFight: boolean;
  resolvedBy?: 'banish' | 'insight';
  enemyAnim?: 'hit' | 'insight' | 'attack' | 'phase' | null;
  playerAnim?: 'hit' | 'sanity' | 'ward' | 'beacon' | null;
}

export interface RewardState {
  sourceLocation: LocationId;
  resolvedBy: 'banish' | 'insight';
  sealGained?: string;
  lanternGained: number;
  cardChoices: CardDef[];
  relicChoices?: RelicDef[];
  cardPicked: boolean;
  relicPicked: boolean;
  summaryText: string;
}

export interface GameState {
  phase: GamePhase;
  investigator: InvestigatorDef;
  vigor: number;
  maxVigor: number;
  sanity: number;
  maxSanity: number;
  lantern: number;
  maxLantern: number;
  doom: number;
  maxDoom: number;
  seals: LocationId[]; // outer locations whose seal has been forged
  clearedLocations: LocationId[];
  currentLocation: LocationId;
  deck: CardInstance[];
  relics: RelicDef[];
  activeVignette: VignetteDef | null;
  vignetteResult: {
    text: string;
    pendingEncounterId: string | null;
    startBonus: {
      ward: number;
      enemyBanish: number;
      enemyInsight: number;
      extraDraw: number;
    };
  } | null;
  combat: CombatState | null;
  reward: RewardState | null;
  ending: EndingType | null;
  endingStats: {
    turnsTotal: number;
    encountersWon: number;
    whispersEmbraced: number;
    deepestSanity: number;
    resolvedBossBy?: 'banish' | 'insight';
  };
  logs: CombatLogEntry[];
  floatingTexts: FloatingText[];
  seenTutorial: boolean;
}
