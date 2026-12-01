import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { DEFAULT_GAME_CONFIG, sanitizeGameConfig } from './gameConfig';
import { countActiveParticles } from './particles';
import type { GameStatus, HudSnapshot, LevelNumber } from './types';

// Stub static image imports pulled in via renderer -> backgroundAssets when running in Node ESM
registerHooks({
  load(url, context, nextLoad) {
    if (/\.(?:jpg|jpeg|png|webp|gif|svg)(?:\?.*)?$/i.test(url)) {
      return {
        format: 'module',
        shortCircuit: true,
        source: 'export default "stub-asset.jpg";',
      };
    }
    return nextLoad(url, context);
  },
});

interface StrictCanvasStats {
  drawCalls: number;
  maxSaveDepth: number;
  finalSaveDepth: number;
}

function createStrictCanvasContext(): {
  ctx: CanvasRenderingContext2D;
  stats: StrictCanvasStats;
} {
  let saveDepth = 0;
  const stats: StrictCanvasStats = {
    drawCalls: 0,
    maxSaveDepth: 0,
    finalSaveDepth: 0,
  };

  const assertFinite = (method: string, args: unknown[]) => {
    for (let i = 0; i < args.length; i += 1) {
      const v = args[i];
      if (typeof v === 'number') {
        assert.ok(
          Number.isFinite(v),
          `Canvas2D ${method} received non-finite arg[${i}] = ${String(v)}`
        );
      }
    }
  };

  const dummyGrad = {
    addColorStop: (offset: number, color: string) => {
      assert.ok(Number.isFinite(offset) && offset >= 0 && offset <= 1, `Invalid gradient stop: ${offset}`);
      assert.equal(typeof color, 'string');
    },
  };

  const target: Record<string, unknown> = {
    save: () => {
      saveDepth += 1;
      stats.maxSaveDepth = Math.max(stats.maxSaveDepth, saveDepth);
    },
    restore: () => {
      saveDepth -= 1;
      assert.ok(saveDepth >= 0, 'Canvas2D restore() called more times than save()');
      stats.finalSaveDepth = saveDepth;
    },
    arc: (x: number, y: number, radius: number, start: number, end: number) => {
      assertFinite('arc', [x, y, radius, start, end]);
      assert.ok(radius >= 0, `Canvas2D arc() received negative radius: ${radius}`);
      stats.drawCalls += 1;
    },
    ellipse: (x: number, y: number, rx: number, ry: number, rot: number, s: number, e: number) => {
      assertFinite('ellipse', [x, y, rx, ry, rot, s, e]);
      assert.ok(rx >= 0 && ry >= 0, `Canvas2D ellipse() received negative radius: ${rx}, ${ry}`);
      stats.drawCalls += 1;
    },
    createLinearGradient: (x0: number, y0: number, x1: number, y1: number) => {
      assertFinite('createLinearGradient', [x0, y0, x1, y1]);
      return dummyGrad;
    },
    createRadialGradient: (x0: number, y0: number, r0: number, x1: number, y1: number, r1: number) => {
      assertFinite('createRadialGradient', [x0, y0, r0, x1, y1, r1]);
      assert.ok(r0 >= 0 && r1 >= 0, `Canvas2D createRadialGradient() negative radius: ${r0}, ${r1}`);
      return dummyGrad;
    },
    measureText: (text: string) => ({ width: String(text).length * 7 }),
    setLineDash: () => {},
    getLineDash: () => [],
  };

  const proxy = new Proxy(target, {
    get(obj, prop) {
      if (prop in obj) return obj[prop as string];
      if (typeof prop === 'string') {
        return (...args: unknown[]) => {
          assertFinite(prop, args);
          stats.drawCalls += 1;
        };
      }
      return undefined;
    },
    set(obj, prop, value) {
      if (typeof value === 'number') {
        assert.ok(
          Number.isFinite(value),
          `Canvas2D property ${String(prop)} assigned non-finite number: ${String(value)}`
        );
      }
      obj[prop as string] = value;
      return true;
    },
  });

  return { ctx: proxy as unknown as CanvasRenderingContext2D, stats };
}

