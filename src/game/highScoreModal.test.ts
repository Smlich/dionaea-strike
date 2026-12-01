import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { GlobalHighScoreState, GlobalScoreEntry } from './types';

registerHooks({
  load(url, context, nextLoad) {
    if (/\.(?:jpg|jpeg|png|webp|gif|svg)(?:\?.*)?$/i.test(url)) {
      return {
        format: 'module',
        shortCircuit: true,
        source: 'export default "stub-asset.webp";',
      };
    }
    return nextLoad(url, context);
  },
});

(globalThis as Record<string, unknown>).React = React;

const sampleLocalRecords: GlobalHighScoreState = {
  bestScore: 14200,
  bestCombo: 37,
  highestLevel: 5,
  totalVictories: 1,
  totalRuns: 3,
  bestRun: {
    id: 'local-1',
    score: 14200,
    maxCombo: 37,
    levelReached: 5,
    victory: true,
    petId: 'tucan',
    difficulty: 'hard',
    enemiesDefeated: 105,
    elapsedSec: 342,
    achievedAt: '2026-11-30T14:20:00.000Z',
  },
  topRuns: [
    {
      id: 'local-1',
      score: 14200,
      maxCombo: 37,
      levelReached: 5,
      victory: true,
      petId: 'tucan',
      difficulty: 'hard',
      enemiesDefeated: 105,
      elapsedSec: 342,
      achievedAt: '2026-11-30T14:20:00.000Z',
    },
    {
      id: 'local-2',
      score: 6500,
      maxCombo: 18,
      levelReached: 3,
      victory: false,
      petId: 'roy',
      difficulty: 'easy',
      enemiesDefeated: 44,
      elapsedSec: 150,
      achievedAt: '2026-11-29T12:00:00.000Z',
    },
    {
      id: 'local-3',
      score: 4100,
      maxCombo: 12,
      levelReached: 2,
      victory: false,
      petId: 'batricio',
      enemiesDefeated: 25,
      elapsedSec: 88,
      achievedAt: '2026-11-28T10:00:00.000Z',
    },
  ],
  updatedAt: '2026-11-30T14:20:00.000Z',
};

const sampleGlobalScores: GlobalScoreEntry[] = [
  {
    scoreId: 'SCR-1',
    playerName: 'Camila',
    score: 21500,
    highScore: 21500,
    maxCombo: 42,
    levelReached: 5,
    victory: true,
    elapsedSec: 318,
    enemiesDefeated: 128,
    damageTaken: 1,
    petId: 'tucan',
    difficulty: 'hard',
    createdAt: '2026-11-30T15:00:00.000Z',
  },
  {
    scoreId: 'SCR-2',
    playerName: 'Mateo',
    score: 9800,
    highScore: 9800,
    maxCombo: 21,
    levelReached: 4,
    victory: false,
    elapsedSec: 195,
    enemiesDefeated: 61,
    damageTaken: 4,
    petId: 'carpincho',
    difficulty: 'easy',
    createdAt: '2026-11-30T13:10:00.000Z',
  },
];

test('HighScoreModal standalone mode renders local records with difficulty and tucan without global section', async () => {
  const { HighScoreModal } = await import('../components/HighScoreModal');

  const html = renderToStaticMarkup(
    React.createElement(HighScoreModal, {
      records: sampleLocalRecords,
      onResetRecords: () => {},
      onClose: () => {},
    })
  );

  assert.match(html, /data-testid="highscores-modal"/);
  assert.match(html, /data-testid="local-records-section"/);
  assert.match(html, /data-testid="records-leaderboard-list"/);
  assert.doesNotMatch(html, /data-testid="global-leaderboard-section"/);

  assert.match(html, /Récord Local/);
  assert.match(html, /Tucán Tucumano/);
  assert.match(html, /Difícil/);
  assert.match(html, /Fácil/);
  assert.match(html, /Normal/);
  assert.match(html, /Victoria/);
});

test('HighScoreModal connected mode renders Top Global alongside Local Record with difficulty and tucan', async () => {
  const { HighScoreModal } = await import('../components/HighScoreModal');

  const html = renderToStaticMarkup(
    React.createElement(HighScoreModal, {
      records: sampleLocalRecords,
      onResetRecords: () => {},
      onClose: () => {},
      globalScores: sampleGlobalScores,
      globalScoresLoading: false,
      globalScoresError: null,
      onRefreshGlobalScores: () => {},
    })
  );

  assert.match(html, /data-testid="global-leaderboard-section"/);
  assert.match(html, /data-testid="global-leaderboard-list"/);
  assert.match(html, /data-testid="local-records-section"/);
  assert.match(html, /data-testid="refresh-global-scores-btn"/);

  assert.match(html, /Top Global/);
  assert.match(html, /Camila/);
  assert.match(html, /Mateo/);
  assert.match(html, /Tucán Tucumano/);
  assert.match(html, /Carpincho Matero/);
  assert.match(html, /Niv\.5\/5/);
  assert.match(html, /Combo 42/);
  assert.match(html, /Difícil/);
  assert.match(html, /Fácil/);
  assert.match(html, /Victoria/);
});

test('HighScoreModal connected mode renders loading, error, and empty states cleanly', async () => {
  const { HighScoreModal } = await import('../components/HighScoreModal');

  const loadingHtml = renderToStaticMarkup(
    React.createElement(HighScoreModal, {
      records: sampleLocalRecords,
      onResetRecords: () => {},
      onClose: () => {},
      globalScores: [],
      globalScoresLoading: true,
      globalScoresError: null,
      onRefreshGlobalScores: () => {},
    })
  );
  assert.match(loadingHtml, /data-testid="global-scores-loading"/);

  const errorHtml = renderToStaticMarkup(
    React.createElement(HighScoreModal, {
      records: sampleLocalRecords,
      onResetRecords: () => {},
      onClose: () => {},
      globalScores: [],
      globalScoresLoading: false,
      globalScoresError: 'Error de conexión con el ranking',
      onRefreshGlobalScores: () => {},
    })
  );
  assert.match(errorHtml, /data-testid="global-scores-error"/);
  assert.match(errorHtml, /Error de conexión con el ranking/);

  const emptyHtml = renderToStaticMarkup(
    React.createElement(HighScoreModal, {
      records: sampleLocalRecords,
      onResetRecords: () => {},
      onClose: () => {},
      globalScores: [],
      globalScoresLoading: false,
      globalScoresError: null,
      onRefreshGlobalScores: () => {},
    })
  );
  assert.match(emptyHtml, /data-testid="global-scores-empty"/);
});

test('HighScoreModal handles malformed non-finite score payloads without throwing', async () => {
  const { HighScoreModal } = await import('../components/HighScoreModal');

  const malformedLocal = {
    ...sampleLocalRecords,
    bestScore: null as unknown as number,
    topRuns: [
      {
        ...sampleLocalRecords.topRuns[0],
        score: 'bad' as unknown as number,
      },
    ],
  };

  const malformedGlobal = [
    {
      ...sampleGlobalScores[0],
      score: null as unknown as number,
      elapsedSec: Number.NaN,
    },
  ];

  const html = renderToStaticMarkup(
    React.createElement(HighScoreModal, {
      records: malformedLocal,
      onResetRecords: () => {},
      onClose: () => {},
      globalScores: malformedGlobal,
      globalScoresLoading: false,
      globalScoresError: null,
      onRefreshGlobalScores: () => {},
    })
  );

  assert.match(html, /data-testid="global-leaderboard-list"/);
  assert.match(html, /data-testid="records-leaderboard-list"/);
  assert.match(html, /0s/);
});
