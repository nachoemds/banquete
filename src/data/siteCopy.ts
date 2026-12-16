// src/data/siteCopy.ts
// ============================================================================
// ARCHIVO CENTRAL DE TEXTOS (COPY) DE LA WEB
// Podés editar cualquier frase entre comillas acá mismo y se actualizará
// automáticamente en toda la aplicación.
// ============================================================================

export const SITE_COPY = {
  // 1. BARRA SUPERIOR (HEADER)
  header: {
    brandTitle: 'LA RENGA · EL BANQUETE',
    navBuilder: 'Armar lista',
    navCamarin: 'Camarín',
    navRanking: 'Ranking y Entrada',
    navListen: 'Escuchar',
    ctaMainButton: 'Compartir',
  },

  // 2. CARTEL ARRIBA A LA IZQUIERDA (SOBRE EL ESCENARIO)
  stageBadge: {
    locationLabel: 'PLAYA NECOCHEA',
    songsCounterUnit: 'TEMAS',
    howToPlayButton: 'Guía',
  },

  // 3. CONTROLES DE ABAJO
  bottomDock: {
    showControlsLabel: 'Mostrar controles',
    hideControlsLabel: 'Ocultar controles',
    setlistProgressPrefix: 'LISTA:',
    autoFillButton: 'Completar 36',
    agitarButtonIdle: '¡Agitar!',
    agitarButtonActive: '¡Agitando!',
    cameras: {
      general: 'Playa y mar',
      stage: 'Escenario',
      pogo: 'Olla del pogo',
      entrance: 'Costa',
    },
    effects: {
      stageFire: 'Fuego',
      stadiumLasers: 'Luces',
      guestMusician: 'Invitado',
      goldenPyro: 'Chispas',
    },
  },

  // 4. ARMADOR DE LISTA (DISCOS)
  builderModal: {
    mainTitle: 'Discos y armado de lista',
    mainSubtitle:
      'Elegí temas de los 11 discos, arrastralos para ordenar o tocá un puesto de tu lista para cambiarlo.',
    historicShowsButton: 'Listas armadas',
    clearButton: 'Vaciar',
    doneButton: 'Listo',
    backToCoversButton: '← Volver a los discos',
    largeCoversButton: 'Discos (11)',
    viewAllSongsButton: 'Todos los temas',
    searchPlaceholder: 'Buscar tema o disco...',
    bateaHeading: 'Elegí un disco',
    bateaSubheading: 'Tocá cualquier tapa para ver sus temas.',
    rightColumnTitle: 'Tu lista en orden',
    rightColumnHint:
      'Arrastrá entre dos temas para intercalar, o encima para cambiarlo',
    emptySetlistTitle: 'Tu lista todavía está vacía',
    emptySetlistSubtitle:
      'Elegí un disco a la izquierda y sumá los primeros temas.',
    autoFill36Button: 'Completar 36 temas al azar',
  },

  // 5. GUÍA RÁPIDA (4 PASOS)
  onboarding: {
    badgePrefix: 'GUÍA · PASO',
    skipButton: 'Saltar',
    steps: [
      {
        number: '01',
        tag: 'LA IDEA',
        title: '¡Bienvenidos al Banquete!',
        subtitle:
          'Armá tu lista de 36 temas de La Renga en la playa de Necochea, llená el campo de banderas y compartila con tus amigos.',
      },
      {
        number: '02',
        tag: 'TU LISTA',
        title: 'Cómo sumar más puntos',
        subtitle:
          'Elegí tema por tema entre los 11 discos. La apertura, cerrar con "Hablando de la libertad" y mezclar pogo con respiros suman más.',
      },
      {
        number: '03',
        tag: 'CAMARÍN',
        title: 'Invitados y efectos en el escenario',
        subtitle:
          'Sumando temas (6, 12, 18, 26 y 36) destrabás a El Carpo, Pato Fontanet, El Pity, Mollo y El Indio para subirlos al escenario.',
      },
      {
        number: '04',
        tag: 'PLAYA Y RANKING',
        title: 'Cámaras, entrada y Ranking',
        subtitle:
          'Recorré el recital con las 4 cámaras, agitá la valla, sacá tu entrada y subí tu lista al Ranking.',
      },
    ],
  },
};