test('sanitizeGameConfig restores missing Level 2-5 waves from legacy 3-wave saves', () => {
  const legacyOnlyLevel1 = {
    ...DEFAULT_GAME_CONFIG,
    waves: DEFAULT_GAME_CONFIG.waves.filter((w) => w.level === 1),
  };

  const sanitized = sanitizeGameConfig(legacyOnlyLevel1);
  const levelsPresent = new Set(sanitized.waves.map((w) => w.level));

  for (const lvl of [1, 2, 3, 4, 5] as LevelNumber[]) {
    assert.ok(levelsPresent.has(lvl), `Expected waves for level ${lvl}`);
  }
  assert.ok(sanitized.waves.length >= 15, `Expected at least 15 waves across 5 levels, got ${sanitized.waves.length}`);

  // Verify wave levels are monotonically non-decreasing (1..5)
  for (let i = 1; i < sanitized.waves.length; i += 1) {
    assert.ok(
      sanitized.waves[i].level >= sanitized.waves[i - 1].level,
      `Wave levels must be ordered 1..5 (found ${sanitized.waves[i - 1].level} before ${sanitized.waves[i].level})`
    );
  }
});

test('full 5-level campaign transition loop completes cleanly with zero Canvas2D anomalies', async () => {
  const { GameSimulation } = await import('./simulation');

  const state: { hud: HudSnapshot | null; status: GameStatus } = {
    hud: null,
    status: 'title',
  };
  const sim = new GameSimulation(
    DEFAULT_GAME_CONFIG,
    (snap) => {
      state.hud = snap;
    },
    (status) => {
      state.status = status;
    }
  );
  sim.resize(1280, 720);
  sim.startNewGame();

  const { ctx, stats } = createStrictCanvasContext();
  const simAny = sim as unknown as {
    boss: { active: boolean; hp: number; maxHp: number; phase: 1 | 2; dyingTimer: number; level: LevelNumber; isMiniBoss: boolean; isQueenBoss?: boolean };
    waveIndex: number;
    levelIndex: LevelNumber;
    particlePool: Parameters<typeof countActiveParticles>[0];
    enemies: unknown[];
    spawnBossEncounter: (level: LevelNumber, isMiniBoss: boolean) => void;
    defeatBeatTimer: number;
    hp: number;
    shakeState: { trauma: number };
    hitstopTimer: number;
    playerInsidePortal: boolean;
    queenArenaActive: boolean;
    queenDefeated: boolean;
    portal: { phase: string; textureTarget: string } | null;
  };

  for (const expectedLevel of [1, 2, 3, 4, 5] as LevelNumber[]) {
    assert.equal(sim.getLevelIndex(), expectedLevel);
    assert.equal(state.status, 'playing');

    // Run normal wave combat frames + render
    for (let i = 0; i < 45; i += 1) {
      sim.step(1 / 60);
      sim.render(ctx);
    }

    // Spawn and defeat the level's final boss
    simAny.spawnBossEncounter(expectedLevel, false);
    assert.equal(simAny.boss.active, true);
    assert.equal(simAny.boss.level, expectedLevel);

    // Trigger lethal boss hit and step through dyingTimer + dimensional portal forming, entering & closing
    simAny.boss.hp = 0;
    let sawPortalClosing = false;
    for (let i = 0; i < 320; i += 1) {
      sim.step(1 / 60);
      if (simAny.portal?.phase === 'closing') {
        sawPortalClosing = true;
        assert.equal(simAny.playerInsidePortal, true, 'Player should vanish inside portal during closing phase');
      }
      sim.render(ctx);
      if (state.status !== 'playing' || (expectedLevel === 5 && simAny.queenArenaActive)) break;
    }
    assert.equal(sawPortalClosing, true, `Expected portal closing phase after Level ${expectedLevel} boss`);

    if (expectedLevel < 5) {
      assert.equal(state.status, 'level_clear', `Expected level_clear after defeating Level ${expectedLevel} boss`);
      assert.ok(state.hud?.clearedLevelSummary, 'Expected clearedLevelSummary on level_clear');
      assert.equal(state.hud.clearedLevelSummary.clearedLevel, expectedLevel);
      assert.equal(state.hud.clearedLevelSummary.nextLevel, expectedLevel + 1);

      // Render during level_clear modal state
      sim.render(ctx);

      // Equip unlocked pet during level_clear if one was unlocked
      if (state.hud.clearedLevelSummary.unlockedPetId) {
        sim.setSelectedPet(state.hud.clearedLevelSummary.unlockedPetId);
      }

      // First transition succeeds, duplicate call returns false
      assert.equal(sim.continueToNextLevel(), true);
      assert.equal(sim.continueToNextLevel(), false);
      assert.equal(simAny.playerInsidePortal, false, 'Player visibility must restore upon entering next level');

      assert.equal(state.status, 'playing');
      assert.equal(sim.getLevelIndex(), expectedLevel + 1);
      assert.equal(simAny.boss.active, false);
      assert.equal(simAny.boss.level, expectedLevel + 1);
      assert.equal(countActiveParticles(simAny.particlePool), 0);
      assert.equal(simAny.enemies.length, 0);
      assert.equal(simAny.shakeState.trauma, 0);
      assert.equal(simAny.hitstopTimer, 0);
      assert.equal(simAny.defeatBeatTimer, 0);
      assert.equal(
        DEFAULT_GAME_CONFIG.waves[simAny.waveIndex]?.level,
        expectedLevel + 1,
        `waveIndex must point to Level ${expectedLevel + 1}`
      );

      // Step through the full dimensional portal exiting animation (radius shrinking to 0)
      // to verify zero negative-radius Canvas2D anomalies!
      for (let i = 0; i < 90; i += 1) {
        sim.step(1 / 60);
        sim.render(ctx);
      }
      assert.equal(state.status, 'playing', `Expected active gameplay after exiting portal into Level ${expectedLevel + 1}`);
    } else {
      assert.equal(state.status, 'playing', 'Expected Queen Mothership arena to start after Level 5 portal closes');
      assert.equal(simAny.queenArenaActive, true, 'Expected queenArenaActive after Level 5 portal closes');
      assert.equal(simAny.portal?.phase, 'exiting', 'Expected exiting queen_mothership portal into Hive Arena');

      // Step through Queen Mothership portal exit and boss spawn
      for (let i = 0; i < 120; i += 1) {
        sim.step(1 / 60);
        sim.render(ctx);
        if (simAny.boss.active && simAny.boss.isQueenBoss) break;
      }
      assert.equal(simAny.boss.active, true, 'Expected La Reina Nodriza to spawn in Hive Arena');
      assert.equal(simAny.boss.isQueenBoss, true, 'Expected isQueenBoss flag on final encounter');
      assert.equal(state.hud?.queenArenaActive, true);
      assert.equal(state.hud?.isQueenBoss, true);
      assert.equal(state.hud?.bossName, 'LA REINA NODRIZA');

      // Defeat La Reina Nodriza and confirm campaign victory + Tucán unlock
      simAny.boss.hp = 0;
      for (let i = 0; i < 120; i += 1) {
        sim.step(1 / 60);
        sim.render(ctx);
        if (state.status !== 'playing') break;
      }
      assert.equal(state.status, 'victory', 'Expected victory after defeating La Reina Nodriza');
      assert.equal(simAny.queenDefeated, true);
      assert.equal(state.hud?.victoryUnlockedPetId, 'tucan');
      assert.equal(state.hud?.unlockedPets.includes('tucan'), true);
    }
  }

  // Verify newly unlocked Tucán Tucumano renders and executes Tormenta de las Yungas cleanly
  sim.setSelectedPet('tucan');
  sim.startNewGame();
  assert.equal(state.hud?.petId, 'tucan');
  assert.equal(simAny.queenArenaActive, false, 'New run must reset queenArenaActive');
  sim.triggerSpecialPulse();
  for (let i = 0; i < 45; i += 1) {
    sim.step(1 / 60);
    sim.render(ctx);
  }

  assert.ok(stats.drawCalls > 100, 'Expected substantial Canvas2D rendering calls across all 5 levels + Queen finale');
  assert.equal(stats.finalSaveDepth, 0, 'Canvas2D save()/restore() stack must remain balanced at 0');
});

