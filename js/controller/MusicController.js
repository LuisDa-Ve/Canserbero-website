/* =============================================================
   MusicController.js — CONTROLADOR (patrón MVC)
   ------------------------------------------------------------
   RESPONSABILIDAD ÚNICA: coordinar Modelo y Vista.
   · Traduce los EVENTOS del usuario en cambios de estado.
   · Lee el estado del Modelo y le pide a la Vista que lo pinte.
   · Contiene la lógica de negocio: búsqueda, filtros, favoritos,
     reproducción, sincronización de versos y portapapeles.

   Flujo:  Usuario → Vista (evento) → Controlador (decisión)
           → Modelo (estado) → Controlador → Vista (render)
   ============================================================= */

export class MusicController {
  /**
   * @param {import('../model/MusicModel.js').MusicModel} model
   * @param {import('../view/MusicView.js').MusicView} view
   */
  constructor(model, view) {
    this.model = model;
    this.view = view;

    /** Reloj de reproducción: usa YouTube si está operativo y si no, simula. */
    this._clockId = null;
    this._lastTick = 0;

    /* --- Reproducción real vía YouTube IFrame API --- */
    this._yt = null; // instancia de YT.Player
    this._ytReady = false; // el player ya acepta órdenes
    this._ytFallback = false; // la API falló → seguimos en modo demo
    this._ytPending = null; // canción elegida mientras carga la API
    this._apiGuardId = null; // aviso de "sin YouTube" a los 10 s

    /** Frase mostrada en el oráculo (para poder copiarla). */
    this._currentQuote = null;
  }

  /* =========================================================
     ARRANQUE
     ========================================================= */
  init() {
    const { model, view } = this;

    // La Vista necesita el catálogo de álbumes para pintar portadas
    // sin tener que importar datos del Modelo (desacoplamiento).
    view.setAlbums({
      vida: model.getAlbum("vida"),
      muerte: model.getAlbum("muerte"),
      colabs: model.getAlbum("colabs"),
    });

    // El Controlador entrega TODOS sus handlers a la Vista
    view.bindEvents({
      onSearch: (q) => this.handleSearch(q),
      onFilter: (id) => this.handleFilter(id),
      onToggleFavorite: (id) => this.handleToggleFavorite(id),
      onSelectTrack: (id, opts) => this.handleSelectTrack(id, opts),
      onOpenModal: (id) => this.handleOpenModal(id),
      onCloseModal: () => this.handleCloseModal(),
      onTogglePlay: () => this.handleTogglePlay(),
      onPlayFromModal: () => this.handlePlayFromModal(),
      onToggleFavoriteFromModal: () => this.handleToggleFavoriteFromModal(),
      onPrev: () => this.handleSkip(-1),
      onNext: () => this.handleSkip(1),
      onSeek: (ratio) => this.handleSeek(ratio),
      onSeekByStep: (sec) => this.handleSeekByStep(sec),
      onVolume: (v) => this.handleVolume(v),
      onDrawQuote: () => this.handleDrawQuote(),
      onCopyQuote: () => this.handleCopyQuote(),
    });

    // Render inicial
    this.renderFilters();
    this.renderGrid();
    this.syncPlayer();
    this.renderTimeline();
    this.drawQuote(false); // frase de bienvenida

    // Carga en segundo plano la IFrame API de YouTube (no bloquea la MVC)
    this.view.setSourceBadge("conectando…", "Conectando con el reproductor de YouTube");
    this._initYoutube();
  }

  /* =========================================================
     RENDER (el Controlador decide QUÉ se pinta)
     ========================================================= */

  renderFilters() {
    const filters = this.model.getFilters();
    const counts = {};
    filters.forEach((f) => (counts[f.id] = this.model.countByFilter(f.id)));

    this.view.renderFilters(filters, this.model.state.filter, counts);
  }

  renderGrid() {
    const tracks = this.model.getVisibleTracks();

    this.view.renderTracks(tracks, {
      favorites: this.model.favorites,
      currentTrackId: this.model.state.currentTrackId,
      isPlaying: this.model.state.isPlaying,
    });

    this.view.updateCount(tracks.length, this.model.getAllTracks().length);
    this.renderFilters(); // los contadores cambian con favoritos/filtros
  }

  /** Sincroniza la barra inferior con el estado actual. */
  syncPlayer() {
    const track = this.model.getCurrentTrack();
    const album = track ? this.model.getAlbum(track.album) : null;

    this.view.updatePlayer(track, {
      isPlaying: this.model.state.isPlaying,
      progress: this.model.state.progress,
      duration: this.model.state.duration || track?.duration || 0,
      volume: this.model.state.volume,
      album,
    });
  }

