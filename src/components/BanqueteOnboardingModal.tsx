// src/components/BanqueteOnboardingModal.tsx
import React, { useState, useEffect, useRef } from 'react';
import {
  Flame,
  Music,
  Ticket,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  Disc,
  Play,
  Compass,
  User,
  X,
} from 'lucide-react';

import { SITE_COPY } from '../data/siteCopy';

const TETE_SALUDO_ASSET_URL = '/assets/aistudio/tetesaludo_5b6a7be9.png';

const TETE_STEP_POSES: {
  url: string;
  alt: string;
  clipPath?: string;
}[] = [
  {
    url: '/assets/aistudio/tete_senala_035fbdb4.png',
    alt: 'Tete señalando el concepto del Banquete',
  },
  {
    url: '/assets/aistudio/Capa_2_def1c217.png',
    alt: 'Tete explicando cómo armar la lista de 36 temas',
  },
  {
    url: '/assets/aistudio/Capa_3_5dcd228c.png',
    alt: 'Tete festejando los 5 invitados del Camarín',
    clipPath: 'inset(0 8% 0 0)',
  },
  {
    url: '/assets/aistudio/Capa_4_8f490b5a.png',
    alt: 'Tete mostrando las cámaras y el Ranking del Banquete',
    clipPath: 'inset(0 0 0 18%)',
  },
];

interface BanqueteOnboardingModalProps {
  isOpen: boolean;
  showWelcomeGreeting: boolean;
  onDismissWelcomeGreeting: () => void;
  setlistCount: number;
  playerAlias: string;
  banqueteTitle: string;
  onSaveProfile: (alias: string, title: string) => void;
  onClose: () => void;
  onOpenBuilder: () => void;
  onOpenCamarin: () => void;
  onAutoFillDemo: () => void;
}

const STEPS = SITE_COPY.onboarding.steps;

