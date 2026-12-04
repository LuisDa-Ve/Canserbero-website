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

    /** Reloj de reproducción sincronizado con el audio local. */
    this._clockId = null;
    this._lastTick = 0;

    /* --- Reproducción real vía <audio> HTML5 (archivos locales) --- */
    this._audio = null; // instancia de HTMLAudioElement
    this._audioReady = false; // el elemento ya puede recibir órdenes
    this._audioFallback = false; // el navegador no pudo crear el reproductor
    this._audioBlocked = new Set();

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
    view.setAlbums(model.getAllAlbums());

    // El Controlador entrega TODOS sus handlers a la Vista
    view.bindEvents({
      onSearch: (q) => this.handleSearch(q),
      onFilter: (id) => this.handleFilter(id),
      onToggleFavorite: (id) => this.handleToggleFavorite(id),
      onSelectTrack: (id, opts) => this.handleSelectTrack(id, opts),
      onOpenModal: (id) => this.handleOpenModal(id),
      onCloseModal: () => this.handleCloseModal(),
      onTogglePlay: () => this.handleTogglePlay(),
      onPlay: () => this.handlePlay(),
      onPause: () => this.handlePause(),
      onPlayFromModal: () => this.handlePlayFromModal(),
      onToggleFavoriteFromModal: () => this.handleToggleFavoriteFromModal(),
      onPrev: () => this.handleSkip(-1),
      onNext: () => this.handleSkip(1),
      onSeek: (ratio) => this.handleSeek(ratio),
      onSeekByStep: (sec) => this.handleSeekByStep(sec),
      onSeekTo: (sec) => this.handleSeekTo(sec),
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

    // Crea el elemento <audio> (no bloquea la MVC)
    this.view.setSourceBadge("conectando…", "Preparando reproducción de audio local");
    this._initAudio();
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
    const { isPlaying, progress, volume } = this.model.state;
    const duration = this.model.state.duration || track?.duration || 0;

    const payload = { isPlaying, progress, duration, volume, album };

    this.view.updatePlayer(track, payload);

    // Media Session: metadatos y estado para el bloqueo de pantalla
    this.view.updateMediaSession(track, payload);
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
    this._loadAudio(track, play); // suena de verdad si el archivo local está disponible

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

    const currentTrack = this.model.getCurrentTrack();
    if (currentTrack.audioUrl && this._audioBlocked.has(currentTrack.audioUrl)) {
      this.view.showToast(`El archivo local de «${currentTrack.title}» no se pudo cargar`);
      return;
    }

    const willPlay = this._audioActive
      ? this._audio.paused
      : !this.model.state.isPlaying;
    this.model.setPlaying(willPlay);

    if (willPlay && !this._audioActive) {
      this.model.setPlaying(false);
      this.view.showToast("El reproductor de audio local no está disponible");
      this._syncClock();
      this.syncPlayer();
      this.renderGrid();
      return;
    }

    // Orden directa al reproductor real (si está operativo)
    if (this._audioActive) {
      try {
        if (willPlay) {
          const playPromise = this._audio.play();
          if (playPromise?.catch) {
            playPromise.catch(() => {
              if (this._audio.error) {
                this._onAudioError(currentTrack.audioUrl);
                return;
              }

              this.model.setPlaying(false);
              this.view.setSourceBadge(
                "Local",
                "Audio local listo; pulsa reproducir para volver a intentarlo"
              );
              this._syncClock();
              this.syncPlayer();
              this.renderGrid();
            });
          }
        } else {
          this._audio.pause();
        }
      } catch {
        this._onAudioFailure("No se pudo controlar el reproductor de audio local");
      }
    }

    this._syncClock();
    this.syncPlayer();
    this.renderGrid();
  }

  /** Arranca la reproducción si aún no está sonando (Media Session). */
  handlePlay() {
    if (!this.model.getCurrentTrack()) {
      // Sin selección: arrancamos con la primera visible
      const first = this.model.getVisibleTracks()[0];
      if (first) this.handleSelectTrack(first.id, { play: true });
      return;
    }
    if (this._audioActive && !this._audio.paused) return;
    if (!this._audioActive && this.model.state.isPlaying) return;
    if (this.model.state.isPlaying) this.model.setPlaying(false);
    this.handleTogglePlay();
  }

  /** Pausa si está sonando (Media Session / botón "stop"). */
  handlePause() {
    const isPlaying = this._audioActive
      ? !this._audio.paused
      : this.model.state.isPlaying;
    if (!isPlaying) return;
    this.handleTogglePlay();
  }

  handleSkip(direction) {
    const next = this.model.getAdjacentTrack(direction);
    if (!next) return;

    const wasPlaying = this.model.state.isPlaying;
    this.model.setCurrentTrack(next.id);
    this.model.setPlaying(wasPlaying);

    this._loadAudio(next, wasPlaying);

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
    this._seekAudio(target);

    this.syncPlayer();
    this.syncModalVerse();
  }

  handleSeekByStep(seconds) {
    const track = this.model.getCurrentTrack();
    if (!track) return;

    const target = Math.max(0, this.model.state.progress + seconds);
    this.model.setProgress(target);
    this._seekAudio(target);

    this.syncPlayer();
    this.syncModalVerse();
  }

  /** Salto absoluto a unos segundos concretos (Media Session "seekto"). */
  handleSeekTo(seconds) {
    const track = this.model.getCurrentTrack();
    if (!track || !Number.isFinite(seconds)) return;

    const duration = this.model.state.duration || track.duration;
    const target = Math.max(0, Math.min(seconds, duration || seconds));

    this.model.setProgress(target);
    this._seekAudio(target);

    this.syncPlayer();
    this.syncModalVerse();
  }

  handleVolume(value) {
    const volume = this.model.setVolume(value);
    if (this._audioActive) {
      try {
        this._audio.volume = volume;
      } catch {
        /* El volumen es cosmético: un fallo aquí no debe
           silenciar el reproductor del resto del sitio. */
      }
    }
  }

  /* ---------------------------------------------------------
     REPRODUCTOR REAL: AUDIO LOCAL (HTML5 <audio>)
     ---------------------------------------------------------
     · El elemento <audio> se crea al arrancar; el audio se
       reproduce desde los archivos locales. El patrón MVC no cambia: el estado vive en el
       Modelo y la Vista sólo lo refleja.
     --------------------------------------------------------- */

  /** ¿Podemos dar órdenes al reproductor de audio local? */
  get _audioActive() {
    if (!this._audio || !this._audioReady || this._audioFallback) return false;

    // Un archivo concreto puede fallar sin afectar las demás pistas.
    const current = this.model.getCurrentTrack();
    return !(current?.audioUrl && this._audioBlocked.has(current.audioUrl));
  }

  /** Refleja en el badge de dónde sale el sonido de la pista actual. */
  _syncSourceBadge(track) {
    if (this._audioFallback || !this._audioReady) return;

    if (track?.audioUrl && this._audioBlocked.has(track.audioUrl)) {
      this.view.setSourceBadge(
        "Error",
        `No se pudo cargar el archivo local de «${track.title}»`
      );
    } else {
      this.view.setSourceBadge(
        "Local",
        "Reproducción real desde /covers (archivo MP3/M4A)"
      );
    }
  }

  /** Crea el elemento <audio> y sus eventos de ciclo de vida. */
  _initAudio() {
    // Fallo global del audio: no hay soporte en el navegador.
    const fail = () =>
      this._onAudioFailure("El navegador no pudo crear el reproductor de audio local");

    // El elemento puede haberse creado antes (caché de la sesión)
    if (this._audio) {
      this._audioReady = true;
      return;
    }

    try {
      this._audio = new Audio();
      this._audio.preload = "auto";
      this._audio.volume = this.model.state.volume;
      this._audioReady = true;
      this.view.setSourceBadge(
        "Local",
        "Reproducción desde archivos MP3/M4A locales"
      );

      this._audio.addEventListener("loadedmetadata", () => {
        const track = this.model.getCurrentTrack();
        if (
          !track?.audioUrl ||
          new URL(track.audioUrl, document.baseURI).href !== this._audio.currentSrc
        ) {
          return;
        }

        const duration = this._audio.duration;
        if (Number.isFinite(duration) && duration > 0) {
          this.model.setDuration(duration);
        }
        this.syncPlayer();
        this._syncClock();
      });

      this._audio.addEventListener("ended", () => {
        this.handleSkip(1); // la canción terminó: siguiente
      });

      this._audio.addEventListener("timeupdate", () => {
        if (!this._audioActive) return;
        const currentTime = this._audio.currentTime;
        if (!Number.isFinite(currentTime)) return;
        this.model.setProgress(currentTime);
        this.syncPlayer();
        this.syncModalVerse();
      });

      this._audio.addEventListener("error", () => {
        const currentSrc = this._audio.currentSrc;
        const track = this.model.getCurrentTrack();
        if (
          track?.audioUrl &&
          new URL(track.audioUrl, document.baseURI).href === currentSrc
        ) {
          this._onAudioError(track.audioUrl);
        }
      });
    } catch {
      this._audio = null;
      fail();
    }
  }

  /* ---------------------------------------------------------
     FALLOS DE ARCHIVO (por pista) vs FALLOS DE ELEMENTO (globales)
     ---------------------------------------------------------
     · error → _onAudioError: afecta sólo al archivo en curso.
     · Excepciones del propio elemento → _onAudioFailure.
     --------------------------------------------------------- */

  /** Un archivo concreto no se pudo reproducir. */
  _onAudioError(url) {
    // Sin elemento operativo esto ya no es "un archivo": es el reproductor.
    if (!this._audio || !this._audioReady || this._audioFallback) {
      this._onAudioFailure("El reproductor de audio local dejó de estar disponible");
      return;
    }

    // Ya estaba bloqueado: no volvemos a avisar.
    if (this._audioBlocked.has(url)) return;

    this._audioBlocked.add(url);

    const track =
      this.model.getAllTracks().find((t) => t.audioUrl === url) ??
      this.model.getCurrentTrack();

    const title = track?.title ?? "Este archivo";
    this.model.setPlaying(false);
    this._audio.pause();

    this.view.setSourceBadge("Error", `No se pudo cargar el archivo local de «${title}»`);
    this.syncPlayer();
    this.renderGrid();

    this.view.showToast(`El archivo local de «${title}» no se pudo cargar`);

    this._syncClock();
  }

  /** Fallo del elemento en sí: informa que no hay reproducción local disponible. */
  _onAudioFailure(message) {
    if (this._audioFallback) return;
    this._audioFallback = true;
    this._audioReady = false;
    this.model.setPlaying(false);

    this.view.setSourceBadge("Error", message);
    this.view.showToast(`⚠ ${message}`);
    this._syncClock();
    this.syncPlayer();
    this.renderGrid();
  }

  /** Carga el archivo en el elemento <audio> (autoplay o en espera). */
  _loadAudio(track, autoplay) {
    if (!track.audioUrl) {
      this.model.setPlaying(false);
      this.view.setSourceBadge("Error", "Esta canción no tiene un archivo local");
      this.view.showToast(`No hay archivo local para «${track.title}»`);
      this.syncPlayer();
      this.renderGrid();
      this._syncClock();
      return;
    }

    if (this._audioBlocked.has(track.audioUrl)) {
      this.model.setPlaying(false);
      this._syncSourceBadge(track);
      this.syncPlayer();
      this.renderGrid();
      this._syncClock();
      return;
    }

    if (!this._audioActive) {
      this.model.setPlaying(false);
      this.view.showToast("El reproductor de audio local no está disponible");
      this.syncPlayer();
      this.renderGrid();
      this._syncClock();
      return;
    }

    const absolute = new URL(track.audioUrl, document.baseURI).href;

    try {
      if (this._audio.src !== absolute) {
        this._audio.src = absolute;
      }

      this._playLocalAudio(track, autoplay);
    } catch {
      this._onAudioFailure("El reproductor de audio local dejó de estar disponible");
    }
  }

  _playLocalAudio(track, autoplay) {
    const shouldPlay =
      autoplay &&
      this.model.state.isPlaying &&
      this.model.getCurrentTrack()?.id === track.id;

    if (shouldPlay) {
      const playPromise = this._audio.play();
      if (playPromise?.catch) {
        playPromise.catch(() => {
          if (this.model.getCurrentTrack()?.id !== track.id) return;
          if (this._audio.error) {
            this._onAudioError(track.audioUrl);
            return;
          }

          this.model.setPlaying(false);
          this.view.setSourceBadge(
            "Local",
            "Audio local listo; pulsa reproducir para volver a intentarlo"
          );
          this._syncClock();
          this.syncPlayer();
          this.renderGrid();
        });
      }
    } else {
      this._audio.pause();
    }

    this._syncSourceBadge(track);
  }

  /** Posiciona el audio en los segundos indicados. */
  _seekAudio(seconds) {
    if (!this._audioActive || !Number.isFinite(seconds)) return;
    try {
      this._audio.currentTime = seconds;
    } catch {
      this._onAudioFailure("El reproductor de audio local dejó de estar disponible");
    }
  }

  /* ---------------------------------------------------------
     RELOJ DE REPRODUCCIÓN
     Mientras hay reproducción corre un intervalo que:
      1) lee tiempo y duración del elemento <audio> local, o
      2) avanza el reloj interno como último recurso.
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

    if (this._audioActive) {
      // Fuente de verdad: el elemento <audio> local
      try {
        const duration = this._audio.duration;
        const current = this._audio.currentTime;

        if (Number.isFinite(duration) && duration > 0) {
          this.model.setDuration(duration);
        }
        if (Number.isFinite(current)) this.model.setProgress(current);
      } catch {
        this._onAudioFailure("El reproductor de audio local dejó de estar disponible");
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