  renderTimeline() {
    this.view.renderTimeline(this.model.getTimeline());
  }

  /* =========================================================
     BÚSQUEDA Y FILTROS
     ========================================================= */

  /** Búsqueda en tiempo real por título o palabra clave. */
  handleSearch(query) {
    this.model.setQuery(query);
    this.renderGrid();
  }

  /** Filtro por álbum / favoritos. */
  handleFilter(filterId) {
    this.model.setFilter(filterId);
    this.renderGrid();
  }

  /* =========================================================
     FAVORITOS (persistencia en localStorage vía Modelo)
     ========================================================= */

  handleToggleFavorite(trackId) {
    const isNowFavorite = this.model.toggleFavorite(trackId);
    const track = this.model.getTrackById(trackId);

    this.renderGrid();
    this.syncModalFavorite(trackId);

    this.view.showToast(
      isNowFavorite
        ? `♥ “${track.title}” guardada en favoritos`
        : `“${track.title}” eliminada de favoritos`
    );
  }

  handleToggleFavoriteFromModal() {
    const track = this.model.getModalTrack();
    if (track) this.handleToggleFavorite(track.id);
  }

  /** Refresca el botón de favorito sólo si el modal muestra esa canción. */
  syncModalFavorite(trackId) {
    if (this.model.state.modalOpen && this.model.state.modalTrackId === trackId) {
      this.view.setModalFavorite(this.model.isFavorite(trackId));
    }
  }

  /* =========================================================
     SELECCIÓN Y MODAL
     ========================================================= */

  /** Selecciona una canción (desde la tarjeta o desde el modal). */
  handleSelectTrack(trackId, { play = false } = {}) {
    const track = this.model.setCurrentTrack(trackId);
    if (!track) return;

    this.model.setPlaying(play);
    this._loadOnYoutube(track, play); // suena de verdad si YouTube está listo

    this.syncPlayer();
    this.renderGrid();
    this._syncClock();

    if (play) this.view.showToast(`▶ Reproduciendo “${track.title}”`);
  }

  /**
   * Abre el modal con la canción elegida.
   * El modal tiene SU PROPIA canción: navegar la lírica no interrumpe
   * lo que se esté reproduciendo en la barra inferior.
   */
  handleOpenModal(trackId) {
    const track = this.model.getTrackById(trackId);
    if (!track) return;

    this.model.setModalTrack(trackId);
    this.model.setModalOpen(true);

    this.view.openModal(track, { isFavorite: this.model.isFavorite(trackId) });
    this.syncModalVerse();
  }

  handleCloseModal() {
    this.model.setModalOpen(false); // limpia también modalTrackId
    this.view.closeModal();
    this.view.setActiveVerse(-1);
  }

  /** Botón "Reproducir muestra" dentro del modal. */
  handlePlayFromModal() {
    const modalTrackId = this.model.state.modalTrackId;
    if (!modalTrackId) return;

    // Si ya es la canción actual, sólo alternamos play/pause
    if (this.model.state.currentTrackId === modalTrackId) {
      this.handleTogglePlay();
      return;
    }

    // Si es otra, la movemos al reproductor y arrancamos
    this.handleSelectTrack(modalTrackId, { play: true });
  }

  /* =========================================================
     REPRODUCCIÓN
     ========================================================= */

  handleTogglePlay() {
    if (!this.model.getCurrentTrack()) {
      // Si aún no hay selección, arrancamos con la primera visible
      const first = this.model.getVisibleTracks()[0];
      if (first) this.handleSelectTrack(first.id, { play: true });
      return;
    }

    const willPlay = this.model.togglePlay();

    // Orden directa al reproductor real (si está operativo)
    if (this._ytActive) {
      try {
        if (willPlay) this._yt.playVideo();
        else this._yt.pauseVideo();
      } catch {
        this._onYtError();
      }
    }

    this._syncClock();
    this.syncPlayer();
    this.renderGrid();
  }

  handleSkip(direction) {
    const next = this.model.getAdjacentTrack(direction);
    if (!next) return;

    const wasPlaying = this.model.state.isPlaying;
    this.model.setCurrentTrack(next.id);
    this.model.setPlaying(wasPlaying);

    this._loadOnYoutube(next, wasPlaying);

    this._syncClock();
    this.syncPlayer();
    this.renderGrid();
    this.syncModalVerse();
  }

