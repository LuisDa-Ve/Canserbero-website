/* =============================================================
   MusicView.js — VISTA (patrón MVC)
   ------------------------------------------------------------
   RESPONSABILIDAD ÚNICA: manipular el DOM.
   · Renderiza tarjetas, filtros, modal, reproductor y timeline.
   · Traduce el ESTADO del Modelo en marcado HTML.
   · NO contiene lógica de negocio: sólo expone métodos públicos
     que el Controlador invoca y emite callbacks vía bindEvents().
   ============================================================= */

export class MusicView {
  constructor() {
    /* --------- Referencias cacheadas (una sola lectura) --------- */
    this.el = {
      navbar: document.getElementById("navbar"),
      navToggle: document.getElementById("nav-toggle"),
      navMenu: document.getElementById("nav-menu"),
      navLinks: [...document.querySelectorAll(".navbar__link")],

      searchInput: document.getElementById("search-input"),
      searchClear: document.getElementById("search-clear"),

      filters: document.getElementById("filters"),
      grid: document.getElementById("track-grid"),
      empty: document.getElementById("empty-state"),
      count: document.getElementById("result-count"),

      oracleText: document.getElementById("oracle-text"),
      oracleSource: document.getElementById("oracle-source"),
      oracleDraw: document.getElementById("oracle-draw"),
      oracleCopy: document.getElementById("oracle-copy"),
      oracleCard: document.getElementById("oracle-card"),

      timeline: document.getElementById("timeline"),

      player: document.getElementById("player"),
      progress: document.getElementById("player-progress"),
      progressFill: document.getElementById("player-progress-fill"),
      cover: document.getElementById("player-cover"),
      coverImg: document.getElementById("player-cover-img"),
      coverMark: document.getElementById("player-cover-mark"),
      title: document.getElementById("player-title"),
      album: document.getElementById("player-album"),
      prev: document.getElementById("player-prev"),
      play: document.getElementById("player-play"),
      next: document.getElementById("player-next"),
      time: document.getElementById("player-time"),
      volume: document.getElementById("player-volume"),
      badge: document.getElementById("player-badge"),
      ytLink: document.getElementById("player-yt"),

      modal: document.getElementById("track-modal"),
      modalDialog: document.querySelector(".modal__dialog"),
      modalCover: document.getElementById("modal-cover"),
      modalCoverImg: document.getElementById("modal-cover-img"),
      modalCoverMark: document.getElementById("modal-cover-mark"),
      modalYt: document.getElementById("modal-yt"),
      modalMeta: document.getElementById("modal-meta"),
      modalTitle: document.getElementById("modal-title"),
      modalIdea: document.getElementById("modal-idea"),
      modalVerses: document.getElementById("modal-verses"),
      modalHighlightBlock: document.getElementById("modal-highlight-block"),
      modalContext: document.getElementById("modal-context"),
      modalTags: document.getElementById("modal-tags"),
      modalPlay: document.getElementById("modal-play"),
      modalFav: document.getElementById("modal-fav"),
      modalFavLabel: document.getElementById("modal-fav-label"),

      toast: document.getElementById("toast"),
    };

    this._toastTimer = null;
    this._lastFocused = null;
    this._msTrackId = null; // última pista publicada en Media Session
  }

