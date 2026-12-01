export type GameStatus = 'intro' | 'title' | 'playing' | 'paused' | 'level_clear' | 'victory' | 'gameover';

export type PetId = 'batricio' | 'roy' | 'sicario' | 'palito' | 'carpincho' | 'tucan';

export type SpeciesId =
  | 'dionaea'
  | 'drosera'
  | 'nepenthes'
  | 'utricularia'
  | 'sarracenia'
  | 'pinguicula'
  | 'heliamphora'
  | 'cephalotus';

export type SpeciesLevel = 0 | 1 | 2 | 3 | 4 | 5;
export type SpeciesLevels = Record<SpeciesId, SpeciesLevel>;

export type LevelNumber = 1 | 2 | 3 | 4 | 5;

export type DifficultyId = 'easy' | 'normal' | 'hard';

export interface DifficultyProfile {
  id: DifficultyId;
  label: string;
  shortLabel: string;
  englishLabel: string;
  description: string;
  enemySpeedMult: number;
  spawnRateMult: number;
  enemyBulletSpeedMult: number;
  maxActiveEnemies: number;
  maxDownbeatPairCap: number;
  extraDownbeatSpawn: boolean;
  accentColor: string;
}

export type EnemyArchetypeId =
  | 'drone'
  | 'mosquito'
  | 'tank'
  | 'sniper'
  | 'flanker'
  | 'hornet'
  | 'locust'
  | 'bomber';

export type LandscapeId =
  | 'pampa_dawn'
  | 'jungle_falls'
  | 'city_night'
  | 'urban_viaduct'
  | 'humahuaca_andes';

export interface SpeciesConfig {
  id: SpeciesId;
  name: string;
  scientificName: string;
  roleLabel: string;
  biologicalTrait: string;
  levelDescriptions: [string, string, string, string, string];
  unlockRequirementLevel?: 1 | 2 | 3 | 4;
  enabled: boolean;
  damage: number;
  fireRateMultiplier: number;
  accentColor: string;
  secondaryColor: string;
  traitStrength: number;
}

export interface EnemyArchetypeConfig {
  id: EnemyArchetypeId;
  name: string;
  scientificHint: string;
  hp: number;
  speed: number;
  score: number;
  radius: number;
  fireInterval: number;
  accentColor: string;
}

export interface WaveConfig {
  id: number;
  level: LevelNumber;
  title: string;
  landscape: LandscapeId;
  durationSec: number;
  spawnIntervalSec: number;
  archetypes: EnemyArchetypeId[];
  dropsMutagen: boolean;
}

export interface BossConfig {
  level: LevelNumber;
  name: string;
  subtitle: string;
  mechanicHint: string;
  landscape: LandscapeId;
  maxHp: number;
  speed: number;
  scoreBonus: number;
  fireInterval: number;
  unlocksSpecies?: SpeciesId;
  unlocksPet?: PetId;
}

export interface PetCatalogItem {
  id: PetId;
  name: string;
  subtitle: string;
  closeRangeLabel: string;
  specialName: string;
  specialDesc: string;
  unlockLevel: number | null;
  implemented: boolean;
  accentColor: string;
}

export interface FrogAllyConfig {
  enabled: boolean;
  name: string;
  tongueCooldownSec: number;
  tongueRange: number;
  bubbleDamage: number;
}

export interface PlayerConfig {
  maxHp: number;
  moveSpeed: number;
  baseFireInterval: number;
  autoFire: boolean;
  specialCooldownSec: number;
  invulnerableDurationSec: number;
  mutagenCycleSec: number;
  frogAlly: FrogAllyConfig;
}

export interface GameConfig {
  gameTitle: string;
  gameSubtitle: string;
  player: PlayerConfig;
  species: Record<SpeciesId, SpeciesConfig>;
  enemies: Record<EnemyArchetypeId, EnemyArchetypeConfig>;
  waves: WaveConfig[];
  miniBosses: [BossConfig, BossConfig, BossConfig, BossConfig, BossConfig];
  bosses: [BossConfig, BossConfig, BossConfig, BossConfig, BossConfig];
}

export type PortalDestination = LandscapeId | 'queen_mothership';

export interface PortalSequenceState {
  phase: 'forming' | 'entering' | 'closing' | 'exiting';
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  progress: number;
  duration: number;
  textureTarget: PortalDestination;
  label: string;
}

export interface FusedLoadout {
  levels: SpeciesLevels;
  activeSpecies: SpeciesId[];
  secretEvolution: SpeciesId | null;
  isSuperSaiyanFusion: boolean;
  fusedPair: [SpeciesId, SpeciesId] | null;
  fireInterval: number;
  dionaeaLevel: SpeciesLevel;
  dionaeaDamage: number;
  thornCount: number;
  snapIntervalShots: number;
  snapRadius: number;
  snapDamage: number;
  snapChargesSpecial: boolean;
  droseraLevel: SpeciesLevel;
  droseraDamage: number;
  mucilageCount: number;
  mucilageSlowFactor: number;
  mucilageSplash: boolean;
  mucilageRootCap: boolean;
  nepenthesLevel: SpeciesLevel;
  nepenthesDamage: number;
  acidBombCount: number;
  acidDps: number;
  acidRadius: number;
  acidArmorPierce: boolean;
  acidChainExplosion: boolean;
  utriculariaLevel: SpeciesLevel;
  utriculariaDamage: number;
  vacuumCount: number;
  vacuumPullStrength: number;
  vacuumSpawnsVortex: boolean;
  vacuumLifeSiphon: boolean;
  sarraceniaLevel: SpeciesLevel;
  sarraceniaDamage: number;
  trumpetCount: number;
  pinguiculaLevel: SpeciesLevel;
  pinguiculaDamage: number;
  crystalCount: number;
  heliamphoraLevel: SpeciesLevel;
  heliamphoraDamage: number;
  solarArcCount: number;
  cephalotusLevel: SpeciesLevel;
  cephalotusDamage: number;
  mortarCount: number;
  specialPower: number;
}