  handleSeek(ratio) {
    const track = this.model.getCurrentTrack();
    if (!track) return;

    const duration = this.model.state.duration || track.duration;
    const target = Math.max(0, Math.min(ratio, 1)) * duration;

    this.model.setProgress(target);
    this._seekYoutube(target);

    this.syncPlayer();
    this.syncModalVerse();
  }

  handleSeekByStep(seconds) {
    const track = this.model.getCurrentTrack();
    if (!track) return;

    const target = Math.max(0, this.model.state.progress + seconds);
    this.model.setProgress(target);
    this._seekYoutube(target);

    this.syncPlayer();
    this.syncModalVerse();
  }

  handleVolume(value) {
    const volume = this.model.setVolume(value);
    if (this._ytActive) {
      try {
        this._yt.setVolume(Math.round(volume * 100));
      } catch {
        this._onYtError();
      }
    }
  }

  /* ---------------------------------------------------------
     REPRODUCTOR REAL: YOUTUBE IFRAME API
     ---------------------------------------------------------
     · La API se carga en segundo plano: si no llega (sin red,
       bloqueo, etc.) el sitio sigue funcionando con el reloj
       simulado de antes. El patrón MVC no cambia: el estado
       vive en el Modelo y la Vista sólo lo refleja.
     · El host #yt-player está fuera del flujo visual pero nunca
       con display:none, condición que YouTube exige para poder
       reproducir.
     --------------------------------------------------------- */

  /** ¿Podemos dar órdenes al reproductor de YouTube? */
  get _ytActive() {
    return Boolean(this._yt && this._ytReady && !this._ytFallback);
  }