test('Queen Mothership encounter enters Phase 2 at 50% HP, summons escorts, and unlocks tucan on victory', async () => {
  const { GameSimulation } = await import('./simulation');

  const state: { hud: HudSnapshot | null; status: GameStatus } = {
    hud: null,
    status: 'title',
  };
  const sim = new GameSimulation(
    DEFAULT_GAME_CONFIG,
    (snap) => {
      state.hud = snap;
    },
    (status) => {
      state.status = status;
    }
  );
  sim.resize(1280, 720);
  sim.startNewGame();

  const { ctx, stats } = createStrictCanvasContext();
  const simAny = sim as unknown as {
    levelIndex: LevelNumber;
    boss: { active: boolean; hp: number; maxHp: number; phase: 1 | 2; isQueenBoss?: boolean };
    enemies: unknown[];
    spawnBossEncounter: (level: LevelNumber, isMiniBoss: boolean) => void;
    queenArenaActive: boolean;
  };

  simAny.levelIndex = 5;
  simAny.spawnBossEncounter(5, false);
  simAny.boss.hp = 0;

  for (let i = 0; i < 450; i += 1) {
    sim.step(1 / 60);
    sim.render(ctx);
    if (simAny.queenArenaActive && simAny.boss.active && simAny.boss.isQueenBoss) break;
  }

  assert.equal(simAny.queenArenaActive, true);
  assert.equal(simAny.boss.isQueenBoss, true);
  assert.equal(simAny.boss.phase, 1);

  // Drop Queen HP below 50% to verify Phase 2 transition + active combat cycles
  simAny.boss.hp = Math.floor(simAny.boss.maxHp * 0.4);
  for (let i = 0; i < 240; i += 1) {
    sim.step(1 / 60);
    sim.render(ctx);
  }
  assert.equal(simAny.boss.phase, 2, 'Queen must transition to Phase 2 below 50% HP');
  assert.equal(state.hud?.bossPhase, 2);

  // Defeat Queen
  simAny.boss.hp = 0;
  for (let i = 0; i < 120; i += 1) {
    sim.step(1 / 60);
    sim.render(ctx);
    if (state.status === 'victory') break;
  }
  assert.equal(state.status, 'victory');
  assert.equal(state.hud?.victoryUnlockedPetId, 'tucan');
  assert.equal(stats.finalSaveDepth, 0);
});