export type PlayerProjectileKind =
  | 'thorn'
  | 'mucilage'
  | 'acid'
  | 'vacuum'
  | 'snap'
  | 'frog_bubble'
  | 'trumpet'
  | 'crystal'
  | 'solar_arc'
  | 'mortar'
  | 'jaw_guillotine'
  | 'sticky_bola'
  | 'mega_acid'
  | 'singularity'
  | 'supersonic_rocket'
  | 'prism_crystal'
  | 'solar_helix'
  | 'cluster_bomb'
  | 'pistol_shot'
  | 'meow_wave'
  | 'mate_shot'
  | 'palito_heart'
  | 'tucan_feather'
  | 'apex_fusion_auto'
  | 'apex_fusion_manual';

export interface ProjectileDescriptor {
  kind: PlayerProjectileKind;
  offsetX: number;
  offsetY: number;
  vx: number;
  vy: number;
  accelX?: number;
  gravity: number;
  drag: number;
  bounces: number;
  bounceCeiling?: boolean;
  splitsOnHit?: number;
  damage: number;
  radius: number;
  color: string;
  glowColor: string;
  slowFactor: number;
  acidDps: number;
  acidRadius: number;
  armorPierce: boolean;
  chainAcid: boolean;
  pullStrength: number;
  spawnsVortex: boolean;
  piercing: boolean;
  isSecondary?: boolean;
  rootDuration?: number;
  clearsEnemyBullets?: boolean;
  sinWaveAmp?: number;
  sinWaveFreq?: number;
}

export type ComboRank =
  | 'C'
  | 'B'
  | 'A'
  | 'S'
  | 'S+'
  | 'SS'
  | 'SS+'
  | 'SSS'
  | 'CRACK'
  | 'CINE'
  | 'D10S'
  | 'GOAT';

export interface ComboMilestoneAnnouncement {
  threshold: number;
  rank: ComboRank;
  title: string;
  subtitle: string;
  multiplier: number;
  accentColor: string;
  secondaryColor: string;
  ttl: number;
  maxTtl: number;
}

export interface ClearedLevelSummary {
  clearedLevel: LevelNumber;
  nextLevel: LevelNumber;
  bossName: string;
  nextLevelTitle: string;
  unlockedSpeciesId?: SpeciesId;
  unlockedSpeciesName?: string;
  unlockedPetId?: PetId;
  unlockedPetName?: string;
}

export interface HighScoreRunEntry {
  id: string;
  score: number;
  maxCombo: number;
  levelReached: LevelNumber;
  victory: boolean;
  petId: PetId;
  difficulty?: DifficultyId;
  enemiesDefeated: number;
  elapsedSec: number;
  achievedAt: string;
}

export interface GlobalScoreEntry {
  scoreId: string;
  playerName: string;
  score: number;
  highScore: number;
  maxCombo: number;
  levelReached: number;
  victory: boolean;
  elapsedSec: number;
  enemiesDefeated: number;
  damageTaken: number;
  petId: PetId | string;
  difficulty: DifficultyId;
  createdAt: string;
}

export interface GlobalHighScoreState {
  bestScore: number;
  bestCombo: number;
  highestLevel: LevelNumber;
  totalVictories: number;
  totalRuns: number;
  bestRun: HighScoreRunEntry | null;
  topRuns: HighScoreRunEntry[];
  updatedAt: string | null;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  score: number;
  highScore: number;
  previousHighScore: number;
  isNewHighScore: boolean;
  combo: number;
  maxCombo: number;
  comboMultiplier: number;
  comboRank: ComboRank;
  comboTimerRatio: number;
  comboMilestone: ComboMilestoneAnnouncement | null;
  levelIndex: LevelNumber;
  difficulty: DifficultyId;
  waveInLevel: number;
  wavesInLevel: number;
  waveTitle: string;
  landscape: LandscapeId;
  speciesLevels: SpeciesLevels;
  activeSlotsCount: number;
  maxSlots: number;
  secretEvolution: SpeciesId | null;
  isSuperSaiyanFusion: boolean;
  apexFusionName: string | null;
  apexFusionAutoName: string | null;
  apexFusionManualName: string | null;
  portalActive: boolean;
  unlockedSpecies: SpeciesId[];
  petId: PetId;
  unlockedPets: PetId[];
  clearedLevelSummary: ClearedLevelSummary | null;
  specialCharge: number;
  primarySpecies: SpeciesId;
  secondarySpecies: SpeciesId;
  secondaryName: string;
  secondaryCharge: number;
  secondaryCooldownSec: number;
  canSwapAbilities: boolean;
  invasionIntensity: number;
  invasionAlertLabel: string | null;
  gamepadConnected: boolean;
  mafiaActive: boolean;
  mafiaRemainingSec: number;
  activeSpecialLabel: string | null;
  activeSpecialRemainingSec: number;
  frogReady: number;
  frogActive: boolean;
  bossActive: boolean;
  isMiniBoss: boolean;
  queenArenaActive: boolean;
  isQueenBoss: boolean;
  bossName: string;
  bossSubtitle: string;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: 1 | 2;
  victoryUnlockedPetId?: PetId;
  victoryUnlockedPetName?: string;
  banner: { title: string; detail: string; accentColor: string; ttl: number } | null;
  enemiesDefeated: number;
  damageTaken: number;
  elapsedSec: number;
  dynamicVelocityMult: number;
  dynamicSpawnRateMult: number;
  escalationTier: number;
}
