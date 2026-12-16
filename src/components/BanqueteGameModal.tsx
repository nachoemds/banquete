// src/components/BanqueteGameModal.tsx
import React, { useState, useEffect, useMemo } from 'react';
import {
  Trophy,
  Flame,
  Ticket,
  Sparkles,
  Check,
  X,
  Eye,
  Play,
  Lock,
  Music,
  Share2,
  Search,
} from 'lucide-react';
import { LaRengaSong } from '../data/laRengaSongs';
import { BanqueteScoreResult } from '../utils/banqueteScoring';
import {
  STAGE_UNLOCKABLES,
  GUEST_MUSICIANS_BY_SCORE,
  evaluateGuestUnlockStatus,
  evaluateStageEffectUnlock,
  GuestMusicianId,
  GameProgressState,
  StageUnlockableId,
  CollectibleTicket,
} from '../data/banqueteGameData';
import { CommunityBanqueteRecord } from '../utils/supabaseClient';
import { rockAudio } from '../utils/rockAudioEngine';

export type GameTab = 'camarin' | 'ranking';

interface BanqueteGameModalProps {
  isOpen: boolean;
  initialTab?: GameTab;
  onClose: () => void;
  setlist: LaRengaSong[];
  playerScore: BanqueteScoreResult;
  gameProgress: GameProgressState;
  communityBanquetes: CommunityBanqueteRecord[];
  onToggleStageUnlockable: (id: StageUnlockableId) => void;
  onSelectGuestMusician: (guestId: GuestMusicianId) => void;
  onRegisterLeaderboardBanquete: (
    banqueteName: string,
    authorName: string
  ) => CollectibleTicket;
  onLoadSetlistToBeach: (songIds: string[]) => void;
  onFocusStage3D: () => void;
  onOpenBuilder: () => void;
  onOpenShare: () => void;
  onRefreshRanking?: () => void;
}

const DECORATIVE_EFFECT_IDS: StageUnlockableId[] = [
  'stage_fire',
  'stadium_lasers',
  'golden_pyro',
];

