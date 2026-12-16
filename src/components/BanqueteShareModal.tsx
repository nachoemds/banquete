// src/components/BanqueteShareModal.tsx
import React, { useState, useEffect, useRef } from 'react';
import {
  Share2,
  Download,
  Copy,
  Check,
  MessageCircle,
  Globe,
  Sparkles,
  User,
  ExternalLink,
  X,
} from 'lucide-react';
import { LaRengaSong } from '../data/laRengaSongs';
import { BanqueteScoreResult } from '../utils/banqueteScoring';
import {
  GuestMusicianTier,
  NECOCHEA_TICKETS_OFFICIAL_URL,
} from '../data/banqueteGameData';
import { encodeShareBanqueteUrl } from '../utils/supabaseClient';

interface BanqueteShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  setlist: LaRengaSong[];
  scoreResult: BanqueteScoreResult;
  playerAlias: string;
  banqueteTitle: string;
  activeGuestTier: GuestMusicianTier;
  onSaveProfile: (alias: string, title: string) => void;
  onPublishToGlobalRanking: (
    banqueteName: string,
    authorName: string
  ) => Promise<{
    savedToSupabase: boolean;
    rateLimitedSeconds?: number;
    duplicateBlocked?: boolean;
  }>;
}

export const BanqueteShareModal: React.FC<BanqueteShareModalProps> = ({
  isOpen,
  onClose,
  setlist,
  scoreResult,
  playerAlias,
  banqueteTitle,
  activeGuestTier,
  onSaveProfile,
  onPublishToGlobalRanking,
}) => {
  const [aliasInput, setAliasInput] = useState<string>(playerAlias);
  const [titleInput, setTitleInput] = useState<string>(banqueteTitle);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [publishing, setPublishing] = useState<boolean>(false);
  const [publishedStatus, setPublishedStatus] = useState<{
    type: 'success' | 'warning';
    text: string;
  } | null>(null);
  const [flyerDataUrl, setFlyerDataUrl] = useState<string>('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ticketImgRef = useRef<HTMLImageElement | null>(null);
  const [ticketImgLoaded, setTicketImgLoaded] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen || ticketImgRef.current) return;
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      ticketImgRef.current = img;
      setTicketImgLoaded(true);
    };
    img.src = '/assets/ticket-banquete.webp';
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  useEffect(() => {
    setAliasInput(playerAlias);
    setTitleInput(banqueteTitle);
  }, [playerAlias, banqueteTitle, isOpen]);

  const shareUrl = encodeShareBanqueteUrl({
    author: aliasInput.trim() || 'Renguero',
    title: titleInput.trim() || 'Mi Banquete en Necochea',
    score: scoreResult.totalScore,
    songIds: setlist.map((s) => s.id),
  });

  const shareMessage = `Armé mi Banquete de La Renga en Necochea: "${
    titleInput.trim() || 'Mi Banquete'
  }" (${scoreResult.totalScore.toLocaleString('es-AR')} pts · ${
    setlist.length
  } temas). Entrá a escuchar mi lista y armá la tuya:`;

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `${shareMessage}\n${shareUrl}`
  )}`;

  const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    shareMessage
  )}&url=${encodeURIComponent(shareUrl)}`;

  // Generate 1080x1920 lightweight Story Ticket JPEG on Canvas using the official ticket artwork
  useEffect(() => {
    if (!isOpen || !ticketImgLoaded || !ticketImgRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;

    const renderTicket = () => {
      if (cancelled || !ticketImgRef.current) return;

      const W = 1080;
      const H = 1920;
      canvas.width = W;
      canvas.height = H;

      // Helper: fit text within maxWidth with ellipsis
      const fitEllipsis = (text: string, maxWidth: number): string => {
        if (ctx.measureText(text).width <= maxWidth) return text;
        let trimmed = text;
        while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
          trimmed = trimmed.slice(0, -1);
        }
        return `${trimmed.trimEnd()}…`;
      };

      // Helper: shrink font size until text fits maxWidth
      const fitFontSize = (
        text: string,
        maxWidth: number,
        maxSize: number,
        minSize: number,
        weight: string,
        family: string
      ): number => {
        let size = maxSize;
        while (size > minSize) {
          ctx.font = `${weight} ${size}px ${family}`;
          if (ctx.measureText(text).width <= maxWidth) break;
          size -= 1;
        }
        return size;
      };

      // 1. Draw base compressed ticket artwork (1080x1920)
      ctx.drawImage(ticketImgRef.current, 0, 0, W, H);

      // Safe dark interior of the top stub ("talonario"):
      // Clean vertical hierarchy matching the designer mockup (y=58..296, x=116..670)
      const stubLeft = 118;
      const stubRight = 668;
      const stubMaxW = stubRight - stubLeft;

      const cleanAuthor = (aliasInput.trim() || 'Renguero').toUpperCase();
      const cleanPlaylist = (titleInput.trim() || 'Mi Banquete en Necochea').toUpperCase();
      const scoreText = `${scoreResult.totalScore.toLocaleString('es-AR')} PTS`;
      const metaSubText = `${setlist.length} TEMAS`;

      ctx.textBaseline = 'alphabetic';

      // 2. Top Stub — Label + User Name
      ctx.textAlign = 'left';
      ctx.fillStyle = '#8fa8a1';
      ctx.font = '700 17px "JetBrains Mono", monospace';
      ctx.fillText('BANQUETE DE', stubLeft, 76);

      const authorSize = fitFontSize(
        cleanAuthor,
        stubMaxW - 35,
        38,
        22,
        '800',
        '"Plus Jakarta Sans", sans-serif'
      );
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${authorSize}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(fitEllipsis(cleanAuthor, stubMaxW - 35), stubLeft, 118);

      // 3. Top Stub — Playlist Name (prominent antique gold)
      const playlistSize = fitFontSize(
        cleanPlaylist,
        stubMaxW,
        44,
        24,
        '400',
        '"Germania One", Georgia, serif'
      );
      ctx.fillStyle = '#e8cc84';
      ctx.font = `400 ${playlistSize}px "Germania One", Georgia, serif`;
      ctx.fillText(fitEllipsis(cleanPlaylist, stubMaxW), stubLeft, 166);

      // 4. Subtle antique-gold hairline divider
      const divGrad = ctx.createLinearGradient(stubLeft - 6, 0, stubRight + 10, 0);
      divGrad.addColorStop(0, 'rgba(216, 185, 110, 0.14)');
      divGrad.addColorStop(0.15, 'rgba(216, 185, 110, 0.5)');
      divGrad.addColorStop(0.85, 'rgba(216, 185, 110, 0.42)');
      divGrad.addColorStop(1, 'rgba(216, 185, 110, 0.06)');
      ctx.strokeStyle = divGrad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(stubLeft - 4, 184);
      ctx.lineTo(stubRight + 8, 184);
      ctx.stroke();

      // 5. Top Stub — Score Badge below the divider (slightly smaller than titles, crisp & bold)
      ctx.font = '700 32px "JetBrains Mono", monospace';
      const scoreW = ctx.measureText(scoreText).width;
      ctx.font = '700 19px "JetBrains Mono", monospace';
      const metaW = ctx.measureText(metaSubText).width;
      const badgeW = Math.max(216, Math.max(scoreW, metaW) + 46);
      const badgeH = 78;
      const badgeX = stubLeft;
      const badgeY = 208;

      ctx.fillStyle = 'rgba(18, 45, 40, 0.78)';
      ctx.strokeStyle = 'rgba(216, 185, 110, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 11);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#e8cc84';
      ctx.font = '700 32px "JetBrains Mono", monospace';
      ctx.fillText(scoreText, badgeX + badgeW / 2, badgeY + 40);

      ctx.fillStyle = '#7cdbb6';
      ctx.font = '700 19px "JetBrains Mono", monospace';
      ctx.fillText(metaSubText, badgeX + badgeW / 2, badgeY + 66);

      // 6. Tracklist Panel over the artwork (between La Renga logo & date banner)
      // Semi-transparent dark backdrop for high contrast while showing the illustration underneath
      const displayedSongs = setlist.slice(0, 36);
      const count = displayedSongs.length;

      if (count > 0) {
        const panelX = 76;
        const panelW = W - panelX * 2; // 928px centered
        const panelY = 1006;
        const panelH = 374; // ends at y=1380, clear of "SÁBADO 30 ENERO 2027"
        const padX = 24;
        const padY = 18;

        // Semi-transparent dark teal-obsidian panel with subtle gold edge
        ctx.save();
        ctx.fillStyle = 'rgba(7, 15, 17, 0.83)';
        ctx.strokeStyle = 'rgba(216, 185, 110, 0.22)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(panelX, panelY, panelW, panelH, 14);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        const cols = count <= 18 ? 2 : 3;
        const rowsPerCol = Math.ceil(count / cols);
        const colGap = cols === 2 ? 28 : 18;
        const innerW = panelW - padX * 2;
        const innerH = panelH - padY * 2;
        const colW = (innerW - colGap * (cols - 1)) / cols;

        const maxRowH = cols === 2 ? 36 : 28.2;
        const rowH = Math.min(maxRowH, innerH / Math.max(rowsPerCol, 1));
        const totalBlockH = rowH * rowsPerCol;
        const startY = panelY + padY + (innerH - totalBlockH) / 2;

        const numFontSize = cols === 2 ? 19 : 16.5;
        const titleFontSize = cols === 2 ? 21.5 : 18.5;
        const numOffset = cols === 2 ? 38 : 33;

        displayedSongs.forEach((song, idx) => {
          const col = Math.floor(idx / rowsPerCol);
          const row = idx % rowsPerCol;
          const x = panelX + padX + col * (colW + colGap);
          const y = startY + row * rowH + titleFontSize + (rowH - titleFontSize) * 0.22;

          const isHighlight = idx === 0 || idx === count - 1;

          ctx.textAlign = 'left';
          ctx.fillStyle = isHighlight ? '#e8cc84' : '#6fb9a1';
          ctx.font = `700 ${numFontSize}px "JetBrains Mono", monospace`;
          ctx.fillText(String(idx + 1).padStart(2, '0'), x, y);

          ctx.fillStyle = isHighlight ? '#f6e4b2' : '#f2ede2';
          ctx.font = `700 ${titleFontSize}px "Plus Jakarta Sans", sans-serif`;
          const maxTitleW = colW - numOffset - 2;
          ctx.fillText(fitEllipsis(song.title, maxTitleW), x + numOffset, y);
        });
      }

      // Export as lightweight JPEG (~260-340 KB instead of ~4 MB PNG)
      setFlyerDataUrl(canvas.toDataURL('image/jpeg', 0.86));
    };

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(renderTicket);
    } else {
      renderTicket();
    }

    return () => {
      cancelled = true;
    };
  }, [isOpen, ticketImgLoaded, aliasInput, titleInput, setlist, scoreResult, activeGuestTier]);

  if (!isOpen) return null;

  const handleCopyShareLink = () => {
    onSaveProfile(
      aliasInput.trim() || 'Renguero',
      titleInput.trim() || 'Mi Banquete en Necochea'
    );
    navigator.clipboard.writeText(`${shareMessage}\n${shareUrl}`);
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2600);
  };

  const handleDownloadFlyer = () => {
    if (!flyerDataUrl) return;
    onSaveProfile(
      aliasInput.trim() || 'Renguero',
      titleInput.trim() || 'Mi Banquete en Necochea'
    );
    const link = document.createElement('a');
    const safeName = (aliasInput.trim() || 'renguero')
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '-');
    link.download = `ticket-banquete-la-renga-${safeName}.jpg`;
    link.href = flyerDataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePublishClick = async () => {
    const cleanAlias = aliasInput.trim() || 'Renguero';
    const cleanTitle = titleInput.trim() || 'Mi Banquete en Necochea';
    onSaveProfile(cleanAlias, cleanTitle);
    setPublishing(true);
    setPublishedStatus(null);
    const res = await onPublishToGlobalRanking(cleanTitle, cleanAlias);
    setPublishing(false);
    if (res.rateLimitedSeconds) {
      setPublishedStatus({
        type: 'warning',
        text: `Esperá ${res.rateLimitedSeconds}s para volver a subir otro Banquete.`,
      });
      return;
    }
    if (res.duplicateBlocked) {
      setPublishedStatus({
        type: 'warning',
        text: 'Ya subiste esta misma lista recién. Cambiá algún tema o el nombre para publicar otra.',
      });
      return;
    }
    setPublishedStatus({
      type: 'success',
      text: '¡Listo! Tu Banquete ya está en el Ranking.',
    });
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-black/85 flex items-center justify-center p-2 sm:p-4 select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Compartir tu Banquete"
    >
      <canvas ref={canvasRef} className="hidden" />

      <div className="sketch-panel rounded w-full max-w-5xl max-h-[92dvh] flex flex-col overflow-hidden">
        {/* Top Header */}
        <div className="flex items-center justify-between gap-2 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#3a2c24] bg-[#191310] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Share2 className="w-5 h-5 text-[#f59e0b] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-xl sm:text-2xl font-rock text-[#f5efe2] truncate">
                Compartí tu Banquete
              </h2>
              <p className="text-xs text-[#a89984]">
                Mandale tu lista a tus amigos, bajá tu ticket para historias o subila al Ranking.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#a89984] hover:text-white rounded cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 min-h-0">
          {/* Left Column (7 cols): Profile, Social Links & Ranking Publish */}
          <div className="lg:col-span-7 space-y-4">
            {/* Step 1: Nombre y título */}
            <div className="sketch-card rounded p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-[#f59e0b] flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" />
                  <span>1. TU NOMBRE Y TÍTULO</span>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-[#a89984] mb-1">
                    Tu nombre o apodo
                  </label>
                  <input
                    type="text"
                    value={aliasInput}
                    onChange={(e) => {
                      setAliasInput(e.target.value);
                      onSaveProfile(
                        e.target.value.trim() || 'Renguero',
                        titleInput.trim() || 'Mi Banquete en Necochea'
                      );
                    }}
                    placeholder="Ej: Tete_Mataderos"
                    maxLength={40}
                    className="w-full px-3 py-2 text-base sm:text-xs bg-[#0d0a09] border border-[#3a2c24] rounded text-[#f5efe2] focus:outline-none focus:border-[#f59e0b]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-[#a89984] mb-1">
                    Nombre de tu Banquete
                  </label>
                  <input
                    type="text"
                    value={titleInput}
                    onChange={(e) => {
                      setTitleInput(e.target.value);
                      onSaveProfile(
                        aliasInput.trim() || 'Renguero',
                        e.target.value.trim() || 'Mi Banquete en Necochea'
                      );
                    }}
                    placeholder="Ej: Noche de Huracán en Necochea"
                    maxLength={60}
                    className="w-full px-3 py-2 text-base sm:text-xs bg-[#0d0a09] border border-[#3a2c24] rounded text-[#f5efe2] focus:outline-none focus:border-[#f59e0b]"
                  />
                </div>
              </div>
            </div>

            {/* Step 2: Share Link & Social Networks */}
            <div className="sketch-card rounded p-4 space-y-3">
              <div className="text-xs font-mono text-[#f59e0b]">
                2. MANDALE TU LISTA A TUS AMIGOS
              </div>
              <p className="text-xs text-[#a89984]">
                Con este link pueden abrir y escuchar tus {setlist.length} temas directo en la playa:
              </p>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  className="flex-1 px-3 py-2 text-xs font-mono bg-[#0b0807] border border-[#3a2c24] rounded text-[#c5b8a5] select-all"
                />
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="px-4 py-2 text-xs font-bold bg-[#f59e0b] hover:bg-[#fbbf24] text-black rounded flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>¡Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copiar link</span>
                    </>
                  )}
                </button>
              </div>

              <div className="pt-1 flex flex-wrap items-center gap-2.5">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 text-xs font-bold bg-[#22c55e] hover:bg-[#16a34a] text-black rounded flex items-center gap-1.5 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp</span>
                </a>

                <a
                  href={twitterUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 text-xs font-bold bg-[#1d9bf0] hover:bg-[#38bdf8] text-black rounded flex items-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Compartir en X</span>
                </a>

                <button
                  type="button"
                  onClick={handleDownloadFlyer}
                  className="px-4 py-2 text-xs font-bold bg-[#b91c1c] hover:bg-[#dc2626] text-white rounded flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Descargar ticket</span>
                </button>
              </div>
            </div>

            {/* Step 3: Publish to Ranking */}
            <div className="sketch-card rounded p-4 space-y-3 border border-[#f59e0b]/40">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-[#f59e0b] flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" />
                  <span>3. SUBIR AL RANKING</span>
                </span>
              </div>

              <p className="text-xs text-[#a89984]">
                Publicá tu lista para aparecer en el Ranking y que cualquiera pueda cargarla en la playa.
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={publishing}
                  onClick={handlePublishClick}
                  className="px-4 py-2 text-xs font-bold bg-[#b91c1c] hover:bg-[#dc2626] text-white rounded border border-[#f59e0b]/40 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4 text-[#fbbf24]" />
                  <span>
                    {publishing ? 'Publicando...' : 'Publicar en el Ranking'}
                  </span>
                </button>

                <a
                  href={NECOCHEA_TICKETS_OFFICIAL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 text-xs font-semibold bg-[#241b17] hover:bg-[#352822] text-[#fbbf24] border border-[#544034] rounded flex items-center gap-1.5"
                >
                  <span>Entradas Necochea</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {publishedStatus && (
                <div
                  className={
                    publishedStatus.type === 'warning'
                      ? 'p-2.5 rounded bg-[#271d0f] border border-[#f59e0b]/50 text-xs text-[#fbbf24] font-medium'
                      : 'p-2.5 rounded bg-[#142417] border border-[#22c55e]/50 text-xs text-[#4ade80] font-medium'
                  }
                >
                  {publishedStatus.type === 'warning' ? '⚠ ' : '✓ '}
                  {publishedStatus.text}
                </div>
              )}
            </div>
          </div>

          {/* Right Column (5 cols): Live Preview of the Generated Story Ticket */}
          <div className="lg:col-span-5 flex flex-col items-center justify-between sketch-card rounded p-4 bg-[#0d0a09]">
            <div className="w-full flex items-center justify-between mb-2">
              <span className="text-xs font-mono text-[#d6c9b8]">
                TICKET PARA HISTORIAS
              </span>
              <button
                type="button"
                onClick={handleDownloadFlyer}
                className="text-xs font-semibold text-[#f59e0b] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar</span>
              </button>
            </div>

            {flyerDataUrl ? (
              <img
                src={flyerDataUrl}
                alt="Ticket de tu Banquete de La Renga"
                className="max-h-[420px] w-auto rounded border border-[#4a382d] shadow-xl object-contain"
              />
            ) : (
              <div className="h-[400px] flex items-center justify-center text-xs text-[#8c7c68]">
                Armando ticket...
              </div>
            )}

            <p className="mt-2 text-[11px] text-center text-[#8c7c68]">
              Listo para subir a Instagram Stories o estados de WhatsApp.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
