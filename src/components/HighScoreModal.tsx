import { useState } from 'react';
import { AlertCircle, Award, Globe, RefreshCw, RotateCcw, Trophy, X } from 'lucide-react';
import { getDifficultyProfile, sanitizeDifficulty } from '../game/difficulty';
import { PET_CATALOG } from '../game/gameConfig';
import type {
  DifficultyId,
  GlobalHighScoreState,
  GlobalScoreEntry,
  PetCatalogItem,
  PetId,
} from '../game/types';
import { PetEmblem } from './SpeciesIcons';

export interface HighScoreModalProps {
  records: GlobalHighScoreState;
  onResetRecords: () => void;
  onClose: () => void;
  globalScores?: GlobalScoreEntry[];
  globalScoresLoading?: boolean;
  globalScoresError?: string | null;
  onRefreshGlobalScores?: () => void;
}

function formatRunDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime()) || date.getTime() === 0) return '—';
  try {
    return date.toLocaleDateString('es-AR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

function resolvePetMeta(petId: PetId | string): PetCatalogItem {
  return PET_CATALOG.find((p) => p.id === petId) ?? PET_CATALOG[0];
}

function formatSafeScore(value: unknown): string {
  const safe = Number.isFinite(value) ? (value as number) : 0;
  return safe.toLocaleString('es-ES');
}

function DifficultyBadge({ difficulty }: { difficulty?: DifficultyId | string }) {
  const profile = getDifficultyProfile(sanitizeDifficulty(difficulty));
  return (
    <span
      data-testid="difficulty-badge"
      className="inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-bold leading-none whitespace-nowrap"
      style={{
        borderColor: `${profile.accentColor}55`,
        backgroundColor: `${profile.accentColor}1A`,
        color: profile.accentColor,
      }}
    >
      {profile.label}
    </span>
  );
}

export function HighScoreModal({
  records,
  onResetRecords,
  onClose,
  globalScores,
  globalScoresLoading,
  globalScoresError,
  onRefreshGlobalScores,
}: HighScoreModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const hasGlobalSection =
    globalScores !== undefined ||
    Boolean(globalScoresLoading) ||
    Boolean(globalScoresError) ||
    Boolean(onRefreshGlobalScores);

  const safeGlobalScores = Array.isArray(globalScores) ? globalScores : [];

  return (
    <div
      className="absolute inset-0 z-50 flex items-start sm:items-center justify-center overflow-y-auto bg-slate-950/80 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="highscores-modal-title"
      data-testid="highscores-modal"
    >
      <div
        className={`my-auto w-full ${
          hasGlobalSection ? 'max-w-3xl' : 'max-w-lg'
        } rounded-2xl bg-[#0D1726] border-2 border-[#050810] shadow-[0_8px_0_#050810] overflow-hidden text-slate-100`}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-800/90">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5 text-amber-400" />
            </div>
            <div className="min-w-0">
              <h2
                id="highscores-modal-title"
                className="text-base sm:text-lg font-display font-black text-white leading-tight truncate"
              >
                {hasGlobalSection ? 'Récords y Ranking Global' : 'Récord Local'}
              </h2>
              <p className="text-xs text-slate-400 truncate">
                {hasGlobalSection
                  ? 'Top global del servidor y tus mejores marcas locales'
                  : 'Guardados automáticamente en este navegador'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar tabla de récords"
            className="touch-manipulation w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-200 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5">
          <div className={hasGlobalSection ? 'grid grid-cols-1 md:grid-cols-2 gap-4 items-start' : 'space-y-4'}>
            {/* Connected Global Leaderboard Column */}
            {hasGlobalSection && (
              <section
                data-testid="global-leaderboard-section"
                className="space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-display font-bold text-sky-300">
                    <Globe className="w-4 h-4 text-sky-400 shrink-0" />
                    <span>Top Global</span>
                  </span>
                  {onRefreshGlobalScores && (
                    <button
                      type="button"
                      data-testid="refresh-global-scores-btn"
                      onClick={onRefreshGlobalScores}
                      disabled={Boolean(globalScoresLoading)}
                      className="touch-manipulation inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-60 text-slate-200 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                    >
                      <RefreshCw
                        className={`w-3 h-3 ${globalScoresLoading ? 'animate-spin' : ''}`}
                      />
                      <span>{globalScoresLoading ? 'Actualizando…' : 'Actualizar'}</span>
                    </button>
                  )}
                </div>

                {globalScoresLoading && safeGlobalScores.length === 0 ? (
                  <div
                    data-testid="global-scores-loading"
                    className="rounded-xl bg-[#08101C] border border-slate-800/90 px-4 py-8 text-center space-y-2"
                  >
                    <RefreshCw className="w-5 h-5 text-sky-400 animate-spin mx-auto" />
                    <p className="text-xs font-semibold text-slate-300">
                      Cargando ranking global…
                    </p>
                  </div>
                ) : globalScoresError ? (
                  <div
                    data-testid="global-scores-error"
                    className="rounded-xl bg-rose-950/40 border border-rose-500/40 px-4 py-4 text-center space-y-2"
                  >
                    <AlertCircle className="w-5 h-5 text-rose-400 mx-auto" />
                    <p className="text-xs font-semibold text-rose-200">
                      {globalScoresError}
                    </p>
                    {onRefreshGlobalScores && (
                      <button
                        type="button"
                        onClick={onRefreshGlobalScores}
                        className="touch-manipulation inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600/80 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Reintentar</span>
                      </button>
                    )}
                  </div>
                ) : safeGlobalScores.length === 0 ? (
                  <div
                    data-testid="global-scores-empty"
                    className="rounded-xl bg-[#08101C] border border-slate-800/90 px-4 py-6 text-center space-y-1"
                  >
                    <Trophy className="w-6 h-6 text-slate-500 mx-auto" />
                    <p className="text-sm font-semibold text-slate-200">
                      Todavía no hay puntajes globales registrados
                    </p>
                    <p className="text-xs text-slate-400">
                      Completá una partida para inaugurar el Top Global.
                    </p>
                  </div>
                ) : (
                  <div
                    data-testid="global-leaderboard-list"
                    className="rounded-xl bg-[#08101C] border border-slate-800/90 divide-y divide-slate-800/80 overflow-hidden"
                  >
                    {safeGlobalScores.map((entry, idx) => {
                      const petInfo = resolvePetMeta(entry.petId);
                      return (
                        <div
                          key={entry.scoreId || `${entry.playerName}-${idx}`}
                          className="flex items-center justify-between gap-2.5 px-3.5 py-2.5 text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-6 h-6 rounded-md font-mono font-black text-xs flex items-center justify-center shrink-0 ${
                                idx === 0
                                  ? 'bg-amber-400 text-slate-950'
                                  : idx === 1
                                  ? 'bg-slate-300 text-slate-950'
                                  : idx === 2
                                  ? 'bg-amber-700/80 text-white'
                                  : 'bg-slate-800 text-slate-300'
                              }`}
                            >
                              {idx + 1}
                            </span>
                            <PetEmblem petId={petInfo.id} size={20} />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-semibold text-slate-100 truncate max-w-[120px]">
                                  {entry.playerName}
                                </span>
                                <span className="font-display font-black text-sm tabular-nums text-white">
                                  {formatSafeScore(entry.score)}
                                </span>
                                <DifficultyBadge difficulty={entry.difficulty} />
                                {entry.victory && (
                                  <span className="text-[10px] font-bold text-emerald-400">
                                    · Victoria
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400 truncate">
                                {petInfo.name} · Niv.{entry.levelReached}/5 · Combo {entry.maxCombo}
                              </div>
                            </div>
                          </div>

                          <div className="text-right shrink-0 text-[11px] text-slate-400 tabular-nums">
                            <div>{Math.round(Number.isFinite(entry.elapsedSec) ? entry.elapsedSec : 0)}s</div>
                            <div className="text-[10px] text-slate-500">
                              {formatRunDate(entry.createdAt)}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* Local Records Column */}
            <section data-testid="local-records-section" className="space-y-4">
              {hasGlobalSection && (
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-display font-bold text-amber-300">
                    <Award className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Récord Local</span>
                  </span>
                </div>
              )}

              {/* Best Performance Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 rounded-xl bg-[#08101C] border border-amber-500/35 flex flex-col justify-between">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300 whitespace-nowrap">
                    Récord
                  </div>
                  <div
                    data-testid="records-best-score"
                    className="text-lg sm:text-xl font-display font-black tabular-nums text-white mt-1 leading-none"
                  >
                    {formatSafeScore(records.bestScore)}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#08101C] border border-slate-800 flex flex-col justify-between">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 whitespace-nowrap">
                    Combo Máx.
                  </div>
                  <div className="text-lg sm:text-xl font-display font-black tabular-nums text-cyan-300 mt-1 leading-none">
                    {records.bestCombo}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#08101C] border border-slate-800 flex flex-col justify-between">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 whitespace-nowrap">
                    Nivel Máx.
                  </div>
                  <div className="text-lg sm:text-xl font-display font-black tabular-nums text-emerald-400 mt-1 leading-none">
                    {records.highestLevel}/5
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#08101C] border border-slate-800 flex flex-col justify-between">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 whitespace-nowrap">
                    Victorias
                  </div>
                  <div className="text-lg sm:text-xl font-display font-black tabular-nums text-amber-300 mt-1 leading-none">
                    {records.totalVictories}
                  </div>
                </div>
              </div>

              {/* Top 5 Local Runs Leaderboard */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-display font-bold text-slate-200">
                    Mejores Partidas (Top 5)
                  </span>
                  <span className="text-slate-400 tabular-nums">
                    {records.totalRuns}{' '}
                    {records.totalRuns === 1 ? 'partida registrada' : 'partidas registradas'}
                  </span>
                </div>

                {records.topRuns.length === 0 ? (
                  <div
                    data-testid="records-empty-state"
                    className="rounded-xl bg-[#08101C] border border-slate-800/90 px-4 py-6 text-center space-y-1"
                  >
                    <Award className="w-6 h-6 text-slate-500 mx-auto" />
                    <p className="text-sm font-semibold text-slate-200">
                      Aún no hay partidas registradas
                    </p>
                    <p className="text-xs text-slate-400">
                      Completa o finaliza una misión para registrar tu mejor desempeño aquí.
                    </p>
                  </div>
                ) : (
                  <div
                    data-testid="records-leaderboard-list"
                    className="rounded-xl bg-[#08101C] border border-slate-800/90 divide-y divide-slate-800/80 overflow-hidden"
                  >
                    {records.topRuns.map((run, idx) => {
                      const petInfo = resolvePetMeta(run.petId);
                      return (
                        <div
                          key={run.id}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-6 h-6 rounded-md font-mono font-black text-xs flex items-center justify-center shrink-0 ${
                                idx === 0
                                  ? 'bg-amber-400 text-slate-950'
                                  : idx === 1
                                  ? 'bg-slate-300 text-slate-950'
                                  : idx === 2
                                  ? 'bg-amber-700/80 text-white'
                                  : 'bg-slate-800 text-slate-300'
                              }`}
                            >
                              {idx + 1}
                            </span>
                            <PetEmblem petId={petInfo.id} size={20} />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-display font-black text-sm tabular-nums text-white">
                                  {formatSafeScore(run.score)}
                                </span>
                                <DifficultyBadge difficulty={run.difficulty} />
                                {run.victory && (
                                  <span className="text-[10px] font-bold text-emerald-400">
                                    · Victoria
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400 truncate">
                                {petInfo.name} · Niv.{run.levelReached}/5 · Combo {run.maxCombo}
                              </div>
                            </div>
                          </div>

                          <div className="text-right shrink-0 text-[11px] text-slate-400 tabular-nums">
                            <div>{run.elapsedSec}s</div>
                            <div className="text-[10px] text-slate-500">{formatRunDate(run.achievedAt)}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 bg-[#09111E] border-t border-slate-800/90">
          {records.bestScore > 0 || records.topRuns.length > 0 ? (
            confirmReset ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-rose-300 font-semibold">¿Borrar todo?</span>
                <button
                  type="button"
                  data-testid="confirm-reset-records-btn"
                  onClick={() => {
                    onResetRecords();
                    setConfirmReset(false);
                  }}
                  className="touch-manipulation px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  Confirmar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="touch-manipulation px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                type="button"
                data-testid="reset-records-btn"
                onClick={() => setConfirmReset(true)}
                className="touch-manipulation inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reiniciar Récords</span>
              </button>
            )
          ) : (
            <div />
          )}

          <button
            type="button"
            onClick={onClose}
            className="touch-manipulation px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-display font-bold border border-slate-700 cursor-pointer whitespace-nowrap"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