test('Tucán Tucumano fires piercing feathers, clears bullets via Picotazo Sónico, and unleashes Yungas storm', async () => {
  const { GameSimulation } = await import('./simulation');

  const state: { hud: HudSnapshot | null } = { hud: null };
  const sim = new GameSimulation(
    DEFAULT_GAME_CONFIG,
    (snap) => {
      state.hud = snap;
    },
    () => {}
  );
  sim.resize(1280, 720);
  sim.startNewGame();

  const simAny = sim as unknown as {
    unlockedPets: string[];
    frog: { x: number; y: number; tongueCooldown: number; beakSnapTimer?: number };
    playerBullets: Array<{ active: boolean; kind: string }>;
    enemyBullets: Array<{ active: boolean; x: number; y: number; radius: number }>;
    enemies: unknown[];
  };
  simAny.unlockedPets = ['batricio', 'tucan'];
  sim.setSelectedPet('tucan');
  assert.equal(state.hud?.petId, 'tucan');

  // Step 0.6s so periodic tucan_feather fires
  for (let i = 0; i < 36; i += 1) {
    sim.step(1 / 60);
  }
  assert.equal(
    simAny.playerBullets.some((b) => b.active && b.kind === 'tucan_feather'),
    true,
    'Tucán must fire piercing tucan_feather projectiles'
  );

  // Isolate Picotazo Sónico from concurrent wave enemies/bullets so slot 0 isn't reused later in the same tick
  simAny.enemies = [];
  for (const b of simAny.enemyBullets) {
    b.active = false;
  }

  // Place an enemy bullet right next to Tucán and verify Picotazo Sónico clears it
  const eb = simAny.enemyBullets[0];
  eb.active = true;
  eb.x = simAny.frog.x + 28;
  eb.y = simAny.frog.y;
  eb.radius = 6;
  simAny.frog.tongueCooldown = 0;
  sim.step(1 / 60);
  assert.equal(eb.active, false, 'Picotazo Sónico must clear nearby enemy bullet');
  assert.ok((simAny.frog.beakSnapTimer ?? 0) > 0, 'Picotazo Sónico sets beakSnapTimer');
  assert.equal(
    simAny.enemyBullets.some(
      (b) => b.active && Math.hypot(b.x - simAny.frog.x, b.y - simAny.frog.y) <= 145 + b.radius
    ),
    false,
    'No active enemy bullets should remain within Picotazo Sónico radius'
  );

  // Trigger Yungas special and verify activeSpecialLabel
  sim.triggerSpecialPulse();
  sim.step(1 / 60);
  assert.equal(state.hud?.activeSpecialLabel, 'Yungas');
});

