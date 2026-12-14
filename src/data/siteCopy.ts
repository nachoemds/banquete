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
    navBuilder: 'Armar Setlist',
    navCamarin: 'Camarín',
    navRanking: 'Ranking & Entrada',
    navListen: 'Escuchar',
    ctaMainButton: 'Compartir',
  },

  // 2. CARTEL ARRIBA A LA IZQUIERDA (SOBRE EL ESCENARIO 3D)
  stageBadge: {
    locationLabel: 'PLAYA NECOCHEA',
    songsCounterUnit: 'TEMAS',
    howToPlayButton: 'Guía',
  },

  // 3. CONTROLES DE ABAJO (DOCK INFERIOR · SOLO ESCENARIO 3D)
  bottomDock: {
    showControlsLabel: 'Mostrar Controles de la Playa',
    hideControlsLabel: 'Modo Cine (Ocultar)',
    setlistProgressPrefix: 'SETLIST:',
    autoFillButton: 'Completar 36',
    agitarButtonIdle: '¡Agitar!',
    agitarButtonActive: '¡Agitando!',
    cameras: {
      general: 'Playa & Mar',
      stage: 'Escenario',
      pogo: 'Olla del Pogo',
      entrance: 'Costa & Olas',
    },
    effects: {
      stageFire: 'Fuego',
      stadiumLasers: 'Luces',
      guestMusician: 'Invitado',
      goldenPyro: 'Chispas',
    },
  },

  // 4. ARMADOR VISUAL DE SETLIST (BATEA DE DISCOS)
  builderModal: {
    mainTitle: 'Batea de Discos & Armador del Banquete',
    mainSubtitle:
      'Arrastrá canciones para cambiar el orden o soltalas encima de un puesto para reemplazarlo. También podés tocar un puesto de tu lista para reemplazarlo.',
    historicShowsButton: 'Shows Históricos',
    clearButton: 'Vaciar',
    doneButton: 'Listo',
    backToCoversButton: '← Volver a las Portadas',
    largeCoversButton: 'Portadas Grandes (11 Discos)',
    viewAllSongsButton: 'Ver Todos los Temas',
    searchPlaceholder: 'Buscar canción en todos los discos...',
    bateaHeading: 'Seleccioná un Disco para Meterte en su Lista de Temas',
    bateaSubheading:
      'Cada portada te abre todos los temas de ese álbum en orden original.',
    rightColumnTitle: 'Tu Lista en Orden',
    rightColumnHint:
      'Arrastrá entre medio para agregar, o encima de un tema para reemplazarlo',
    emptySetlistTitle: 'Tu lista del Banquete está esperando el primer tema',
    emptySetlistSubtitle:
      'Entrá a cualquiera de las portadas grandes a la izquierda y hacé clic o arrastrá canciones hacia acá.',
    autoFill36Button: 'Armar 36 Canciones Automáticamente',
  },

  // 5. ONBOARDING / GUÍA RÁPIDA (4 PASOS SIMPLIFICADOS)
  onboarding: {
    badgePrefix: 'GUÍA RÁPIDA · PASO',
    skipButton: 'Saltar guía',
    steps: [
      {
        number: '01',
        tag: 'EL CONCEPTO',
        title: '¡Bienvenidos al Banquete!',
        subtitle:
          'Armá la lista de 36 canciones de La Renga en la playa 3D de Necochea, llená el campo de fanáticos y compartí tu Banquete con amigos.',
      },
      {
        number: '02',
        tag: 'ARMAR LA LISTA',
        title: '¿Cómo sumar más puntos en tu Setlist?',
        subtitle:
          'Elegí tema por tema entre los 11 discos. La apertura, el cierre con "Hablando de la libertad" y equilibrar pogo con baladas disparan tu puntaje.',
      },
      {
        number: '03',
        tag: 'CAMARÍN & INVITADOS',
        title: 'Destrabá los 5 Invitados y Efectos 3D',
        subtitle:
          'A medida que agregás canciones a tu lista (6, 12, 18, 26 y 36 temas), desbloqueás a El Carpo, Pato Fontanet, El Pity, Mollo y El Indio. ¡Solo 1 sube al escenario a la vez!',
      },
      {
        number: '04',
        tag: 'PLAYA 3D & RANKING',
        title: 'Cámaras, Entrada Propia y Ranking',
        subtitle:
          'Recorré el recital con las 4 cámaras, agitá la valla, generá tu Entrada del Banquete y compartí el link de tu lista en el Ranking.',
      },
    ],
  },
};