  /* =========================================================
     ENLACE DE EVENTOS
     El Controlador entrega sus handlers; la Vista sólo decide
     QUÉ elemento dispara cada uno.
     ========================================================= */
  bindEvents(handlers) {
    const { el } = this;

    /* --- Navegación --- */
    el.navToggle?.addEventListener("click", () => {
      const isOpen = el.navMenu.classList.toggle("is-open");
      el.navToggle.setAttribute("aria-expanded", String(isOpen));
    });

    el.navLinks.forEach((link) =>
      link.addEventListener("click", () => {
        el.navMenu.classList.remove("is-open");
        el.navToggle?.setAttribute("aria-expanded", "false");
      })
    );

    /* --- Búsqueda en tiempo real --- */
    el.searchInput?.addEventListener("input", (e) => {
      handlers.onSearch(e.target.value);
      el.searchClear.hidden = e.target.value.length === 0;
    });

    el.searchClear?.addEventListener("click", () => {
      el.searchInput.value = "";
      el.searchClear.hidden = true;
      handlers.onSearch("");
      el.searchInput.focus();
    });

    /* --- Filtros (delegación por ser elementos dinámicos) --- */
    el.filters?.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-filter]");
      if (chip) handlers.onFilter(chip.dataset.filter);
    });

    /* --- Grid de canciones (delegación) --- */
    el.grid?.addEventListener("click", (e) => {
      const card = e.target.closest("[data-id]");
      if (!card) return;

      const action = e.target.closest("[data-action]")?.dataset.action;

      if (action === "like") handlers.onToggleFavorite(card.dataset.id);
      else if (action === "play") handlers.onSelectTrack(card.dataset.id, { play: true });
      else if (action === "open") handlers.onOpenModal(card.dataset.id);
      // Clic en el cuerpo de la tarjeta → abrir modal
      else if (!action) handlers.onOpenModal(card.dataset.id);
    });

    /* --- Oráculo --- */
    el.oracleDraw?.addEventListener("click", handlers.onDrawQuote);
    el.oracleCopy?.addEventListener("click", handlers.onCopyQuote);

    /* --- Reproductor --- */
    el.play?.addEventListener("click", handlers.onTogglePlay);
    el.prev?.addEventListener("click", handlers.onPrev);
    el.next?.addEventListener("click", handlers.onNext);

    el.progress?.addEventListener("click", (e) => {
      const ratio = e.offsetX / el.progress.clientWidth;
      handlers.onSeek(ratio);
    });

    el.progress?.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        handlers.onSeekByStep(e.key === "ArrowRight" ? 5 : -5);
      }
    });

    el.volume?.addEventListener("input", (e) =>
      handlers.onVolume(Number(e.target.value) / 100)
    );

    /* --- Modal --- */
    el.modal?.querySelectorAll("[data-modal-close]").forEach((node) =>
      node.addEventListener("click", handlers.onCloseModal)
    );
    el.modalPlay?.addEventListener("click", handlers.onPlayFromModal);
    el.modalFav?.addEventListener("click", handlers.onToggleFavoriteFromModal);

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !el.modal.hidden) handlers.onCloseModal();
    });

    /* --- Scroll y revelado --- */
    window.addEventListener("scroll", () => this._onScroll(), { passive: true });
    this._initReveal();
    this._onScroll();

    /* --- Botones del sistema (bloqueo de pantalla / medios) --- */
    this.bindMediaSession(handlers);
  }

  /* =========================================================
     MÉTODOS DE RENDER
     ========================================================= */

  /** Pinta los chips de filtro con sus contadores. */
  renderFilters(filters, activeId, counts) {
    this.el.filters.innerHTML = filters
      .map((f) => {
        const active = f.id === activeId ? " is-active" : "";
        const n = counts[f.id];
        const counter =
          typeof n === "number" ? `<span class="filter-chip__count">${n}</span>` : "";
        return `
          <button
            type="button"
            class="filter-chip${active}"
            data-filter="${f.id}"
            aria-pressed="${f.id === activeId}"
          >
            ${f.label}${counter}
          </button>`;
      })
      .join("");
  }

  /**
   * Pinta el grid de canciones.
   * @param {Array} tracks      lista ya filtrada por el Modelo
   * @param {Object} opts       { favorites:Set, currentTrackId, isPlaying }
   */
  renderTracks(tracks, opts = {}) {
    const { favorites = new Set(), currentTrackId = null, isPlaying = false } = opts;

    this.el.grid.innerHTML = tracks
      .map((track, i) => {
        const album = this._albumMeta(track.album);
        const isFavorite = favorites.has(track.id);
        const isCurrent = track.id === currentTrackId;

        return `
        <article
          class="track-card${isCurrent ? " is-current" : ""}${
            isCurrent && isPlaying ? " is-playing" : ""
          }"
          data-id="${track.id}"
          style="--cover:${album.cover}; animation-delay:${Math.min(i * 45, 360)}ms"
        >
          <div class="track-card__cover">
            ${this._coverImg(album, track.title, track.image)}
            <span class="track-card__initials">${album.initials}</span>
            <span class="track-card__album-tag">${album.label} · ${track.year}</span>
            <span class="track-card__playing" aria-hidden="true"><i></i><i></i><i></i></span>
            <button
              class="cover-play"
              type="button"
              data-action="play"
              aria-label="Reproducir ${this._esc(track.title)}"
            >
              <svg class="icon" aria-hidden="true"><use href="#i-play"></use></svg>
            </button>
          </div>

          <div class="track-card__body">
            <p class="track-card__meta">
              <span>${track.year}</span><span>${album.label}</span>
            </p>
            <h3 class="track-card__title">${this._esc(track.title)}</h3>
            <p class="track-card__idea">${this._esc(track.idea)}</p>

            <div class="track-card__footer">
              <span class="track-card__duration">${this.formatTime(track.duration)}</span>
              <button
                class="btn-like${isFavorite ? " is-active" : ""}"
                type="button"
                data-action="like"
                aria-pressed="${isFavorite}"
              >
                <svg class="icon" aria-hidden="true"><use href="#i-heart"></use></svg>
                ${isFavorite ? "Guardada" : "Me gusta"}
              </button>
              <button class="btn-lyrics" type="button" data-action="open">
                Letra &amp; análisis
              </button>
            </div>
          </div>
        </article>`;
      })
      .join("");

    // Estado vacío
    const isEmpty = tracks.length === 0;
    this.el.empty.hidden = !isEmpty;
    this.el.grid.hidden = isEmpty;

    // Si una portada no carga (archivo ausente), se retira y queda
    // el gradiente tipográfico de respaldo.
    this.el.grid.querySelectorAll("img[data-cover]").forEach((img) => {
      const drop = () => img.remove();
      img.addEventListener("error", drop, { once: true });
      if (img.complete && img.naturalWidth === 0) drop();
    });
  }

  /** Actualiza el contador de resultados. */
  updateCount(visible, total) {
    this.el.count.textContent =
      visible === total
        ? `${total} canciones`
        : `${visible} de ${total} canciones`;
  }

  /* ------------------------ MODAL ------------------------ */

  /** Abiere el modal con los datos de la canción. */
  openModal(track, { isFavorite } = {}) {
    const album = this._albumMeta(track.album);
    const modal = this.el;

    this._lastFocused = document.activeElement;

    modal.modalCover.style.setProperty("--cover", album.cover);
    modal.modalCoverMark.textContent = album.initials;
    this._paintCover(modal.modalCoverImg, album, track.image);
    this._setYtLink(modal.modalYt, track);
    modal.modalMeta.textContent = `${album.label} · ${track.year} · ${this.formatTime(track.duration)}`;
    modal.modalTitle.textContent = track.title;
    modal.modalIdea.textContent = track.idea;
    modal.modalContext.textContent = track.context;

    // Versos destacados (pueden no existir)
    if (track.highlight?.length) {
      modal.modalHighlightBlock.hidden = false;
      modal.modalVerses.innerHTML = track.highlight
        .map((line) => `<p class="modal__verse">${this._esc(line)}</p>`)
        .join("");
    } else {
      modal.modalHighlightBlock.hidden = true;
      modal.modalVerses.innerHTML = "";
    }

    modal.modalTags.innerHTML = track.tags
      .map((t) => `<span class="modal__tag">${this._esc(t)}</span>`)
      .join("");

    this.setModalFavorite(isFavorite);

    modal.modal.hidden = false;
    document.body.style.overflow = "hidden";
    modal.modalDialog.focus();
  }

  /** Cierra el modal y restaura el foco. */
  closeModal() {
    this.el.modal.hidden = true;
    document.body.style.overflow = "";
    this._lastFocused?.focus?.();
  }

  /** Refresca sólo el estado visual del botón de favorito del modal. */
  setModalFavorite(isFavorite) {
    const btn = this.el.modalFav;
    btn.classList.toggle("btn--primary", isFavorite);
    btn.classList.toggle("btn--ghost", !isFavorite);
    btn.setAttribute("aria-pressed", String(isFavorite));
    this.el.modalFavLabel.textContent = isFavorite
      ? "Guardada en favoritos"
      : "Guardar en favoritos";
  }

  /**
   * Resalta el verso sincronizado con la reproducción.
   * @param {number} index índice del verso (-1 para ninguno)
   */
  setActiveVerse(index) {
    const verses = this.el.modalVerses.children;
    for (let i = 0; i < verses.length; i++) {
      verses[i].classList.toggle("is-active", i === index);
    }
  }

  /* -------------------- REPRODUCTOR -------------------- */

  /** Sincroniza toda la barra inferior con el estado del Modelo. */
  updatePlayer(track, { isPlaying, progress, duration = 0, volume, album }) {
    const { el } = this;

    el.player.dataset.state = isPlaying ? "playing" : track ? "paused" : "idle";

    if (track) {
      el.title.textContent = track.title;
      el.album.textContent = `${album.label} · ${track.year} · Canserbero`;
      el.cover.style.setProperty("--cover", album.cover);
      el.coverMark.textContent = album.initials;
      this._paintCover(el.coverImg, album, track.image);
      this._setYtLink(el.ytLink, track);
      el.play.setAttribute("aria-label", isPlaying ? "Pausar" : "Reproducir");
    } else {
      el.ytLink.hidden = true; // sin canción no hay vídeo que abrir
    }

    this.updateProgress(progress, duration);
    el.volume.value = String(Math.round(volume * 100));
  }

  /**
   * Indica de dónde sale el sonido: "Local", "YouTube" o "demo".
   * El Controlador lo llama al conectar/desconectar el reproductor.
   */
  setSourceBadge(text, title) {
    if (!this.el.badge) return;
    this.el.badge.textContent = text;
    this.el.badge.title = title;
    this.el.badge.dataset.source =
      text === "Local" ? "local" : text === "YouTube" ? "youtube" : "demo";
  }

  /** Apunta el enlace "Ver vídeo" al vídeo oficial (o lo oculta). */
  _setYtLink(anchor, track) {
    if (!anchor) return;
    if (track?.videoId) {
      anchor.href = `https://www.youtube.com/watch?v=${encodeURIComponent(track.videoId)}`;
      anchor.hidden = false;
    } else {
      anchor.hidden = true;
    }
  }

  /**
   * Pinta la portada real sobre el gradiente de respaldo.
   * Si el álbum no tiene imagen, se limpia el <img> y queda el gradiente.
   */
  _paintCover(imgEl, album, imageOverride) {
    if (!imgEl) return;

    const src = imageOverride ?? album?.image;
    if (!src) {
      imgEl.hidden = true;
      imgEl.removeAttribute("src");
      return;
    }

    imgEl.onerror = () => {
      imgEl.hidden = true;
      imgEl.removeAttribute("src");
    };
    imgEl.hidden = false;
    imgEl.src = src;
  }

  /** Markup de portada para las tarjetas (con respaldo si falla). */
  _coverImg(album, title, imageOverride) {
    const src = imageOverride ?? album?.image;
    if (!src) return "";
    return `<img
      class="cover-img"
      src="${this._esc(src)}"
      alt="Portada de ${this._esc(album?.label ?? "")} — ${this._esc(title)}"
      loading="lazy"
      decoding="async"
      data-cover
    />`;
  }

  /** Actualiza barra de progreso y tiempos. */
  updateProgress(progress, duration) {
    const pct = duration ? (progress / duration) * 100 : 0;
    this.el.progressFill.style.width = `${pct}%`;
    this.el.progress.setAttribute("aria-valuenow", String(Math.round(pct)));
    this.el.time.textContent = `${this.formatTime(progress)} / ${this.formatTime(duration)}`;
  }

  /* -------------------- ORÁCULO -------------------- */

  /** Muestra una frase con una micro-animación de refresco. */
  renderQuote(quote, animate = true) {
    const { oracleText, oracleSource, oracleCard } = this.el;

    const paint = () => {
      oracleText.textContent = `“${quote.text}”`;
      oracleSource.textContent = `— ${quote.source}`;
      oracleText.classList.remove("is-refreshing");
      oracleCard.classList.remove("is-refreshing");
      this.el.oracleCopy.disabled = false;
    };

    if (!animate) {
      paint();
      return;
    }

    oracleText.classList.add("is-refreshing");
    oracleCard.classList.add("is-refreshing");
    window.setTimeout(paint, 220);
  }

  /* -------------------- TIMELINE -------------------- */

  /** Pinta la línea de tiempo del legado. */
  renderTimeline(items) {
    this.el.timeline.innerHTML = items
      .map(
        (item) => `
        <li class="timeline__item">
          <span class="timeline__dot" aria-hidden="true"></span>
          <span class="timeline__year">${item.year}</span>
          <div class="timeline__card">
            <h3 class="timeline__title">${this._esc(item.title)}</h3>
            <p class="timeline__text">${this._esc(item.text)}</p>
            ${item.badge ? `<span class="timeline__badge">${this._esc(item.badge)}</span>` : ""}
          </div>
        </li>`
      )
      .join("");
  }

  /* -------------------- TOAST -------------------- */

  /** Notificación efímera de confirmación (sólo texto). */
  showToast(message) {
    const { toast } = this.el;
    toast.className = "toast";
    toast.textContent = message;
    this._revealToast(2400);
  }

  /**
   * Toast con un enlace accionable (p. ej. "Ver en YouTube").
   * Se queda más tiempo en pantalla para que dé tiempo a pulsarlo.
   */
  showToastLink(message, { href, label = "Abrir", duration = 7000 } = {}) {
    const { toast } = this.el;
    toast.className = "toast is-link";
    toast.textContent = "";
    toast.append(document.createTextNode(`${message} `));

    if (href) {
      const link = document.createElement("a");
      link.className = "toast__link";
      link.href = href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = label;
      toast.append(link);
    }

    this._revealToast(duration);
  }

  /** Muestra el toast ya montado (doble rAF para disparar la transición). */
  _revealToast(duration) {
    const { toast } = this.el;
    toast.hidden = false;

    requestAnimationFrame(() =>
      requestAnimationFrame(() => toast.classList.add("is-visible"))
    );

    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      toast.classList.remove("is-visible");
      setTimeout(() => (toast.hidden = true), 340);
    }, duration);
  }

  /* --------------- MEDIA SESSION API ---------------
     Permite controlar la reproducción desde el bloqueo de
     pantalla / centros de medios del navegador, sin importar
     cuál sea. La Vista sólo toca navigator.mediaSession; la
     decisión de QUÉ reproduce sigue en el Controlador.
     ------------------------------------------------ */

  /** Registra los botones del sistema (una sola vez). */
  bindMediaSession(handlers) {
    if (!("mediaSession" in navigator)) return;

    const set = (action, fn) => {
      try {
        navigator.mediaSession.setActionHandler(action, fn);
      } catch {
        /* Acción no soportada por este navegador: se ignora */
      }
    };

    set("play", () => handlers.onPlay?.());
    set("pause", () => handlers.onPause?.());
    set("stop", () => handlers.onPause?.());
    set("previoustrack", () => handlers.onPrev?.());
    set("nexttrack", () => handlers.onNext?.());
    set("seekbackward", (details) =>
      handlers.onSeekByStep?.(-(details?.seekOffset ?? 10))
    );
    set("seekforward", (details) =>
      handlers.onSeekByStep?.(details?.seekOffset ?? 10)
    );
    set("seekto", (details) => {
      if (Number.isFinite(details?.seekTime)) handlers.onSeekTo?.(details.seekTime);
    });
  }

  /**
   * Pinta metadatos, estado y barra de posición en el sistema.
   * Se invoca desde el Controlador en cada syncPlayer().
   */
  updateMediaSession(track, { isPlaying = false, progress = 0, duration = 0, album } = {}) {
    if (!("mediaSession" in navigator)) return;

    const ms = navigator.mediaSession;

    try {
      if (!track) {
        ms.playbackState = "none";
        if (this._msTrackId) {
          ms.metadata = null;
          this._msTrackId = null;
        }
        return;
      }

      // Los metadatos sólo cambian al cambiar de pista (evita
      // construir un MediaMetadata cada 250 ms).
      if (this._msTrackId !== track.id && typeof MediaMetadata !== "undefined") {
        this._msTrackId = track.id;
        ms.metadata = new MediaMetadata({
          title: track.title,
          artist: "Canserbero",
          album: album?.label ? `${album.label} (${track.year})` : "Discografía",
          artwork: this._mediaArtwork(album),
        });
      }

      ms.playbackState = isPlaying ? "playing" : "paused";

      if (duration > 0 && typeof ms.setPositionState === "function") {
        ms.setPositionState({
          duration,
          position: Math.max(0, Math.min(progress, duration)),
          playbackRate: 1,
        });
      }
    } catch {
      /* Media Session parcialmente soportado: no rompemos la UI */
    }
  }

  /** URL absoluta + tipo MIME de la portada para el artwork. */
  _mediaArtwork(album) {
    if (!album?.image) return [];

    let src;
    try {
      src = new URL(album.image, document.baseURI).href;
    } catch {
      return [];
    }

    const type = /\.jpe?g$/i.test(album.image)
      ? "image/jpeg"
      : /\.webp$/i.test(album.image)
        ? "image/webp"
        : /\.png$/i.test(album.image)
          ? "image/png"
          : null;

    const entry = { src, sizes: "512x512" };
    if (type) entry.type = type;
    return [entry];
  }

  /* =========================================================
     UTILIDADES INTERNAS DE PRESENTACIÓN
     ========================================================= */

  _albumMeta(albumId) {
    // La Vista no debe consultar el Modelo por datos crudos,
    // pero reutilizamos el catálogo inyectado en init().
    return this._albums?.[albumId] ?? { label: "—", initials: "C", cover: "#111" };
  }

  /** Inyecta el catálogo de álbumes (evita acoplamiento con el Modelo). */
  setAlbums(albums) {
    this._albums = albums;
  }

  formatTime(seconds) {
    const s = Math.max(0, Math.floor(seconds || 0));
    const m = Math.floor(s / 60);
    const r = String(s % 60).padStart(2, "0");
    return `${m}:${r}`;
  }

  /** Escapa HTML para evitar inyección de marcado. */
  _esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ------------- Scroll: navbar + enlace activo ------------- */

  _onScroll() {
    const y = window.scrollY;
    this.el.navbar.classList.toggle("is-scrolled", y > 30);

    // Resalta el enlace de la sección visible
    const sections = ["inicio", "discografia", "oraculo", "legado"];
    let current = "inicio";

    for (const id of sections) {
      const node = document.getElementById(id);
      if (node && node.offsetTop - 140 <= y) current = id;
    }

    this.el.navLinks.forEach((link) => {
      link.classList.toggle(
        "is-active",
        link.getAttribute("href") === `#${current}`
      );
    });
  }

  /* --------- Revelado progresivo al hacer scroll ---------- */

  _initReveal() {
    const nodes = document.querySelectorAll("[data-reveal]");

    if (!("IntersectionObserver" in window)) {
      nodes.forEach((n) => n.classList.add("is-visible"));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -60px 0px" }
    );

    nodes.forEach((n) => io.observe(n));
  }
}