test('fatal player damage right before boss defeat finishes does not cause gameover in next level', async () => {
  const { GameSimulation } = await import('./simulation');

  const state: { status: GameStatus } = { status: 'title' };
  const sim = new GameSimulation(
    DEFAULT_GAME_CONFIG,
    () => {},
    (status) => {
      state.status = status;
    }
  );
  sim.resize(1280, 720);
  sim.startNewGame();

  const simAny = sim as unknown as {
    boss: { active: boolean; hp: number; dyingTimer: number };
    hp: number;
    defeatBeatTimer: number;
    spawnBossEncounter: (level: LevelNumber, isMiniBoss: boolean) => void;
  };

  simAny.spawnBossEncounter(1, false);
  simAny.boss.hp = 0;
  sim.step(1 / 60); // enters boss dyingTimer + hitstop

  // Simulate player taking fatal damage right before boss dyingTimer finishes
  simAny.hp = 0;
  simAny.defeatBeatTimer = 0.25;
  for (let i = 0; i < 320; i += 1) {
    sim.step(1 / 60);
    if (state.status !== 'playing') break;
  }

  assert.equal(state.status, 'level_clear');
  assert.equal(simAny.defeatBeatTimer, 0, 'defeatBeatTimer must be cleared on boss defeat');
  assert.ok(simAny.hp >= 1, 'Player HP must be restored to at least 1 on level clear');

  assert.equal(sim.continueToNextLevel(), true);
  // Step 1 second into Level 2 and confirm player is alive and playing
  for (let i = 0; i < 60; i += 1) {
    sim.step(1 / 60);
  }
  assert.equal(state.status, 'playing', 'Player must not immediately hit gameover upon entering Level 2');
});

test('step() safely guards negative, NaN, and oversized dt values', async () => {
  const { GameSimulation } = await import('./simulation');
  const state: { hud: HudSnapshot | null } = { hud: null };
  const sim = new GameSimulation(
    DEFAULT_GAME_CONFIG,
    (snap) => {
      state.hud = snap;
    },
    () => {}
  );
  sim.resize(1280, 720);
  sim.startNewGame();

  sim.step(-0.25);
  sim.step(Number.NaN);
  sim.step(Number.POSITIVE_INFINITY);
  sim.step(4.5);
  sim.step(1 / 60);

  assert.ok(state.hud !== null);
  assert.ok(Number.isFinite(state.hud.elapsedSec) && state.hud.elapsedSec >= 0);
  assert.ok(Number.isFinite(state.hud.score));
  assert.ok(Number.isFinite(state.hud.invasionIntensity) && state.hud.invasionIntensity >= 0);
});