export const BanqueteOnboardingModal: React.FC<BanqueteOnboardingModalProps> = ({
  isOpen,
  showWelcomeGreeting,
  onDismissWelcomeGreeting,
  setlistCount,
  playerAlias,
  banqueteTitle,
  onSaveProfile,
  onClose,
  onOpenBuilder,
  onOpenCamarin,
  onAutoFillDemo,
}) => {
  const [stepIdx, setStepIdx] = useState<number>(0);
  // Two-step welcome bubble: first Tete asks your name ('ask_name'), then gives the welcome ('greeting')
  const [welcomePhase, setWelcomePhase] = useState<'ask_name' | 'greeting'>('ask_name');
  const [aliasInput, setAliasInput] = useState<string>(() =>
    playerAlias === 'Renguero' ? '' : playerAlias
  );
  const [titleInput, setTitleInput] = useState<string>(banqueteTitle);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStepIdx(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && showWelcomeGreeting && welcomePhase === 'ask_name') {
      const timer = window.setTimeout(() => {
        nameInputRef.current?.focus();
      }, 80);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen, showWelcomeGreeting, welcomePhase]);

  const handleConfirmInitialName = () => {
    const cleanAlias = aliasInput.trim() || 'Renguero';
    const nextTitle =
      !titleInput.trim() || titleInput.trim() === 'Mi Banquete en Necochea'
        ? cleanAlias !== 'Renguero'
          ? `El Banquete de ${cleanAlias}`
          : 'Mi Banquete en Necochea'
        : titleInput.trim();

    setAliasInput(cleanAlias);
    setTitleInput(nextTitle);
    onSaveProfile(cleanAlias, nextTitle);
    setWelcomePhase('greeting');
  };

  const commitProfileAndRun = (cb: () => void) => {
    const cleanAlias = aliasInput.trim() || 'Renguero';
    const cleanTitle = titleInput.trim() || 'Mi Banquete en Necochea';
    onSaveProfile(cleanAlias, cleanTitle);
    cb();
  };

  if (!isOpen) return null;

  const currentStep = STEPS[stepIdx];
  const currentPose = TETE_STEP_POSES[stepIdx] || TETE_STEP_POSES[0];
  const displayAlias = aliasInput.trim() || playerAlias || 'locura';

  return (
    <div
      className="fixed inset-0 z-40 bg-black/85 flex items-center justify-center p-3 sm:p-5 select-none overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      {/* Wrapper with Tete standing alongside the Onboarding Window in Steps 01-04 */}
      <div
        className={`w-full max-w-[1200px] flex items-end justify-center gap-3 lg:gap-6 transition-all duration-300 ${
          showWelcomeGreeting
            ? 'blur-[6px] opacity-30 scale-[0.97] pointer-events-none select-none'
            : 'blur-0 opacity-100 scale-100'
        }`}
      >
        {/* Tete Character Alongside the Left of the Modal Window (Steps 01, 02, 03, 04) */}
        {/* Fixed height + max-w-none ensures Tete has the EXACT same head-to-toe height across all 4 poses */}
        {!showWelcomeGreeting && (
          <div className="hidden md:flex items-end justify-center shrink-0 w-[220px] lg:w-[270px] xl:w-[295px] h-[60vh] lg:h-[70vh] max-h-[560px] pointer-events-none select-none overflow-visible">
            <img
              key={currentPose.url}
              src={currentPose.url}
              alt={currentPose.alt}
              style={
                currentPose.clipPath
                  ? { clipPath: currentPose.clipPath }
                  : undefined
              }
              className="h-full w-auto max-w-none object-contain object-bottom drop-shadow-[0_18px_34px_rgba(0,0,0,0.95)] transition-all duration-200"
            />
          </div>
        )}

        {/* Main 4-Step Onboarding Window */}
        <div className="sketch-panel rounded w-full max-w-4xl max-h-[92dvh] overflow-hidden flex flex-col border-2 border-[#544034] bg-[#140f0d] shadow-2xl">
          {/* Top Header Bar */}
          <div className="flex items-center justify-between gap-2 px-3.5 sm:px-6 py-3 sm:py-3.5 bg-[#1b1411] border-b border-[#3a2c24] shrink-0">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              {/* Compact Tete Pose Badge on Mobile (< md) */}
              {!showWelcomeGreeting && (
                <img
                  src={currentPose.url}
                  alt={currentPose.alt}
                  className="md:hidden w-8 h-10 object-contain object-top rounded bg-[#0d0a09] border border-[#4a382d] shrink-0"
                />
              )}
              <span className="px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-mono font-bold bg-[#b91c1c] text-white rounded border border-[#f59e0b]/40 whitespace-nowrap shrink-0">
                GUÍA · {currentStep.number}/04
              </span>
              <span className="hidden sm:inline text-xs font-mono uppercase tracking-wider text-[#f59e0b] truncate">
                {currentStep.tag}
              </span>
            </div>

            <button
              onClick={onClose}
              className="px-2.5 sm:px-3 py-1 text-xs font-medium text-[#a89984] hover:text-white bg-[#241b17] hover:bg-[#312520] border border-[#3a2c24] rounded flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
            >
              <span>Saltar</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Step Navigation Tabs */}
          <div className="grid grid-cols-4 bg-[#0f0b09] border-b border-[#2e231d] shrink-0">
            {STEPS.map((st, idx) => {
              const isActive = idx === stepIdx;
              const isCompleted = idx < stepIdx;
              return (
                <button
                  key={st.number}
                  onClick={() => setStepIdx(idx)}
                  className={`px-1.5 sm:px-4 py-2 sm:py-2.5 text-center sm:text-left border-r last:border-r-0 border-[#261d19] transition-colors cursor-pointer flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1 sm:gap-2 ${
                    isActive
                      ? 'bg-[#261914] text-[#f5efe2] border-b-2 border-b-[#ef4444]'
                      : isCompleted
                      ? 'bg-[#14100e] text-[#d6c9b8] hover:bg-[#1c1613]'
                      : 'bg-[#0f0b09] text-[#786a58] hover:text-[#a89984]'
                  }`}
                >
                  <span
                    className={`w-5 h-5 sm:w-6 sm:h-6 rounded flex items-center justify-center text-[11px] sm:text-xs font-mono font-bold shrink-0 ${
                      isActive
                        ? 'bg-[#dc2626] text-white'
                        : isCompleted
                        ? 'bg-[#2e231d] text-[#f59e0b]'
                        : 'bg-[#1a1411] text-[#786a58]'
                    }`}
                  >
                    {isCompleted ? '✓' : st.number}
                  </span>
                  <span className="text-[10px] sm:text-xs font-semibold truncate max-w-full">{st.tag}</span>
                </button>
              );
            })}
          </div>

          {/* Main Content Body */}
          <div className="p-5 sm:p-6 md:p-7 flex-1 overflow-y-auto">
            <div className="mb-5">
              <h2
                id="onboarding-title"
                className="text-2xl md:text-3xl font-rock tracking-wide text-[#f5efe2]"
              >
                {currentStep.title}
              </h2>
              <p className="mt-1.5 text-sm text-[#c5b8a5] max-w-3xl leading-relaxed">
                {currentStep.subtitle}
              </p>
            </div>

            {/* STEP 1 CONTENT: ¿DE QUÉ VA LA WEB? */}
            {stepIdx === 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="sketch-card rounded p-4 border border-[#3a2c24] bg-[#191310] flex flex-col justify-between">
                  <div>
                    <div className="w-9 h-9 rounded bg-[#2b1814] border border-[#ef4444]/40 flex items-center justify-center text-[#ef4444] mb-3">
                      <Music className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-rock tracking-wide text-[#f5efe2]">
                      1. Armá tus 36 temas
                    </h3>
                    <p className="mt-1.5 text-xs text-[#a89984] leading-relaxed">
                      Elegí tema por tema entre los <strong className="text-[#f5efe2]">11 discos de estudio</strong> de La Renga. Podés ordenarlos como quieras, escuchar un adelanto de cada uno o completar los 36 al azar.
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#2a201b] text-[11px] font-mono text-[#f59e0b]">
                    Llevás {setlistCount}/36 temas en tu lista
                  </div>
                </div>

                <div className="sketch-card rounded p-4 border border-[#3a2c24] bg-[#191310] flex flex-col justify-between">
                  <div>
                    <div className="w-9 h-9 rounded bg-[#2b1f14] border border-[#f59e0b]/40 flex items-center justify-center text-[#f59e0b] mb-3">
                      <Flame className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-rock tracking-wide text-[#f5efe2]">
                      2. Llená la playa
                    </h3>
                    <p className="mt-1.5 text-xs text-[#a89984] leading-relaxed">
                      Cuantas más canciones sumás, <strong className="text-[#f5efe2]">más gente, banderas y agite</strong> van cayendo frente al escenario en Necochea.
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#2a201b] text-[11px] font-mono text-[#c5b8a5]">
                    Girás con clic izquierdo y hacés zoom con la ruedita
                  </div>
                </div>

                <div className="sketch-card rounded p-4 border border-[#3a2c24] bg-[#191310] flex flex-col justify-between">
                  <div>
                    <div className="w-9 h-9 rounded bg-[#261816] border border-[#dc2626]/40 flex items-center justify-center text-[#ef4444] mb-3">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-rock tracking-wide text-[#f5efe2]">
                      3. Subí un invitado y compartí
                    </h3>
                    <p className="mt-1.5 text-xs text-[#a89984] leading-relaxed">
                      A medida que armás tu lista destrabás <strong className="text-[#f5efe2]">5 invitados del rock nacional</strong> y efectos para el show. Después sacás tu entrada y compartís tu Banquete.
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#2a201b] text-[11px] font-mono text-[#f59e0b]">
                    Podés subir un invitado a la vez
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2 CONTENT: CÓMO ARMAR LA PLAYLIST PASO A PASO */}
            {stepIdx === 1 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="sketch-card rounded p-4 border border-[#3a2c24] bg-[#191310]">
                    <div className="flex items-center gap-2 text-xs font-mono text-[#f59e0b] mb-1">
                      <Disc className="w-4 h-4 text-[#ef4444]" />
                      <span>APERTURA Y CIERRE</span>
                    </div>
                    <h3 className="text-base font-semibold text-[#f5efe2]">
                      Cómo arrancar (#01) y cómo cerrar (#36)
                    </h3>
                    <p className="mt-1 text-xs text-[#a89984] leading-relaxed">
                      Arrancar bien arriba con temas como <em>Panic Show</em>, <em>Tripa y corazón</em> o <em>A tu lado</em> suma bonus en el puesto #01. Y como manda la historia, cerrar el #36 con <strong className="text-[#ef4444]">&ldquo;Hablando de la libertad&rdquo;</strong> te da el puntaje máximo de cierre.
                    </p>
                  </div>

                  <div className="sketch-card rounded p-4 border border-[#3a2c24] bg-[#191310]">
                    <div className="flex items-center gap-2 text-xs font-mono text-[#f59e0b] mb-1">
                      <Flame className="w-4 h-4 text-[#f59e0b]" />
                      <span>RITMO DEL SHOW</span>
                    </div>
                    <h3 className="text-base font-semibold text-[#f5efe2]">
                      Mezclá pogo, himnos, baladas y joyas
                    </h3>
                    <p className="mt-1 text-xs text-[#a89984] leading-relaxed">
                      Cada tema tiene su clima (<strong className="text-[#f5efe2]">Pogo, Himno, Rocanrol, Balada o Culto</strong>). Intercalar algún respiro entre tanto pogo y sumar lados B hace que tu lista sume mucho más.
                    </p>
                  </div>
                </div>

                <div className="sketch-card rounded p-4 border border-[#4a382d] bg-[#1d1512] flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs font-mono text-[#f59e0b]">
                      ¿ARRANCAMOS?
                    </div>
                    <p className="text-xs text-[#d6c9b8]">
                      Abrí los 11 discos para elegir tema por tema, o completá los 36 al azar para ver la playa llena.
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      onClick={onAutoFillDemo}
                      className="px-3.5 py-2 text-xs font-semibold sketch-card hover:bg-[#2c211c] text-[#f59e0b] border border-[#f59e0b]/40 rounded flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Completar 36 al azar</span>
                    </button>
                    <button
                      onClick={() => {
                        onClose();
                        onOpenBuilder();
                      }}
                      className="px-4 py-2 text-xs font-semibold bg-[#b91c1c] hover:bg-[#dc2626] text-white rounded flex items-center gap-1.5 cursor-pointer"
                    >
                      <Music className="w-3.5 h-3.5" />
                      <span>Elegir canciones</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3 CONTENT: CAMARÍN & 5 INVITADOS */}
            {stepIdx === 2 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="sketch-card rounded p-5 border border-[#3a2c24] bg-[#191310] flex flex-col justify-between">
                  <div>
                    <span className="px-2 py-0.5 text-[10px] font-mono uppercase bg-[#2b1f14] text-[#f59e0b] border border-[#f59e0b]/30 rounded">
                      5 INVITADOS
                    </span>
                    <h3 className="mt-2.5 text-xl font-rock tracking-wide text-[#f5efe2]">
                      Invitados en el escenario
                    </h3>
                    <p className="mt-1.5 text-xs text-[#a89984] leading-relaxed">
                      Sumando temas destrabás a{' '}
                      <strong className="text-[#f5efe2]">
                        El Carpo (6), Pato Fontanet (12), El Pity (18), Mollo (26) y El Indio (36)
                      </strong>
                      . Entrá al Camarín y elegí cuál sube a tocar con la banda.
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#2a201b] flex items-center justify-between text-xs">
                    <span className="text-[#c5b8a5] font-mono">Se destraban por cantidad de temas</span>
                    <button
                      onClick={() => {
                        onClose();
                        onOpenCamarin();
                      }}
                      className="text-[#f59e0b] hover:underline font-semibold cursor-pointer"
                    >
                      Abrir Camarín →
                    </button>
                  </div>
                </div>

                <div className="sketch-card rounded p-5 border border-[#3a2c24] bg-[#191310] flex flex-col justify-between">
                  <div>
                    <span className="px-2 py-0.5 text-[10px] font-mono uppercase bg-[#2b1814] text-[#ef4444] border border-[#ef4444]/30 rounded">
                      EFECTOS DEL SHOW
                    </span>
                    <h3 className="mt-2.5 text-xl font-rock tracking-wide text-[#f5efe2]">
                      Fuego, luces y chispas
                    </h3>
                    <p className="mt-1.5 text-xs text-[#a89984] leading-relaxed">
                      Se destraban al llegar a{' '}
                      <strong className="text-[#f5efe2]">10, 20 y 30 temas</strong> en tu lista. Podés prenderlos o apagarlos desde la barra de abajo.
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#2a201b] flex items-center justify-between text-xs">
                    <span className="text-[#c5b8a5] font-mono">10 · 20 · 30 temas</span>
                    <button
                      onClick={() => {
                        onClose();
                        onOpenCamarin();
                      }}
                      className="text-[#ef4444] hover:underline font-semibold cursor-pointer"
                    >
                      Ver efectos →
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 4 CONTENT: CONTROLES DE LA PLAYA Y COMPARTIR */}
            {stepIdx === 3 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="sketch-card rounded p-4 border border-[#3a2c24] bg-[#191310]">
                  <div className="flex items-center gap-2 text-xs font-mono text-[#f59e0b] mb-2">
                    <Compass className="w-4 h-4 text-[#f59e0b]" />
                    <span>RECORRER LA PLAYA</span>
                  </div>
                  <h3 className="text-base font-semibold text-[#f5efe2]">
                    Cámaras, agite y pantalla limpia
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-xs text-[#a89984]">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#ef4444] shrink-0" />
                      <span>
                        <strong className="text-[#f5efe2]">4 cámaras:</strong> Playa y mar, Escenario, Olla del pogo y Costa.
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#ef4444] shrink-0" />
                      <span>
                        <strong className="text-[#f5efe2]">¡Agitar! y Escuchar:</strong> Prendé el pogo en la valla y dale play a tu lista.
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#ef4444] shrink-0" />
                      <span>
                        <strong className="text-[#f5efe2]">Ocultar controles (Tecla H):</strong> Limpia la pantalla para ver el show entero.
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="sketch-card rounded p-4 border border-[#3a2c24] bg-[#191310]">
                  <div className="flex items-center gap-2 text-xs font-mono text-[#f59e0b] mb-2">
                    <Ticket className="w-4 h-4 text-[#ef4444]" />
                    <span>TU ENTRADA Y EL RANKING</span>
                  </div>
                  <h3 className="text-base font-semibold text-[#f5efe2]">
                    Guardá y compartí tu lista
                  </h3>
                  <p className="mt-1.5 text-xs text-[#a89984] leading-relaxed">
                    Cuando termines, sacá tu <strong className="text-[#f5efe2]">Entrada del Banquete</strong> para sumarte al Ranking o tocá <strong className="text-[#f59e0b]">Compartir</strong> arriba a la derecha para mandar el link o bajar tu ticket.
                  </p>
                </div>
              </div>
            )}

            {/* Persistent Player Profile Input */}
            <div className="mt-5 p-4 rounded border-2 border-[#f59e0b]/50 bg-[#1b130f] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
              <div className="flex items-start gap-2.5">
                <User className="w-5 h-5 text-[#f59e0b] shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-bold text-[#f5efe2]">
                    Tu nombre y el de tu Banquete
                  </h4>
                  <p className="text-xs text-[#a89984]">
                    Va a aparecer en tu entrada, en tu ticket para historias y en el Ranking.
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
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
                  placeholder="Tu apodo (ej. Tete_73)"
                  maxLength={40}
                  className="px-3 py-1.5 text-xs bg-[#0d0a09] border border-[#4a382d] rounded text-[#f5efe2] focus:outline-none focus:border-[#f59e0b] w-full sm:w-44"
                />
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
                  placeholder="Nombre de tu Banquete"
                  maxLength={60}
                  className="px-3 py-1.5 text-xs bg-[#0d0a09] border border-[#4a382d] rounded text-[#f5efe2] focus:outline-none focus:border-[#f59e0b] w-full sm:w-52"
                />
              </div>
            </div>
          </div>

          {/* Footer Navigation & Primary CTA */}
          <div className="px-5 sm:px-6 py-4 bg-[#191310] border-t border-[#3a2c24] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setStepIdx((prev) => Math.max(0, prev - 1))}
                disabled={stepIdx === 0}
                className="px-3 py-2 text-xs font-medium sketch-card hover:bg-[#2a201b] text-[#d6c9b8] disabled:opacity-35 rounded flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Anterior</span>
              </button>

              {stepIdx < STEPS.length - 1 ? (
                <button
                  onClick={() => setStepIdx((prev) => Math.min(STEPS.length - 1, prev + 1))}
                  className="px-4 py-2 text-xs font-semibold bg-[#2e231d] hover:bg-[#3d2f27] text-[#f5efe2] border border-[#544034] rounded flex items-center gap-1 cursor-pointer"
                >
                  <span>Siguiente</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : null}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={() =>
                  commitProfileAndRun(() => {
                    onClose();
                    onOpenBuilder();
                  })
                }
                className="px-4 py-2 text-xs font-semibold bg-[#b91c1c] hover:bg-[#dc2626] text-white rounded border border-[#f59e0b]/40 flex items-center gap-1.5 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Armar mi lista</span>
              </button>

              <button
                onClick={() => commitProfileAndRun(onClose)}
                className="px-3.5 py-2 text-xs font-medium sketch-card hover:bg-[#2a201b] text-[#f5efe2] rounded cursor-pointer"
              >
                Ir a la playa
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* INITIAL WELCOME OVERLAY WITH TETE WAVING & PARCHMENT SPEECH BUBBLE    */}
      {/* Phase 1: Tete asks your Name/Alias -> Phase 2: Tete welcomes you!     */}
      {/* ===================================================================== */}
      {showWelcomeGreeting && (
        <div className="fixed inset-0 z-50 flex flex-col md:flex-row items-center justify-start md:justify-center px-3.5 pt-4 pb-4 md:p-8 pointer-events-auto overflow-y-auto md:overflow-hidden">
          {/* Tete Cutout Character on Bottom-Left (Responsive scaling across mobile, tablet & desktop) */}
          <img
            src={TETE_SALUDO_ASSET_URL}
            alt="Tete dándote la bienvenida al Banquete"
            className="fixed bottom-0 left-0 sm:left-2 lg:left-8 h-[35vh] sm:h-[52vh] md:h-[74vh] lg:h-[85vh] max-w-[56vw] sm:max-w-[48vw] md:max-w-[42vw] w-auto object-contain object-left-bottom pointer-events-none z-20 drop-shadow-[0_18px_36px_rgba(0,0,0,0.95)]"
          />

          {/* Parchment Speech Bubble + External Action Buttons Container */}
          <div className="relative z-30 w-full max-w-[540px] md:max-w-[620px] lg:max-w-[690px] -mt-[14dvh] sm:-mt-[10dvh] md:ml-[28vw] lg:ml-[26vw] md:-mt-[10vh] flex flex-col items-end">
            {/* Auto-Sizing Hand-Drawn Parchment Speech Bubble */}
            <div
              onClick={() => {
                if (welcomePhase === 'greeting') {
                  onDismissWelcomeGreeting();
                }
              }}
              role={welcomePhase === 'greeting' ? 'button' : undefined}
              tabIndex={welcomePhase === 'greeting' ? 0 : undefined}
              onKeyDown={(e) => {
                if (
                  welcomePhase === 'greeting' &&
                  (e.key === 'Enter' || e.key === ' ')
                ) {
                  onDismissWelcomeGreeting();
                }
              }}
              className={`relative w-full rounded-[28px] sm:rounded-[44px] bg-gradient-to-br from-[#f6e8cd] via-[#ebd7b4] to-[#d9be92] border-[4px] sm:border-[6px] border-[#0b0908] shadow-[0_24px_54px_rgba(0,0,0,0.92)] px-5 py-5 sm:px-10 sm:py-8 lg:px-14 lg:py-10 transition-transform duration-200 ${
                welcomePhase === 'greeting'
                  ? 'cursor-pointer group hover:scale-[1.01]'
                  : ''
              }`}
            >
              {/* Inner Sketchy Ink Border */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-1.5 sm:inset-2 rounded-[22px] sm:rounded-[36px] border-2 border-[#181310]/85"
              />

              {/* Top & Bottom Hand-Drawn Crosshatch Corner Accents */}
              <svg
                aria-hidden="true"
                viewBox="0 0 120 50"
                className="pointer-events-none absolute top-2 left-5 w-14 sm:w-24 h-auto text-[#181310] opacity-85"
              >
                <path
                  d="M4 38 L34 8 M14 42 L48 8 M26 42 L64 8 M40 40 L78 8 M56 38 L92 10"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
              <svg
                aria-hidden="true"
                viewBox="0 0 120 50"
                className="pointer-events-none absolute top-2 right-5 w-14 sm:w-24 h-auto text-[#181310] opacity-85 scale-x-[-1]"
              >
                <path
                  d="M4 38 L34 8 M14 42 L48 8 M26 42 L64 8 M40 40 L78 8 M56 38 L92 10"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
              <svg
                aria-hidden="true"
                viewBox="0 0 120 50"
                className="pointer-events-none absolute bottom-2 right-5 w-14 sm:w-24 h-auto text-[#181310] opacity-80 scale-x-[-1] scale-y-[-1]"
              >
                <path
                  d="M4 38 L34 8 M14 42 L48 8 M26 42 L64 8 M40 40 L78 8"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>

              {/* PHASE 1: TETE ASKS YOUR NAME BEFORE WELCOMING YOU */}
              {welcomePhase === 'ask_name' ? (
                <div className="relative z-10 text-[#1d1814]">
                  <h2 className="font-rock tracking-wide text-[#181310] leading-tight text-[clamp(1.35rem,3vw,2.5rem)]">
                    ¡Hola, locura! ¿Cómo te llamás?
                  </h2>

                  <p className="mt-2 sm:mt-3 text-[#26201b] leading-relaxed font-normal text-[clamp(0.88rem,1.4vw,1.18rem)]">
                    Antes de abrirte el portón del predio en Necochea, decime tu{' '}
                    <strong>nombre o apodo </strong> así ya queda anotado
                    para tu lista y tus entradas:
                  </p>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleConfirmInitialName();
                    }}
                    className="mt-3.5 sm:mt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
                  >
                    <input
                      ref={nameInputRef}
                      type="text"
                      value={aliasInput}
                      onChange={(e) => setAliasInput(e.target.value)}
                      placeholder="Escribí tu nombre o apodo (ej. Tete)..."
                      maxLength={40}
                      className="flex-1 px-3.5 py-2 sm:px-4 sm:py-2.5 text-base font-bold bg-[#fdf6e7] text-[#181310] placeholder-[#7a6852] border-2 border-[#181310] rounded-xl focus:outline-none focus:border-[#b91c1c] shadow-inner"
                    />
                  </form>
                </div>
              ) : (
                /* PHASE 2: TETE PERSONALIZED WELCOME SPEECH BUBBLE */
                <div className="relative z-10 text-[#1d1814]">
                  <h2 className="font-rock tracking-wide text-[#181310] leading-tight text-[clamp(1.4rem,3.1vw,2.65rem)]">
                    ¡Salud, {displayAlias}! ¡Bienvenido!
                  </h2>

                  <p className="mt-2.5 sm:mt-4 text-[#26201b] leading-relaxed font-normal text-[clamp(0.9rem,1.45vw,1.25rem)]">
                    Ya sabés cómo es esto: me toca abrirte las puertas y darte el
                    primer abrazo. Por ser el primero en copar el predio, con los
                    muchachos te elegimos para armar la LISTA de esta noche.{' '}
                    <strong className="font-bold text-[#110d0a] group-hover:text-[#b91c1c] transition-colors">
                      ¡Vení que te muestro cómo!
                    </strong>
                  </p>
                </div>
              )}

              {/* Speech Bubble Tail Pointing Down-Left Toward Tete */}
              <svg
                aria-hidden="true"
                viewBox="0 0 140 90"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="pointer-events-none absolute -bottom-[42px] sm:-bottom-[66px] left-6 sm:left-14 w-20 sm:w-32 h-auto"
              >
                <path d="M 38 0 L 6 84 L 116 4 Z" fill="#0b0908" />
                <path d="M 45 0 L 18 68 L 104 2 Z" fill="#dec499" />
                <path
                  d="M 42 4 L 18 68 L 102 4"
                  stroke="#181310"
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            {/* External Action Buttons (Outside the Speech Bubble, Bottom-Right) */}
            <div className="mt-6 sm:mt-10 mr-1 sm:mr-3 flex flex-wrap items-center justify-end gap-3 sm:gap-6">
              {welcomePhase === 'ask_name' ? (
                <>
                  <button
                    type="button"
                    onClick={handleConfirmInitialName}
                    className="px-4 py-2 sm:px-5 sm:py-2.5 text-xs sm:text-sm font-bold uppercase tracking-wider bg-[#b91c1c] hover:bg-[#dc2626] text-[#f5efe2] border-2 border-[#f59e0b]/70 rounded flex items-center gap-2 cursor-pointer transition-all shadow-[0_8px_24px_rgba(0,0,0,0.85)] hover:scale-[1.02]"
                  >
                    <span>Entrar</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      handleConfirmInitialName();
                      onClose();
                    }}
                    className="px-2 py-1.5 text-xs sm:text-sm font-semibold tracking-widest uppercase text-[#f5efe2] hover:text-[#f59e0b] underline underline-offset-4 cursor-pointer transition-colors"
                  >
                    OMITIR
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onDismissWelcomeGreeting}
                    className="px-4 py-2 sm:px-5 sm:py-2.5 text-xs sm:text-sm font-bold uppercase tracking-wider bg-[#b91c1c] hover:bg-[#dc2626] text-[#f5efe2] border-2 border-[#f59e0b]/70 rounded flex items-center gap-2 cursor-pointer transition-all shadow-[0_8px_24px_rgba(0,0,0,0.85)] hover:scale-[1.02]"
                  >
                    <span>Ver guía rápida</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={onClose}
                    className="px-2 py-1.5 text-xs sm:text-sm font-semibold tracking-widest uppercase text-[#f5efe2] hover:text-[#f59e0b] underline underline-offset-4 cursor-pointer transition-colors"
                  >
                    OMITIR
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