export const BanqueteGameModal: React.FC<BanqueteGameModalProps> = ({
  isOpen,
  initialTab = 'camarin',
  onClose,
  setlist,
  playerScore,
  gameProgress,
  communityBanquetes,
  onToggleStageUnlockable,
  onSelectGuestMusician,
  onRegisterLeaderboardBanquete,
  onLoadSetlistToBeach,
  onFocusStage3D,
  onOpenBuilder,
  onOpenShare,
  onRefreshRanking,
}) => {
  const [activeTab, setActiveTab] = useState<GameTab>(initialTab);
  const [authorSearch, setAuthorSearch] = useState<string>('');
  const [customBanqueteName, setCustomBanqueteName] = useState<string>(
    gameProgress.banqueteTitle || 'Mi Banquete en Necochea'
  );
  const [customAuthorName, setCustomAuthorName] = useState<string>(
    gameProgress.playerAlias || 'Renguero'
  );
  const [justPublished, setJustPublished] = useState<boolean>(false);
  const [highlightedTicket, setHighlightedTicket] = useState<CollectibleTicket | null>(
    () => gameProgress.tickets[0] || null
  );

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setJustPublished(false);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (isOpen && activeTab === 'ranking' && onRefreshRanking) {
      onRefreshRanking();
    }
  }, [isOpen, activeTab, onRefreshRanking]);

  useEffect(() => {
    setCustomBanqueteName(gameProgress.banqueteTitle || 'Mi Banquete en Necochea');
    setCustomAuthorName(gameProgress.playerAlias || 'Renguero');
  }, [gameProgress.banqueteTitle, gameProgress.playerAlias]);

  const unlockedGuestsCount = useMemo(
    () =>
      GUEST_MUSICIANS_BY_SCORE.filter(
        (g) => evaluateGuestUnlockStatus(g.id, setlist).unlocked
      ).length,
    [setlist]
  );

  const isGuestOnStage = gameProgress.enabledStageIds.includes('guest_musician');

  const mergedRanking = useMemo(() => {
    const map = new Map<
      string,
      {
        id: string;
        banqueteName: string;
        author: string;
        totalScore: number;
        openerTitle: string;
        closerTitle: string;
        dateLabel: string;
        isPlayer?: boolean;
        songIds?: string[];
      }
    >();

    const makeDedupKey = (item: {
      author: string;
      banqueteName: string;
      totalScore: number;
      openerTitle: string;
      closerTitle: string;
    }) =>
      [
        item.author.trim().toLowerCase(),
        item.banqueteName.trim().toLowerCase(),
        Math.round(item.totalScore),
        item.openerTitle.trim().toLowerCase(),
        item.closerTitle.trim().toLowerCase(),
      ].join('|');

    communityBanquetes.forEach((c) => {
      const key = makeDedupKey(c);
      if (!map.has(key)) {
        map.set(key, {
          id: c.id,
          banqueteName: c.banqueteName,
          author: c.author,
          totalScore: c.totalScore,
          openerTitle: c.openerTitle,
          closerTitle: c.closerTitle,
          dateLabel: c.dateLabel,
          isPlayer: c.isPlayer,
          songIds: c.songIds,
        });
      }
    });

    gameProgress.leaderboard.forEach((l) => {
      const key = makeDedupKey(l);
      if (!map.has(key)) {
        map.set(key, {
          id: l.id,
          banqueteName: l.banqueteName,
          author: l.author,
          totalScore: l.totalScore,
          openerTitle: l.openerTitle,
          closerTitle: l.closerTitle,
          dateLabel: l.dateLabel,
          isPlayer: l.isPlayer,
        });
      }
    });

    return Array.from(map.values())
      .sort((a, b) => b.totalScore - a.totalScore)
      .map((entry, idx) => ({
        ...entry,
        rank: idx + 1,
      }));
  }, [communityBanquetes, gameProgress.leaderboard]);

  const filteredRanking = useMemo(() => {
    const normalize = (value: string) =>
      value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
    const q = normalize(authorSearch);
    if (!q) return mergedRanking;
    return mergedRanking.filter((entry) => normalize(entry.author).includes(q));
  }, [mergedRanking, authorSearch]);

  if (!isOpen) return null;

  const previewTicket: CollectibleTicket = highlightedTicket || {
    id: 'preview',
    serialNumber: 'BNQ-2026',
    title: customBanqueteName.trim() || 'Mi Banquete en Necochea',
    subtitle: `De ${customAuthorName.trim() || 'Renguero'} · ${setlist.length}/36 temas`,
    venue: 'Playa de Necochea · Escenario Principal',
    dateIssued: 'Temporada 2026',
    score: playerScore.totalScore,
    mode: 'setlist',
    openerTitle: setlist[0]?.title || 'Sin apertura',
    closerTitle: setlist[setlist.length - 1]?.title || 'Sin cierre',
    stampText: playerScore.rankTitle.toUpperCase(),
    badgesEarned: playerScore.badges,
  };

  const handlePublishTicket = () => {
    const ticket = onRegisterLeaderboardBanquete(
      customBanqueteName.trim() || 'Mi Banquete en Necochea',
      customAuthorName.trim() || 'Renguero'
    );
    setHighlightedTicket(ticket);
    setJustPublished(true);
    rockAudio.playCrowdRoar();
    window.setTimeout(() => setJustPublished(false), 3000);
  };

  return (
    <div
      className="fixed inset-0 z-30 bg-black/80 flex items-center justify-center p-2.5 sm:p-4 select-none"
      role="dialog"
      aria-modal="true"
    >
      <div className="sketch-panel rounded w-full max-w-5xl max-h-[92dvh] flex flex-col overflow-hidden border-2 border-[#4a382d]">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 bg-[#191310] border-b border-[#3a2c24] shrink-0">
          <div className="min-w-0">
            <h2 className="text-xl sm:text-2xl font-rock tracking-wide text-[#f5efe2] truncate">
              {activeTab === 'camarin'
                ? 'Camarín'
                : 'Ranking y mi entrada'}
            </h2>
            <p className="text-[11px] sm:text-xs text-[#a89984] font-mono tabular-nums">
              Tu lista: <strong className="text-[#ef4444]">{setlist.length}/36</strong> temas ·{' '}
              <strong className="text-[#f59e0b]">
                {playerScore.totalScore.toLocaleString('es-AR')} PTS
              </strong>{' '}
              · {unlockedGuestsCount}/5 invitados
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#a89984] hover:text-white rounded cursor-pointer shrink-0"
            aria-label="Cerrar ventana"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 2 Clean Tabs */}
        <div className="grid grid-cols-2 bg-[#110d0b] border-b border-[#2e231d] shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('camarin')}
            className={`px-2.5 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 sm:gap-2 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'camarin'
                ? 'bg-[#221713] text-[#f59e0b] border-[#ef4444]'
                : 'text-[#a89984] border-transparent hover:text-[#f5efe2]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>
              Camarín ({unlockedGuestsCount}/5<span className="hidden sm:inline"> invitados</span>)
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('ranking')}
            className={`px-2.5 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 sm:gap-2 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'ranking'
                ? 'bg-[#221713] text-[#f59e0b] border-[#ef4444]'
                : 'text-[#a89984] border-transparent hover:text-[#f5efe2]'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>
              Ranking<span className="hidden sm:inline"> y mi entrada</span>
            </span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-6 bg-[#130e0c]">
          {/* ============================================================== */}
          {/* TAB 1: CAMARÍN LIMPIO (5 INVITADOS + 3 EFECTOS DEL ESCENARIO)  */}
          {/* ============================================================== */}
          {activeTab === 'camarin' && (
            <>
              {/* Invitados Section */}
              <section className="space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-rock tracking-wide text-[#f5efe2]">
                      Invitados al escenario
                    </h3>
                    <p className="text-xs text-[#a89984]">
                      Se destraban sumando temas:{' '}
                      <span className="text-[#f59e0b] font-mono">
                        6 · 12 · 18 · 26 · 36
                      </span>
                      . Elegí quién sube a zapar con Chizzo, Tete y Tanque (uno a la vez).
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleStageUnlockable('guest_musician')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded border cursor-pointer transition-colors ${
                        isGuestOnStage
                          ? 'bg-[#291811] text-[#f59e0b] border-[#f59e0b]'
                          : 'bg-[#1a1411] text-[#a89984] border-[#3a2c24] hover:text-white'
                      }`}
                    >
                      {isGuestOnStage ? '★ En escena' : 'Sin invitado'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onFocusStage3D();
                        onClose();
                      }}
                      className="px-3 py-1.5 text-xs font-semibold bg-[#241b17] hover:bg-[#332721] text-[#f5efe2] border border-[#544034] rounded flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#f59e0b]" />
                      <span>Ver escenario</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  {GUEST_MUSICIANS_BY_SCORE.map((guest) => {
                    const status = evaluateGuestUnlockStatus(guest.id, setlist);
                    const isUnlocked = status.unlocked;
                    const isSelected =
                      gameProgress.selectedGuestId === guest.id && isGuestOnStage;
                    const progressPct = Math.min(
                      100,
                      Math.round((setlist.length / guest.requiredSongs) * 100)
                    );

                    return (
                      <div
                        key={guest.id}
                        className={`rounded p-3 border-2 flex flex-col justify-between gap-2.5 transition-colors ${
                          isSelected
                            ? 'bg-[#281711] border-[#f59e0b]'
                            : isUnlocked
                            ? 'bg-[#191310] border-[#423228]'
                            : 'bg-[#110d0b] border-[#261d19]'
                        }`}
                      >
                        {/* Top status */}
                        <div className="flex items-center justify-between gap-1 text-[10px] font-mono">
                          <span className="text-[#a89984]">
                            {guest.requiredSongs} TEMAS
                          </span>
                          {isSelected ? (
                            <span className="px-1.5 py-0.5 rounded bg-[#f59e0b] text-[#140e0b] font-bold">
                              EN TABLAS
                            </span>
                          ) : isUnlocked ? (
                            <span className="text-[#4ade80] font-bold flex items-center gap-0.5">
                              <Check className="w-3 h-3" /> LISTO
                            </span>
                          ) : (
                            <span className="text-[#8c7c68] flex items-center gap-0.5">
                              <Lock className="w-3 h-3" /> {setlist.length}/{guest.requiredSongs}
                            </span>
                          )}
                        </div>

                        {/* Cutout Image */}
                        <div className="h-32 sm:h-36 rounded bg-[#0c0908] border border-[#2e231d] flex items-end justify-center p-2 overflow-hidden">
                          <img
                            src={guest.assetUrl}
                            alt={guest.name}
                            className={`h-full w-auto object-contain object-bottom transition-all ${
                              isUnlocked
                                ? 'opacity-100'
                                : 'opacity-35 grayscale contrast-125'
                            }`}
                          />
                        </div>

                        {/* Info */}
                        <div className="space-y-0.5">
                          <h4 className="text-sm font-rock tracking-wide text-[#f5efe2] truncate">
                            {guest.nickname}
                          </h4>
                          <p className="text-[11px] text-[#a89984] truncate">
                            {guest.bandOrigin}
                          </p>
                        </div>

                        {/* Progress bar when locked */}
                        {!isUnlocked && (
                          <div className="space-y-1">
                            <div className="h-1.5 bg-[#1d1613] rounded overflow-hidden border border-[#2e231d]">
                              <div
                                className="h-full bg-[#b91c1c]"
                                style={{ width: `${progressPct}%` }}
                              />
                            </div>
                            <p className="text-[10px] text-[#9c8c79] font-mono">
                              {status.progressText}
                            </p>
                          </div>
                        )}

                        {/* Action Button */}
                        {isUnlocked ? (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectGuestMusician(guest.id);
                              rockAudio.playCrowdRoar();
                            }}
                            className={`w-full py-2 text-xs font-bold rounded transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[#f59e0b] text-[#140e0b]'
                                : 'bg-[#b91c1c] hover:bg-[#dc2626] text-white'
                            }`}
                          >
                            {isSelected ? '★ En el Escenario' : 'Subir al Escenario'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenBuilder();
                            }}
                            className="w-full py-1.5 text-[11px] font-semibold bg-[#1c1512] hover:bg-[#2a201b] text-[#d6c9b8] border border-[#3a2c24] rounded flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Music className="w-3 h-3 text-[#ef4444]" />
                            <span>Sumar temas</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Stage Effects Section */}
              <section className="space-y-3 pt-4 border-t border-[#2e231d]">
                <div>
                  <h3 className="text-lg font-rock tracking-wide text-[#f5efe2]">
                    Efectos del escenario
                  </h3>
                  <p className="text-xs text-[#a89984]">
                    Se destraban al llegar a 10, 20 y 30 temas en tu lista.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {DECORATIVE_EFFECT_IDS.map((fxId) => {
                    const meta = STAGE_UNLOCKABLES.find((u) => u.id === fxId);
                    if (!meta) return null;
                    const fxStatus = evaluateStageEffectUnlock(fxId, setlist.length);
                    const isEnabled = gameProgress.enabledStageIds.includes(fxId);
                    const pct = Math.min(
                      100,
                      Math.round((setlist.length / fxStatus.requiredSongs) * 100)
                    );

                    return (
                      <div
                        key={fxId}
                        className={`rounded p-4 border flex flex-col justify-between gap-3 ${
                          isEnabled && fxStatus.unlocked
                            ? 'bg-[#261712] border-[#f59e0b]'
                            : fxStatus.unlocked
                            ? 'bg-[#191310] border-[#3d2e25]'
                            : 'bg-[#100c0a] border-[#261d19]'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-rock tracking-wide text-[#f5efe2]">
                              {meta.name}
                            </span>
                            <span className="text-[10px] font-mono text-[#f59e0b] shrink-0">
                              {fxStatus.requiredSongs} TEMAS
                            </span>
                          </div>
                          <p className="text-xs text-[#a89984] leading-relaxed">
                            {meta.subtitle}
                          </p>
                        </div>

                        {fxStatus.unlocked ? (
                          <button
                            type="button"
                            onClick={() => onToggleStageUnlockable(fxId)}
                            className={`w-full py-2 text-xs font-bold rounded border flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                              isEnabled
                                ? 'bg-[#b91c1c] hover:bg-[#dc2626] text-white border-[#f59e0b]/50'
                                : 'bg-[#241b17] hover:bg-[#332721] text-[#d6c9b8] border-[#4a382d]'
                            }`}
                          >
                            <Flame className="w-3.5 h-3.5" />
                            <span>{isEnabled ? 'Prendido (Apagar)' : 'Prender'}</span>
                          </button>
                        ) : (
                          <div className="space-y-1.5">
                            <div className="h-1.5 bg-[#1d1613] rounded overflow-hidden border border-[#2e231d]">
                              <div
                                className="h-full bg-[#b91c1c]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <div className="flex items-center justify-between text-[11px] font-mono text-[#8c7c68]">
                              <span className="flex items-center gap-1">
                                <Lock className="w-3 h-3" /> {fxStatus.progressText}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {/* ============================================================== */}
          {/* TAB 2: MI ENTRADA + RANKING MUNDIAL                            */}
          {/* ============================================================== */}
          {activeTab === 'ranking' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left: Collectible Ticket + Publish Form */}
              <div className="lg:col-span-5 space-y-4">
                {/* Illustrated Ticket Card */}
                <div className="rounded p-4 bg-[#f2e5cb] text-[#1a1410] border-2 border-[#0e0a08] shadow-xl space-y-3">
                  <div className="flex items-center justify-between border-b-2 border-dashed border-[#6b563c] pb-2">
                    <span className="text-[11px] font-mono font-bold tracking-wider uppercase text-[#7c2d12]">
                      ENTRADA · EL BANQUETE
                    </span>
                    <span className="text-[11px] font-mono font-bold text-[#1a1410]">
                      #{previewTicket.serialNumber}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-xl font-rock tracking-wide text-[#140e0b] leading-tight">
                      {previewTicket.title}
                    </h3>
                    <p className="text-xs font-semibold text-[#574531] mt-0.5">
                      {previewTicket.subtitle}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] bg-[#e6d5b4] p-2.5 rounded border border-[#9e8462]">
                    <div>
                      <span className="block text-[10px] font-mono uppercase text-[#6b563c]">
                        Apertura (#01)
                      </span>
                      <strong className="text-[#140e0b] truncate block">
                        {previewTicket.openerTitle}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[10px] font-mono uppercase text-[#6b563c]">
                        Cierre (#36)
                      </span>
                      <strong className="text-[#140e0b] truncate block">
                        {previewTicket.closerTitle}
                      </strong>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#991b1b] text-[#fef3c7] rounded">
                      {previewTicket.stampText}
                    </span>
                    <span className="text-lg font-mono font-extrabold text-[#991b1b]">
                      {previewTicket.score.toLocaleString('es-AR')} PTS
                    </span>
                  </div>
                </div>

                {/* Quick Publish Controls */}
                <div className="sketch-card rounded p-4 border border-[#3a2c24] bg-[#191310] space-y-3">
                  <div className="text-xs font-semibold text-[#f5efe2]">
                    Guardá tu entrada y sumate al Ranking
                  </div>

                  <div className="space-y-2">
                    <input
                      type="text"
                      value={customBanqueteName}
                      onChange={(e) => setCustomBanqueteName(e.target.value)}
                      placeholder="Nombre de tu Banquete"
                      maxLength={50}
                      className="w-full px-3 py-2 text-base sm:text-xs bg-[#0d0a09] border border-[#3a2c24] rounded text-[#f5efe2] focus:outline-none focus:border-[#f59e0b]"
                    />
                    <input
                      type="text"
                      value={customAuthorName}
                      onChange={(e) => setCustomAuthorName(e.target.value)}
                      placeholder="Tu nombre o apodo (ej. Tete)"
                      maxLength={36}
                      className="w-full px-3 py-2 text-base sm:text-xs bg-[#0d0a09] border border-[#3a2c24] rounded text-[#f5efe2] focus:outline-none focus:border-[#f59e0b]"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <button
                      type="button"
                      onClick={handlePublishTicket}
                      className="flex-1 py-2.5 px-3 text-xs font-bold bg-[#b91c1c] hover:bg-[#dc2626] text-white rounded flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Ticket className="w-4 h-4" />
                      <span>
                        {justPublished
                          ? '¡Subido al Ranking!'
                          : 'Guardar y publicar'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenShare();
                      }}
                      className="py-2.5 px-3 text-xs font-semibold bg-[#241b17] hover:bg-[#332721] text-[#f59e0b] border border-[#f59e0b]/40 rounded flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Compartir</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Right: Unified Ranking List with Username Search & Scroll */}
              <div className="lg:col-span-7 flex flex-col gap-3 min-h-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-rock tracking-wide text-[#f5efe2]">
                      Ranking del Banquete
                    </h3>
                    <p className="text-xs text-[#a89984]">
                      Todas las listas creadas por la gente. Tocá Play en cualquiera para cargarla en la playa.
                    </p>
                  </div>
                  <span className="px-2 py-0.5 text-[11px] font-mono tabular-nums rounded bg-[#1d1511] border border-[#3a2c24] text-[#f59e0b] shrink-0">
                    {authorSearch.trim()
                      ? `${filteredRanking.length} de ${mergedRanking.length}`
                      : `${mergedRanking.length} listas`}
                  </span>
                </div>

                {/* Username Search Filter */}
                <div className="relative">
                  <Search className="w-4 h-4 text-[#8c7c68] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={authorSearch}
                    onChange={(e) => setAuthorSearch(e.target.value)}
                    placeholder="Buscar por nombre de usuario..."
                    aria-label="Buscar por nombre de usuario"
                    className="w-full pl-9 pr-9 py-2 text-base sm:text-xs bg-[#0d0a09] border border-[#3a2c24] rounded text-[#f5efe2] placeholder-[#7c6d5c] focus:outline-none focus:border-[#f59e0b]"
                  />
                  {authorSearch && (
                    <button
                      type="button"
                      onClick={() => setAuthorSearch('')}
                      aria-label="Limpiar búsqueda"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8c7c68] hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Scrollable Unified Lists Container */}
                <div className="max-h-[400px] sm:max-h-[450px] overflow-y-auto pr-1.5 space-y-2">
                  {filteredRanking.length === 0 ? (
                    <div className="rounded p-6 border border-dashed border-[#3a2c24] bg-[#16110e] text-center space-y-2">
                      <p className="text-xs text-[#c5b8a5]">
                        No encontramos listas del usuario{' '}
                        <strong className="text-[#f59e0b]">
                          &ldquo;{authorSearch.trim()}&rdquo;
                        </strong>
                        .
                      </p>
                      <button
                        type="button"
                        onClick={() => setAuthorSearch('')}
                        className="px-3 py-1 text-xs font-semibold bg-[#241b17] hover:bg-[#332721] text-[#f5efe2] border border-[#4a382d] rounded cursor-pointer"
                      >
                        Ver todas las listas
                      </button>
                    </div>
                  ) : (
                    filteredRanking.map((entry) => (
                      <div
                        key={`${entry.id}-${entry.rank}`}
                        className={`rounded p-3 border flex items-center justify-between gap-3 ${
                          entry.isPlayer
                            ? 'bg-[#261812] border-[#f59e0b]'
                            : 'bg-[#191310] border-[#2e231d]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`min-w-[28px] h-7 px-1 rounded flex items-center justify-center text-xs font-mono font-bold shrink-0 ${
                              entry.rank === 1
                                ? 'bg-[#f59e0b] text-[#140e0b]'
                                : entry.rank === 2
                                ? 'bg-[#d6c9b8] text-[#140e0b]'
                                : entry.rank === 3
                                ? 'bg-[#b45309] text-white'
                                : 'bg-[#241b17] text-[#a89984]'
                            }`}
                          >
                            #{entry.rank}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-bold text-[#f5efe2] truncate">
                              {entry.banqueteName}
                            </div>
                            <div className="text-[11px] text-[#a89984] truncate">
                              Por <span className="text-[#d6c9b8] font-medium">{entry.author}</span> ·{' '}
                              {entry.openerTitle} → {entry.closerTitle}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs sm:text-sm font-mono font-bold text-[#f59e0b] tabular-nums">
                            {entry.totalScore.toLocaleString('es-AR')} pts
                          </span>
                          {entry.songIds && entry.songIds.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                onLoadSetlistToBeach(entry.songIds!);
                                onClose();
                              }}
                              title="Cargar esta lista en la playa"
                              className="p-1.5 rounded bg-[#241b17] hover:bg-[#b91c1c] text-[#f5efe2] border border-[#3a2c24] cursor-pointer transition-colors"
                            >
                              <Play className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