  /** Descarga la IFrame API sin bloquear el arranque de la app. */
  _initYoutube() {
    const fail = () => {
      if (this._ytFallback) return;
      this._ytFallback = true;
      this._ytReady = false;
      this.view.setSourceBadge(
        "demo",
        "YouTube no disponible: reproducción simulada"
      );
    };

    this._apiGuardId = window.setTimeout(fail, 10000);

    // La API puede haberse cargado antes (caché de la sesión)
    if (window.YT?.Player) {
      window.clearTimeout(this._apiGuardId);
      this._createPlayer();
      return;
    }

    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      window.clearTimeout(this._apiGuardId);
      this._createPlayer();
    };

    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.onerror = () => {
      window.clearTimeout(this._apiGuardId);
      fail();
    };
    document.head.appendChild(script);
  }

  /** Instancia el reproductor dentro del host del HTML. */
  _createPlayer() {
    const host = document.getElementById("yt-player");
    if (!host || !window.YT?.Player || this._yt) return;

    try {
      this._yt = new window.YT.Player(host, {
        width: "1",
        height: "1",
        playerVars: {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          playsinline: 1,
          rel: 0,
          modestbranding: 1,
          iv_load_policy: 3,
        },
        events: {
          onReady: (e) => this._onYtReady(e),
          onStateChange: (e) => this._onYtState(e),
          onError: () => this._onYtError(),
        },
      });
    } catch {
      this._yt = null;
      window.clearTimeout(this._apiGuardId);
      this._ytFallback = true;
      this.view.setSourceBadge("demo", "Reproducción simulada");
    }
  }

  /** El player está listo: aplica volumen y la canción pendiente. */
  _onYtReady(event) {
    this._ytReady = true;
    this._ytFallback = false;
    window.clearTimeout(this._apiGuardId);

    this.view.setSourceBadge(
      "YouTube",
      "Reproducción real con los vídeos oficiales de Canserbero"
    );

    try {
      event.target.setVolume(Math.round(this.model.state.volume * 100));
    } catch {
      /* volumen opcional */
    }

    // Canción elegida mientras la API terminaba de cargar
    const track = this._ytPending ?? this.model.getCurrentTrack();
    this._ytPending = null;

    if (!track?.videoId) return;

    try {
      if (this.model.state.isPlaying) this._yt.loadVideoById(track.videoId);
      else this._yt.cueVideoById(track.videoId);
    } catch {
      this._onYtError();
    }
  }

  /** Traduce los estados de YouTube al estado del Modelo. */
  _onYtState(event) {
    const States = window.YT?.PlayerState;
    if (!States) return;

    if (event.data === States.PLAYING) {
      const duration = event.target.getDuration?.();
      if (Number.isFinite(duration) && duration > 0) {
        this.model.setDuration(duration);
      }
      if (!this.model.state.isPlaying) {
        this.model.setPlaying(true);
        this._syncClock();
        this.syncPlayer();
        this.renderGrid();
      }
    } else if (event.data === States.PAUSED) {
      if (this.model.state.isPlaying) {
        this.model.setPlaying(false);
        this._syncClock();
        this.syncPlayer();
        this.renderGrid();
      }
    } else if (event.data === States.ENDED) {
      this.handleSkip(1); // la canción terminó: siguiente
    }
  }

  /** Vídeo retirado, restringido o sin red: vuelta a la simulación. */
  _onYtError() {
    if (this._ytFallback) return;
    this._ytFallback = true;
    this._ytReady = false;

    this.view.setSourceBadge(
      "demo",
      "Vídeo no disponible: reproducción simulada"
    );
    this.view.showToast("⚠ Vídeo no disponible · modo demostración");
    this._syncClock(); // el reloj simulado retoma el control
  }

  /** Carga la pista en YouTube (autoplay o en espera). */
  _loadOnYoutube(track, autoplay) {
    if (!track?.videoId) return;

    // API aún cargando: se guarda para cuando esté lista
    if (!this._ytActive) {
      if (!this._ytFallback) this._ytPending = track;
      return;
    }

    try {
      if (autoplay) this._yt.loadVideoById(track.videoId);
      else this._yt.cueVideoById(track.videoId);
      this._yt.setVolume(Math.round(this.model.state.volume * 100));
    } catch {
      this._onYtError();
    }
  }

  /** Posiciona el vídeo en los segundos indicados. */
  _seekYoutube(seconds) {
    if (!this._ytActive || !Number.isFinite(seconds)) return;
    try {
      this._yt.seekTo(seconds, true);
    } catch {
      this._onYtError();
    }
  }

  /* ---------------------------------------------------------
     RELOJ DE REPRODUCCIÓN
     Mientras hay reproducción corre un intervalo que:
       1) lee tiempo y duración del reproductor real (YouTube), o
       2) avanza el reloj interno del Modelo (modo demostración).
     --------------------------------------------------------- */
  _syncClock() {
    if (this.model.state.isPlaying && !this._clockId) {
      this._lastTick = performance.now();
      this._clockId = window.setInterval(() => this._tick(), 250);
    } else if (!this.model.state.isPlaying && this._clockId) {
      clearInterval(this._clockId);
      this._clockId = null;
    }
  }

  _tick() {
    const now = performance.now();
    const delta = Math.min((now - this._lastTick) / 1000, 1);
    this._lastTick = now;

    if (this._ytActive) {
      // Fuente de verdad: el reproductor de YouTube
      try {
        const duration = this._yt.getDuration?.();
        const current = this._yt.getCurrentTime?.();

        if (Number.isFinite(duration) && duration > 0) {
          this.model.setDuration(duration);
        }
        if (Number.isFinite(current)) this.model.setProgress(current);
      } catch {
        this._onYtError();
        return;
      }

      this.syncPlayer();
      this.syncModalVerse();
      return;
    }

    // Fallback: reloj interno (la canción "no suena", pero todo funciona)
    const finished = this.model.tick(delta);

    this.syncPlayer();
    this.syncModalVerse();

    if (finished) this.handleSkip(1); // avanza automático
  }

  /* ---------------------------------------------------------
     SINCRONIZACIÓN LETRA ↔ REPRODUCCIÓN
     --------------------------------------------------------- */
  syncModalVerse() {
    if (!this.model.state.modalOpen) return;
    const index = this.model.computeHighlightIndex();
    if (index !== this.model.state.highlightIndex) {
      this.model.state.highlightIndex = index;
      this.view.setActiveVerse(index);
    }
  }

  /* =========================================================
     ORÁCULO LÍRICO
     ========================================================= */

  /** Genera una frase aleatoria (con o sin animación de entrada). */
  drawQuote(animate = true) {
    this._currentQuote = this.model.getRandomQuote();
    this.view.renderQuote(this._currentQuote, animate);
  }

  handleDrawQuote() {
    this.drawQuote(true);
  }

  /** Copia la frase al portapapeles y muestra un toast. */
  async handleCopyQuote() {
    if (!this._currentQuote) return;

    const text = `“${this._currentQuote.text}” — Canserbero`;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        this._copyFallback(text);
      }
      this.view.showToast("✓ Frase copiada al portapapeles");
    } catch {
      this._copyFallback(text);
      this.view.showToast("✓ Frase copiada al portapapeles");
    }
  }

  /** Fallback para navegadores sin Clipboard API (o contextos no seguros). */
  _copyFallback(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;opacity:0;top:0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
    } catch {
      /* silencio */
    }
    document.body.removeChild(ta);
  }
}
