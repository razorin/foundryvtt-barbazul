import { BARBAZUL } from "../config.mjs";
import { BarbazulActor } from "../documents/actor.mjs";
import { BarbazulRooms } from "../helpers/room-scene.mjs";

const { api } = foundry.applications;
const { TextEditor } = foundry.applications.ux;

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function normalizeText(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

const ALAS_FILTRO = [
  { key: "todas", label: "BARBAZUL.Habitacion.Alas.Todas" },
  { key: "norte", label: "BARBAZUL.Habitacion.Alas.Norte" },
  { key: "oeste", label: "BARBAZUL.Habitacion.Alas.Oeste" },
  { key: "este", label: "BARBAZUL.Habitacion.Alas.Este" },
  { key: "sur", label: "BARBAZUL.Habitacion.Alas.Sur" },
  { key: "personalizada", label: "BARBAZUL.Habitacion.Alas.Personalizada" },
];

/**
 * Pantalla de la Guardesa (solo DJ):
 *  - Pestaña 1 (Habitación y Amenazas):
 *      • Pool persistente de «Preparadas para la partida» con multiselección para sorteo aleatorio
 *        (si hay varias seleccionadas sortea entre ellas; si no hay ninguna, entre todas las
 *        preparadas no visitadas), Drag & Drop para añadir y reordenar, y menú contextual.
 *      • Catálogo unificado y deduplicado (Mundo + El Libro + cualquier compendio de Habitaciones)
 *        con buscador instantáneo, filtros por Origen / Ala / Amenaza, menú contextual y «Aleatoria».
 *      • Control de habitaciones ya visitadas (deshabilitadas visualmente y excluidas de toda
 *        selección aleatoria, aunque la Guardesa siempre puede abrirlas/activarlas manualmente).
 *      • Dossier vivo de la habitación seleccionada/activa y desacoplamiento limpio frente a
 *        escenas libres (portadas, mapas, pasillos).
 *      • Las 4 Amenazas, 5 Aspectos, 10 Movimientos de Habitación marcables + 3 botones de chispa.
 *  - Pestaña 2 (Hoja de la Guardesa): Objetivos, Principios, 12 Movimientos y ritmo de partida.
 *  - Pestaña 3 (Miedos y Final): Regalos, Aspecto, Temores y Lazos en vivo + Habitación Prohibida.
 */
export class BarbazulGuardesaScreen extends api.HandlebarsApplicationMixin(api.ApplicationV2) {
  _amenazaActiva = "cuerpo";
  _usadosPorAmenaza = {
    cuerpo: new Set(),
    maternidad: new Set(),
    religion: new Set(),
    sexualidad: new Set(),
  };
  _chispa = null;
  _finalSeleccionado = "";

  // Estado UI del Explorador y Pool de Habitaciones
  _compendioCache = null;
  _poolAbierto = true;
  _catalogoAbierto = true;
  _filtroOrigen = "todas"; // "todas" | "mundo" | "compendio"
  _filtroAla = "todas";
  _filtroAmenaza = "todas";
  _busqueda = "";
  _habitacionActualKey = null;
  _seleccionadasPool = new Set(); // roomKeys marcadas dentro del Pool para sorteo acotado
  _descColapsada = false;
  _horroresAbiertos = new Set();
  _activeContextMenu = null;
  _ctxCloseHandler = null;

  static DEFAULT_OPTIONS = {
    id: "barbazul-guardesa-screen",
    classes: ["barbazul", "sheet", "guardesa-screen"],
    position: {
      width: 820,
      height: 830,
    },
    window: {
      title: "BARBAZUL.Guardesa.PantallaTitulo",
      icon: "fas fa-key",
      resizable: true,
    },
    actions: {
      elegirAmenaza: this._onElegirAmenaza,
      toggleMovimientoUsado: this._onToggleMovimientoUsado,
      limpiarUsados: this._onLimpiarUsados,
      inspirarHabitacion: this._onInspirarHabitacion,
      inspirarObjeto: this._onInspirarObjeto,
      inspirarHabitante: this._onInspirarHabitante,
      anunciarEntrada: this._onAnunciarEntrada,
      elegirFinal: this._onElegirFinal,
      anunciarProhibida: this._onAnunciarProhibida,
      togglePool: this._onTogglePool,
      toggleCatalogo: this._onToggleCatalogo,
      setFiltroOrigen: this._onSetFiltroOrigen,
      setFiltroAla: this._onSetFiltroAla,
      setFiltroAmenaza: this._onSetFiltroAmenaza,
      limpiarBusqueda: this._onLimpiarBusqueda,
      seleccionarHabitacion: this._onSeleccionarHabitacion,
      togglePreparada: this._onTogglePreparada,
      toggleSeleccionPool: this._onToggleSeleccionPool,
      limpiarSeleccionPool: this._onLimpiarSeleccionPool,
      toggleVisitada: this._onToggleVisitada,
      reiniciarVisitadas: this._onReiniciarVisitadas,
      vaciarPool: this._onVaciarPool,
      nuevaHabitacion: this._onNuevaHabitacion,
      editarHabitacionActual: this._onEditarHabitacionActual,
      aleatoriaPreparadas: this._onAleatoriaPreparadas,
      aleatoriaCatalogo: this._onAleatoriaCatalogo,
      activarEscenaHabitacion: this._onActivarEscenaHabitacion,
      mostrarIlustracion: this._onMostrarIlustracion,
      cerrarHabitacionActual: this._onCerrarHabitacionActual,
      toggleDescHabitacion: this._onToggleDescHabitacion,
      toggleObjetoExaminado: this._onToggleObjetoExaminado,
      toggleHorror: this._onToggleHorror,
    },
  };

  static PARTS = {
    tabs: { template: "systems/barbazul/templates/apps/guardesa-tabs.hbs" },
    amenazas: {
      template: "systems/barbazul/templates/apps/guardesa-amenazas.hbs",
      scrollable: [""],
    },
    hoja: {
      template: "systems/barbazul/templates/apps/guardesa-hoja.hbs",
      scrollable: [""],
    },
    municion: {
      template: "systems/barbazul/templates/apps/guardesa-municion.hbs",
      scrollable: [""],
    },
  };

  static TABS = {
    primary: {
      initial: "amenazas",
      tabs: [
        { id: "amenazas", label: "BARBAZUL.Guardesa.TabAmenazas", icon: "fas fa-door-closed" },
        { id: "hoja", label: "BARBAZUL.Guardesa.TabHoja", icon: "fas fa-book-dead" },
        { id: "municion", label: "BARBAZUL.Guardesa.TabMunicion", icon: "fas fa-heart-crack" },
      ],
    },
  };

  invalidateCatalogo() {
    this._compendioCache = null;
  }

  /**
   * Carga y cachea todas las Habitaciones de cualquier compendio de Items.
   */
  async _ensureCompendioRooms() {
    if (Array.isArray(this._compendioCache)) return this._compendioCache;

    const results = [];
    const itemPacks = [...(game.packs ?? [])].filter((p) => p.documentName === "Item");

    itemPacks.sort((a, b) => {
      if (a.collection === "barbazul.habitaciones") return -1;
      if (b.collection === "barbazul.habitaciones") return 1;
      return (a.metadata?.label || "").localeCompare(b.metadata?.label || "");
    });

    for (const pack of itemPacks) {
      let index;
      try {
        index = await pack.getIndex({ fields: ["type"] });
      } catch {
        continue;
      }
      if (!index.some((e) => e.type === "habitacion")) continue;

      const docs = await pack.getDocuments({ type: "habitacion" });
      docs.sort((a, b) => {
        const oa = a.system?.orden || 9999;
        const ob = b.system?.orden || 9999;
        if (oa !== ob) return oa - ob;
        return a.name.localeCompare(b.name);
      });
      results.push(...docs);
    }

    this._compendioCache = results;
    return this._compendioCache;
  }

  /**
   * Devuelve el catálogo unificado y DEDUPLICADO (Mundo prevalece sobre Compendio si comparten slug).
   */
  async _getCatalogoUnificado() {
    const worldRooms = (game.items?.contents ?? [])
      .filter((i) => i.type === "habitacion")
      .sort((a, b) => {
        const fa = a.folder?.name || "";
        const fb = b.folder?.name || "";
        if (fa !== fb) return fa.localeCompare(fb);
        const oa = a.system?.orden || 9999;
        const ob = b.system?.orden || 9999;
        if (oa !== ob) return oa - ob;
        return a.name.localeCompare(b.name);
      });

    const compendiumRooms = await this._ensureCompendioRooms();
    const defaultMundoLabel = game.i18n.localize("BARBAZUL.Habitacion.FuenteMundo");
    const defaultLibroLabel = game.i18n.localize("BARBAZUL.Habitacion.FuenteLibro");

    const entries = BarbazulRooms.deduplicateRooms(worldRooms, compendiumRooms, (item) =>
      item.pack ? game.packs.get(item.pack)?.metadata?.label || defaultLibroLabel : defaultLibroLabel
    ).map((e) => ({
      ...e,
      etiquetaOrigen: e.etiquetaOrigen || (e.esMundo ? defaultMundoLabel : defaultLibroLabel),
    }));

    const byKey = new Map(entries.map((e) => [e.key, e]));
    return { entries, byKey, worldRooms, compendiumRooms };
  }

  async _resolveEntryByKey(roomKey, byKey = null) {
    if (!roomKey) return null;
    const map = byKey ?? (await this._getCatalogoUnificado()).byKey;
    return map.get(roomKey) ?? null;
  }

  /**
   * Carga un Item de Habitación en el Dossier (ojearlo NO lo marca como visitado todavía).
   */
  async cargarHabitacion(roomItem) {
    if (!roomItem || roomItem.type !== "habitacion") return;
    this._habitacionActualKey = BarbazulRooms.getRoomKey(roomItem);
    const am = roomItem.system?.amenaza;
    if (am && BARBAZUL.AMENAZAS_HABITACION[am]) {
      this._amenazaActiva = am;
    }
    this._descColapsada = false;
    this._horroresAbiertos.clear();
  }

  /**
   * Reinicia el estado de la sesión (movimientos usados, visitadas, objetos examinados,
   * dossier activo, selección de sorteo, y opcionalmente Pool de Preparadas y Escenas autogeneradas).
   */
  async resetSessionState({ vaciarPreparadas = false, borrarEscenasAuto = false } = {}) {
    for (const set of Object.values(this._usadosPorAmenaza)) set.clear();
    this._chispa = null;
    this._finalSeleccionado = "";
    this._habitacionActualKey = null;
    this._seleccionadasPool.clear();
    this._descColapsada = false;
    this._horroresAbiertos.clear();

    await BarbazulRooms.resetWorldState({ vaciarPreparadas, borrarEscenasAuto });
    if (this.rendered) this.render();
  }

  /**
   * Sincroniza la Pantalla con la Escena activa de Foundry:
   *  - Si corresponde a una Habitación, la carga viva y la marca como Visitada.
   *  - Si es una Escena libre (portada, mapa, pasillo...), limpia el dossier anterior.
   */
  async syncWithActiveScene() {
    const scene = canvas?.scene;
    if (!scene) return;

    const compendiumRooms = await this._ensureCompendioRooms();
    const matchedRoom = BarbazulRooms.findRoomForScene(scene, compendiumRooms);

    if (matchedRoom) {
      const key = BarbazulRooms.getRoomKey(matchedRoom);
      this._habitacionActualKey = key;
      this._seleccionadasPool.delete(key);
      this._descColapsada = false;
      this._horroresAbiertos.clear();
      const am = matchedRoom.system?.amenaza;
      if (am && BARBAZUL.AMENAZAS_HABITACION[am]) {
        this._amenazaActiva = am;
      }
      if (game.user?.isGM) {
        const state = BarbazulRooms.getWorldState();
        if (!state.visitadas.includes(key)) {
          state.visitadas.push(key);
          await BarbazulRooms.setWorldState(state);
        }
      }
    } else {
      this._habitacionActualKey = null;
    }
  }

  _matchesQuery(entry, queryNorm) {
    if (!queryNorm) return true;
    const item = entry.item;
    const sys = item.system ?? {};
    const haystack = normalizeText(
      [item.name, sys.aspecto, ...(sys.objetos ?? [])].join(" ")
    );
    return haystack.includes(queryNorm);
  }

  _filtrarEntries(entries) {
    const q = normalizeText(this._busqueda.trim());
    return entries.filter((e) => {
      if (this._filtroOrigen !== "todas" && e.origen !== this._filtroOrigen) return false;
      const ala = e.item.system?.ala || "personalizada";
      if (this._filtroAla !== "todas" && ala !== this._filtroAla) return false;
      const amenaza = e.item.system?.amenaza || "cuerpo";
      if (this._filtroAmenaza !== "todas" && amenaza !== this._filtroAmenaza) return false;
      if (!this._matchesQuery(e, q)) return false;
      return true;
    });
  }

  _formatEntryView(entry, { preparadasSet, visitadasSet }) {
    const item = entry.item;
    const sys = item.system ?? {};
    const amKey = sys.amenaza || "cuerpo";
    const alaKey = sys.ala || "personalizada";
    const alaLabel = game.i18n.localize(
      BARBAZUL.ALAS_HABITACION[alaKey] ?? "BARBAZUL.Habitacion.Alas.Personalizada"
    );
    const amenazaLabel = BARBAZUL.AMENAZAS_HABITACION[amKey]?.label ?? amKey;
    const aspecto = sys.aspecto || "";
    const visitada = visitadasSet.has(entry.key);
    const tooltip = `${item.name} — ${alaLabel} · ${amenazaLabel}${aspecto ? ` → ${aspecto}` : ""}`;

    return {
      key: entry.key,
      uuid: entry.uuid,
      name: item.name,
      tooltip,
      esMundo: entry.esMundo,
      etiquetaOrigen: entry.etiquetaOrigen,
      alaLabel,
      amenazaLabel,
      aspecto,
      thumb: sys.thumb || item.img,
      preparada: preparadasSet.has(entry.key),
      marcadaSorteo: !visitada && this._seleccionadasPool.has(entry.key),
      visitada,
      seleccionada: this._habitacionActualKey === entry.key,
      searchHaystack: normalizeText([item.name, aspecto, ...(sys.objetos ?? [])].join(" ")),
    };
  }

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const { entries, byKey, compendiumRooms } = await this._getCatalogoUnificado();
    const state = BarbazulRooms.getWorldState();
    const preparadasSet = new Set(state.preparadas);
    const visitadasSet = new Set(state.visitadas);

    // Depurar selección de sorteo (quitar las que ya no estén en el Pool o estén visitadas)
    for (const k of [...this._seleccionadasPool]) {
      if (!preparadasSet.has(k) || visitadasSet.has(k)) {
        this._seleccionadasPool.delete(k);
      }
    }

    const preparadasEntries = state.preparadas
      .map((k) => byKey.get(k))
      .filter(Boolean);
    const preparadasDisponibles = preparadasEntries.filter((e) => !visitadasSet.has(e.key)).length;
    const totalSeleccionadasPool = this._seleccionadasPool.size;

    const filtradas = this._filtrarEntries(entries);
    const catalogoDisponibles = filtradas.filter((e) => !visitadasSet.has(e.key)).length;
    const countMundo = entries.filter((e) => e.esMundo).length;
    const countCompendio = entries.filter((e) => !e.esMundo).length;

    const amenazaKey = this._amenazaActiva;
    const amenazaCfg = BARBAZUL.AMENAZAS_HABITACION[amenazaKey] ?? BARBAZUL.AMENAZAS_HABITACION.cuerpo;
    const usados = this._usadosPorAmenaza[amenazaKey] ?? new Set();

    const activeEntry = await this._resolveEntryByKey(this._habitacionActualKey, byKey);
    if (this._habitacionActualKey && !activeEntry) {
      this._habitacionActualKey = null;
    }

    let habitacionView = null;
    if (activeEntry) {
      const activeItem = activeEntry.item;
      const sys = activeItem.system;
      const rKey = activeEntry.key;
      const examSet = new Set(state.examinados[rKey] ?? []);
      const amCfg = BARBAZUL.AMENAZAS_HABITACION[sys.amenaza] ?? BARBAZUL.AMENAZAS_HABITACION.cuerpo;
      const alaKey = sys.ala || "personalizada";
      const alaLabel = game.i18n.localize(
        BARBAZUL.ALAS_HABITACION[alaKey] ?? "BARBAZUL.Habitacion.Alas.Personalizada"
      );

      const linkedScene = BarbazulRooms.findSceneForRoom(activeItem);
      const esEscenaActiva = Boolean(canvas?.scene && linkedScene && canvas.scene.uuid === linkedScene.uuid);
      const esMundo = activeEntry.esMundo;

      const descripcionHTML = await TextEditor.implementation.enrichHTML(sys.descripcion || "", {
        relativeTo: activeItem,
        secrets: game.user.isGM,
      });
      const notasGuardesaHTML = sys.notasGuardesa?.trim()
        ? await TextEditor.implementation.enrichHTML(sys.notasGuardesa, {
            relativeTo: activeItem,
            secrets: game.user.isGM,
          })
        : "";

      const objetosActivos = (sys.objetos ?? []).filter((o) => Boolean(o?.trim()));
      const horroresActivos = (sys.horrores ?? []).filter((h) => Boolean(h?.nombre?.trim() || h?.texto?.trim()));

      habitacionView = {
        key: rKey,
        uuid: activeItem.uuid,
        name: activeItem.name,
        img: activeItem.img,
        thumb: sys.thumb || activeItem.img,
        alaLabel,
        amenazaLabel: amCfg.label,
        aspecto: sys.aspecto || "",
        esMundo,
        etiquetaOrigen: activeEntry.etiquetaOrigen,
        preparada: preparadasSet.has(rKey),
        visitada: visitadasSet.has(rKey),
        escenaVinculadaNombre: linkedScene?.name || "",
        esEscenaActiva,
        descColapsada: this._descColapsada,
        descripcionHTML,
        notasGuardesaHTML,
        objetos: objetosActivos.map((texto, idx) => ({
          idx,
          texto,
          examinado: examSet.has(texto),
        })),
        horrores: horroresActivos.map((hor, idx) => ({
          idx,
          nombre: hor.nombre || game.i18n.localize("BARBAZUL.Habitacion.HorrorSinTitulo"),
          texto: hor.texto || "",
          abierto: this._horroresAbiertos.has(`${rKey}:${idx}`),
        })),
      };
    }

    const novia = BarbazulActor.getNoviaActiva();
    const hermanas = novia?.hermanasVinculadas?.length
      ? novia.hermanasActivas
      : game.actors.filter((a) => a.type === "hermana");

    const municionHermanas = hermanas.map((h) => ({
      id: h.id,
      name: h.name,
      arquetipo: h.system.arquetipoNombre || h.name,
      desgarrada: h.system.estaDesgarrada,
      trauma: `${h.system.trauma.value}/${h.system.trauma.max}`,
      aspecto: h.system.preparativos?.respuestaFisica1 || "",
      debilidad: h.system.preparativos?.respuestaFisica2 || "",
      renuncia: h.system.preparativos?.renuncia || "",
      regalo: h.system.preparativos?.regaloBoda || "",
      sospecha: h.system.preparativos?.confianzaSospecha || "",
      lazo1: h.system.lazos?.lazo1Hermana
        ? `${h.system.lazos.lazo1Antes}${h.system.lazos.lazo1Hermana}${h.system.lazos.lazo1Despues}`
        : "",
      lazo2: h.system.lazos?.lazo2Hermana
        ? `${h.system.lazos.lazo2Antes}${h.system.lazos.lazo2Hermana}${h.system.lazos.lazo2Despues}`
        : "",
    }));

    const finalKey = this._finalSeleccionado || novia?.system?.finalElegido || "";
    const finalActual = finalKey ? BARBAZUL.HABITACION_PROHIBIDA.finales[finalKey] ?? null : null;

    const activeSceneRoom = BarbazulRooms.findRoomForScene(canvas?.scene, compendiumRooms);
    const escenaLibreNombre = canvas?.scene && !activeSceneRoom ? canvas.scene.name : "";

    const aleatoriaPoolLabel =
      totalSeleccionadasPool > 0
        ? game.i18n.format("BARBAZUL.Habitacion.AleatoriaSeleccionadas", {
            cantidad: totalSeleccionadasPool,
          })
        : game.i18n.localize("BARBAZUL.Habitacion.AleatoriaPreparadas");

    const aleatoriaPoolHint = !preparadasDisponibles
      ? game.i18n.localize("BARBAZUL.Notif.SinPreparadasDisponibles")
      : totalSeleccionadasPool > 0
        ? game.i18n.localize("BARBAZUL.Habitacion.AleatoriaSeleccionadasHint")
        : game.i18n.localize("BARBAZUL.Habitacion.AleatoriaPreparadasHint");

    return {
      ...context,
      sceneName: canvas?.scene?.name ?? "",
      escenaLibreNombre,
      poolAbierto: this._poolAbierto,
      catalogoAbierto: this._catalogoAbierto,
      busqueda: this._busqueda,
      totalVisitadas: visitadasSet.size,
      totalCatalogo: entries.length,
      preparadas: preparadasEntries.map((e) => this._formatEntryView(e, { preparadasSet, visitadasSet })),
      totalPreparadas: preparadasEntries.length,
      preparadasDisponibles,
      totalSeleccionadasPool,
      hayPreparadasDisponibles: preparadasDisponibles > 0,
      aleatoriaPoolLabel,
      aleatoriaPoolHint,
      catalogoDisponibles,
      hayCatalogoDisponibles: catalogoDisponibles > 0,
      origenesFiltro: [
        {
          key: "todas",
          label: `${game.i18n.localize("BARBAZUL.Habitacion.Alas.Todas")} (${entries.length})`,
          active: this._filtroOrigen === "todas",
        },
        {
          key: "mundo",
          label: `${game.i18n.localize("BARBAZUL.Habitacion.EnMundo")} (${countMundo})`,
          active: this._filtroOrigen === "mundo",
        },
        {
          key: "compendio",
          label: `${game.i18n.localize("BARBAZUL.Habitacion.Compendios")} (${countCompendio})`,
          active: this._filtroOrigen === "compendio",
        },
      ],
      alasFiltro: ALAS_FILTRO.map((a) => ({
        key: a.key,
        label: game.i18n.localize(a.label),
        active: this._filtroAla === a.key,
      })),
      amenazasFiltro: [
        {
          key: "todas",
          label: game.i18n.localize("BARBAZUL.Habitacion.Alas.Todas"),
          active: this._filtroAmenaza === "todas",
        },
        ...Object.entries(BARBAZUL.AMENAZAS_HABITACION).map(([key, cfg]) => ({
          key,
          label: cfg.label,
          active: this._filtroAmenaza === key,
        })),
      ],
      habitacionesFiltradas: filtradas.map((e) => this._formatEntryView(e, { preparadasSet, visitadasSet })),
      habitacionActual: habitacionView,
      amenazas: Object.entries(BARBAZUL.AMENAZAS_HABITACION).map(([key, cfg]) => ({
        key,
        label: cfg.label,
        active: key === amenazaKey,
      })),
      amenazaActual: amenazaCfg,
      movimientosHabitacion: amenazaCfg.movimientos.map((texto) => ({
        texto,
        usado: usados.has(texto),
      })),
      tieneUsados: usados.size > 0,
      chispa: this._chispa,
      guardesa: BARBAZUL.GUARDESA,
      novia,
      municionHermanas,
      prohibidaIntro: BARBAZUL.HABITACION_PROHIBIDA.intro,
      finales: Object.entries(BARBAZUL.HABITACION_PROHIBIDA.finales).map(([key, cfg]) => ({
        key,
        label: cfg.label,
        active: key === finalKey,
      })),
      finalActual,
      tabs: this._prepareTabs("primary"),
    };
  }

  /** @override */
  async _preparePartContext(partId, context, options) {
    context = await super._preparePartContext(partId, context, options);
    if (["amenazas", "hoja", "municion"].includes(partId)) {
      context.tab = context.tabs[partId];
    }
    return context;
  }

  /** @override */
  async close(options) {
    this._closeContextMenu();
    return super.close(options);
  }

  _closeContextMenu() {
    if (this._activeContextMenu) {
      this._activeContextMenu.remove();
      this._activeContextMenu = null;
    }
    if (this._ctxCloseHandler) {
      document.removeEventListener("mousedown", this._ctxCloseHandler);
      document.removeEventListener("keydown", this._ctxCloseHandler);
      this._ctxCloseHandler = null;
    }
  }

  async _openRoomContextMenu(event, roomKey) {
    this._closeContextMenu();
    const entry = await this._resolveEntryByKey(roomKey);
    if (!entry) return;

    const state = BarbazulRooms.getWorldState();
    const isPrepared = state.preparadas.includes(roomKey);
    const isVisited = state.visitadas.includes(roomKey);
    const isSelectedForRoll = this._seleccionadasPool.has(roomKey);

    const actions = [
      {
        icon: "fas fa-map",
        label: game.i18n.localize("BARBAZUL.Habitacion.ActivarEscena"),
        show: game.user.isGM,
        onClick: async () => {
          await this._activarHabitacionPorKey(roomKey);
        },
      },
      {
        icon: "fas fa-image",
        label: game.i18n.localize("BARBAZUL.Habitacion.MostrarIlustracion"),
        show: true,
        onClick: async () => {
          await BarbazulRooms.shareRoomIllustration(entry.item);
        },
      },
      {
        icon: "fas fa-door-open",
        label: game.i18n.localize("BARBAZUL.Habitacion.AnunciarEntrada"),
        show: true,
        onClick: async () => {
          await BarbazulRooms.announceRoomEntry(entry.item.name);
        },
      },
      {
        icon: "fas fa-book-open",
        label: game.i18n.localize("BARBAZUL.Habitacion.CtxAbrirDossier"),
        show: true,
        onClick: async () => {
          await this.cargarHabitacion(entry.item);
          this.render();
        },
      },
      {
        icon: isPrepared ? "fas fa-star" : "far fa-star",
        label: isPrepared
          ? game.i18n.localize("BARBAZUL.Habitacion.QuitarPreparadas")
          : game.i18n.localize("BARBAZUL.Habitacion.AnadirPreparadas"),
        show: game.user.isGM,
        onClick: async () => {
          await this._togglePreparadaKey(roomKey);
        },
      },
      {
        icon: isSelectedForRoll ? "fas fa-check-square" : "far fa-square",
        label: isSelectedForRoll
          ? game.i18n.localize("BARBAZUL.Habitacion.CtxQuitarSorteo")
          : game.i18n.localize("BARBAZUL.Habitacion.CtxMarcarSorteo"),
        show: game.user.isGM && isPrepared && !isVisited,
        onClick: () => {
          if (this._seleccionadasPool.has(roomKey)) this._seleccionadasPool.delete(roomKey);
          else this._seleccionadasPool.add(roomKey);
          this.render();
        },
      },
      {
        icon: isVisited ? "fas fa-undo" : "fas fa-check",
        label: isVisited
          ? game.i18n.localize("BARBAZUL.Habitacion.DesmarcarVisitada")
          : game.i18n.localize("BARBAZUL.Habitacion.MarcarVisitada"),
        show: game.user.isGM,
        onClick: async () => {
          await this._toggleVisitadaKey(roomKey);
        },
      },
      {
        icon: "fas fa-pen",
        label: entry.esMundo
          ? game.i18n.localize("BARBAZUL.Habitacion.Editar")
          : game.i18n.localize("BARBAZUL.Habitacion.Personalizar"),
        show: game.user.isGM,
        onClick: async () => {
          await this._editarHabitacionPorKey(roomKey);
        },
      },
    ].filter((a) => a.show);

    const menu = document.createElement("nav");
    menu.className = "bb-context-menu";

    const header = document.createElement("div");
    header.className = "bb-ctx-header";
    header.textContent = entry.item.name;
    menu.appendChild(header);

    for (const item of actions) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "bb-ctx-item";
      btn.innerHTML = `<i class="${item.icon}"></i><span>${foundry.utils.escapeHTML(item.label)}</span>`;
      btn.addEventListener("click", async () => {
        this._closeContextMenu();
        await item.onClick();
      });
      menu.appendChild(btn);
    }

    document.body.appendChild(menu);
    const rect = menu.getBoundingClientRect();
    const left = Math.min(event.clientX, window.innerWidth - rect.width - 10);
    const top = Math.min(event.clientY, window.innerHeight - rect.height - 10);
    menu.style.left = `${Math.max(8, left)}px`;
    menu.style.top = `${Math.max(8, top)}px`;

    this._activeContextMenu = menu;
    this._ctxCloseHandler = (ev) => {
      if (ev.type === "keydown" && ev.key !== "Escape") return;
      if (ev.type === "mousedown" && menu.contains(ev.target)) return;
      this._closeContextMenu();
    };
    setTimeout(() => {
      document.addEventListener("mousedown", this._ctxCloseHandler);
      document.addEventListener("keydown", this._ctxCloseHandler);
    }, 0);
  }

  /** @override */
  _onRender(context, options) {
    super._onRender(context, options);
    this._closeContextMenu();

    // 1. Buscador instantáneo sin pérdida de foco
    const searchInput = this.element.querySelector("[data-bb-room-search]");
    if (searchInput) {
      searchInput.addEventListener("input", (ev) => {
        this._busqueda = ev.currentTarget.value ?? "";
        const q = normalizeText(this._busqueda.trim());
        const rows = this.element.querySelectorAll(".bb-catalog-row");
        let visible = 0;
        let visibleAvail = 0;
        for (const row of rows) {
          const hay = row.dataset.search || "";
          const match = !q || hay.includes(q);
          row.hidden = !match;
          if (match) {
            visible++;
            if (!row.classList.contains("is-visited")) visibleAvail++;
          }
        }
        const emptyEl = this.element.querySelector("[data-bb-catalog-empty]");
        if (emptyEl) emptyEl.hidden = visible > 0;
        const randBtn = this.element.querySelector("[data-action='aleatoriaCatalogo']");
        if (randBtn) randBtn.disabled = visibleAvail === 0;
      });
    }

    // 2. Menú contextual (clic derecho) sobre cualquier habitación (Pool o Catálogo)
    this.element.querySelectorAll(".bb-room-row[data-key]").forEach((row) => {
      row.addEventListener("contextmenu", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        void this._openRoomContextMenu(ev, row.dataset.key);
      });
    });

    // 3. Drag & Drop externo (compendio/Mundo -> Pool) e interno (reordenación en Pool)
    const amenazasPanel = this.element.querySelector("[data-tab='amenazas']");
    if (amenazasPanel) {
      amenazasPanel.addEventListener("dragover", (ev) => {
        ev.preventDefault();
        amenazasPanel.querySelector(".bb-prepared-pool")?.classList.add("is-dragover");
      });
      amenazasPanel.addEventListener("dragleave", (ev) => {
        if (!amenazasPanel.contains(ev.relatedTarget)) {
          amenazasPanel.querySelector(".bb-prepared-pool")?.classList.remove("is-dragover");
        }
      });
      amenazasPanel.addEventListener("drop", async (ev) => {
        amenazasPanel.querySelector(".bb-prepared-pool")?.classList.remove("is-dragover");
        await this._onDropRoom(ev);
      });
    }

    const poolCards = this.element.querySelectorAll(".bb-pool-row[draggable='true']");
    for (const card of poolCards) {
      card.addEventListener("dragstart", (ev) => {
        ev.dataTransfer.setData(
          "application/x-barbazul-pool",
          JSON.stringify({ key: card.dataset.key })
        );
        card.classList.add("is-dragging");
      });
      card.addEventListener("dragend", () => {
        card.classList.remove("is-dragging");
      });
      card.addEventListener("dragover", (ev) => {
        ev.preventDefault();
        card.classList.add("is-drop-target");
      });
      card.addEventListener("dragleave", () => {
        card.classList.remove("is-drop-target");
      });
      card.addEventListener("drop", async (ev) => {
        card.classList.remove("is-drop-target");
        const internalRaw = ev.dataTransfer?.getData("application/x-barbazul-pool");
        if (internalRaw) {
          ev.preventDefault();
          ev.stopPropagation();
          try {
            const { key: draggedKey } = JSON.parse(internalRaw);
            await this._reorderPool(draggedKey, card.dataset.key);
          } catch {
            // ignore
          }
        }
      });
    }
  }

  async _reorderPool(draggedKey, targetKey) {
    if (!draggedKey || !targetKey || draggedKey === targetKey) return;
    const state = BarbazulRooms.getWorldState();
    const list = state.preparadas.filter((k) => k !== draggedKey);
    const targetIdx = list.indexOf(targetKey);
    if (targetIdx === -1) list.push(draggedKey);
    else list.splice(targetIdx, 0, draggedKey);
    state.preparadas = list;
    await BarbazulRooms.setWorldState(state);
    this.render();
  }

  async _onDropRoom(event) {
    if (event.dataTransfer?.getData("application/x-barbazul-pool")) return;

    let data;
    try {
      data = TextEditor.implementation.getDragEventData(event);
    } catch {
      return;
    }
    if (data?.type !== "Item" || !data.uuid) return;

    const doc = await fromUuid(data.uuid);
    if (!doc || doc.documentName !== "Item" || doc.type !== "habitacion") {
      ui.notifications?.warn(game.i18n.localize("BARBAZUL.Notif.DropSoloHabitacion"));
      return;
    }

    event.preventDefault();
    const key = BarbazulRooms.getRoomKey(doc);
    const state = BarbazulRooms.getWorldState();
    if (!state.preparadas.includes(key)) {
      state.preparadas.push(key);
      await BarbazulRooms.setWorldState(state);
      this._poolAbierto = true;
      ui.notifications?.info(
        game.i18n.format("BARBAZUL.Notif.AnadidaPreparadas", { nombre: doc.name })
      );
    } else {
      ui.notifications?.info(
        game.i18n.format("BARBAZUL.Notif.YaEnPreparadas", { nombre: doc.name })
      );
    }
    this.render();
  }

  async _togglePreparadaKey(key) {
    if (!game.user.isGM || !key) return;
    const state = BarbazulRooms.getWorldState();
    if (state.preparadas.includes(key)) {
      state.preparadas = state.preparadas.filter((k) => k !== key);
      this._seleccionadasPool.delete(key);
    } else {
      state.preparadas.push(key);
      this._poolAbierto = true;
    }
    await BarbazulRooms.setWorldState(state);
    this.render();
  }

  async _toggleVisitadaKey(key) {
    if (!game.user.isGM || !key) return;
    const state = BarbazulRooms.getWorldState();
    if (state.visitadas.includes(key)) {
      state.visitadas = state.visitadas.filter((k) => k !== key);
    } else {
      state.visitadas.push(key);
      this._seleccionadasPool.delete(key);
    }
    await BarbazulRooms.setWorldState(state);
    this.render();
  }

  async _activarHabitacionPorKey(key) {
    if (!game.user.isGM || !key) return;
    const entry = await this._resolveEntryByKey(key);
    if (!entry) return;
    const state = BarbazulRooms.getWorldState();
    if (!state.visitadas.includes(entry.key)) {
      state.visitadas.push(entry.key);
      await BarbazulRooms.setWorldState(state);
    }
    this._seleccionadasPool.delete(entry.key);
    await this.cargarHabitacion(entry.item);
    await BarbazulRooms.activateRoomScene(entry.item);
    this.render();
  }

  async _editarHabitacionPorKey(key) {
    if (!game.user.isGM || !key) return;
    const entry = await this._resolveEntryByKey(key);
    if (!entry) return;

    const editableItem = entry.esMundo
      ? entry.item
      : await BarbazulRooms.importToWorldForEditing(entry.item);

    if (editableItem) {
      this._habitacionActualKey = BarbazulRooms.getRoomKey(editableItem);
      this.render();
      editableItem.sheet?.render(true);
    }
  }

  static _onTogglePool() {
    this._poolAbierto = !this._poolAbierto;
    this.render();
  }

  static _onToggleCatalogo() {
    this._catalogoAbierto = !this._catalogoAbierto;
    this.render();
  }

  static _onSetFiltroOrigen(_event, target) {
    this._filtroOrigen = target.dataset.origen || "todas";
    this.render();
  }

  static _onSetFiltroAla(_event, target) {
    this._filtroAla = target.dataset.ala || "todas";
    this.render();
  }

  static _onSetFiltroAmenaza(_event, target) {
    this._filtroAmenaza = target.dataset.amenaza || "todas";
    this.render();
  }

  static _onLimpiarBusqueda() {
    this._busqueda = "";
    this.render();
  }

  static async _onSeleccionarHabitacion(_event, target) {
    const key = target.dataset.key;
    const entry = await this._resolveEntryByKey(key);
    if (!entry) return;
    await this.cargarHabitacion(entry.item);
    this.render();
  }

  static async _onTogglePreparada(event, target) {
    event.stopPropagation();
    const key = target.dataset.key || this._habitacionActualKey;
    await this._togglePreparadaKey(key);
  }

  static _onToggleSeleccionPool(event, target) {
    event.stopPropagation();
    const key = target.dataset.key;
    if (!key) return;
    const state = BarbazulRooms.getWorldState();
    if (state.visitadas.includes(key)) return;
    if (this._seleccionadasPool.has(key)) this._seleccionadasPool.delete(key);
    else this._seleccionadasPool.add(key);
    this.render();
  }

  static _onLimpiarSeleccionPool() {
    this._seleccionadasPool.clear();
    this.render();
  }

  static async _onToggleVisitada(event, target) {
    event.stopPropagation();
    const key = target.dataset.key || this._habitacionActualKey;
    await this._toggleVisitadaKey(key);
  }

  static async _onReiniciarVisitadas() {
    if (!game.user.isGM) return;
    const state = BarbazulRooms.getWorldState();
    state.visitadas = [];
    state.examinados = {};
    await BarbazulRooms.setWorldState(state);
    ui.notifications?.info(game.i18n.localize("BARBAZUL.Notif.VisitadasReiniciadas"));
    this.render();
  }

  static async _onVaciarPool() {
    if (!game.user.isGM) return;
    const state = BarbazulRooms.getWorldState();
    state.preparadas = [];
    this._seleccionadasPool.clear();
    await BarbazulRooms.setWorldState(state);
    this.render();
  }

  static async _onNuevaHabitacion() {
    if (!game.user.isGM) return;
    const created = await Item.create({
      name: game.i18n.localize("BARBAZUL.Habitacion.NuevaNombre"),
      type: "habitacion",
      img: "systems/barbazul/assets/icons/keyhole.svg",
      ownership: { default: 0 },
      system: {
        ala: this._filtroAla !== "todas" ? this._filtroAla : "personalizada",
        amenaza: this._filtroAmenaza !== "todas" ? this._filtroAmenaza : this._amenazaActiva,
      },
    });
    if (created) {
      const key = BarbazulRooms.getRoomKey(created);
      const state = BarbazulRooms.getWorldState();
      if (!state.preparadas.includes(key)) {
        state.preparadas.push(key);
        await BarbazulRooms.setWorldState(state);
      }
      await this.cargarHabitacion(created);
      this.render();
      created.sheet?.render(true);
    }
  }

  static async _onEditarHabitacionActual() {
    await this._editarHabitacionPorKey(this._habitacionActualKey);
  }

  /**
   * Sorteo en el Pool de Preparadas:
   *  - Si hay habitaciones seleccionadas, sortea EXCLUSIVAMENTE entre ellas (no visitadas).
   *  - Si no hay ninguna seleccionada, sortea entre TODAS las preparadas no visitadas.
   */
  static async _onAleatoriaPreparadas() {
    const { byKey } = await this._getCatalogoUnificado();
    const state = BarbazulRooms.getWorldState();
    const visitadasSet = new Set(state.visitadas);
    const pool = state.preparadas.map((k) => byKey.get(k)).filter(Boolean);
    const chosen = BarbazulRooms.pickRandomFromPool(pool, this._seleccionadasPool, visitadasSet);
    if (!chosen) {
      ui.notifications?.warn(game.i18n.localize("BARBAZUL.Notif.SinPreparadasDisponibles"));
      return;
    }
    await this.cargarHabitacion(chosen.item);
    this.render();
  }

  static async _onAleatoriaCatalogo() {
    const { entries } = await this._getCatalogoUnificado();
    const state = BarbazulRooms.getWorldState();
    const visitadasSet = new Set(state.visitadas);
    const filtradas = this._filtrarEntries(entries);
    const chosen = BarbazulRooms.pickRandomAvailable(filtradas, visitadasSet);
    if (!chosen) {
      ui.notifications?.warn(game.i18n.localize("BARBAZUL.Notif.SinHabitacionesDisponibles"));
      return;
    }
    await this.cargarHabitacion(chosen.item);
    this.render();
  }

  static async _onActivarEscenaHabitacion() {
    await this._activarHabitacionPorKey(this._habitacionActualKey);
  }

  static async _onMostrarIlustracion() {
    if (!this._habitacionActualKey) return;
    const entry = await this._resolveEntryByKey(this._habitacionActualKey);
    if (!entry) return;
    await BarbazulRooms.shareRoomIllustration(entry.item);
  }

  static _onCerrarHabitacionActual() {
    this._habitacionActualKey = null;
    this.render();
  }

  static _onToggleDescHabitacion() {
    this._descColapsada = !this._descColapsada;
    this.render();
  }

  static async _onToggleObjetoExaminado(_event, target) {
    if (!this._habitacionActualKey) return;
    const rKey = this._habitacionActualKey;
    const texto = target.dataset.objeto || "";
    if (!texto) return;

    const state = BarbazulRooms.getWorldState();
    const list = new Set(state.examinados[rKey] ?? []);
    if (list.has(texto)) list.delete(texto);
    else list.add(texto);
    state.examinados[rKey] = [...list];
    await BarbazulRooms.setWorldState(state);
    this.render();
  }

  static _onToggleHorror(_event, target) {
    if (!this._habitacionActualKey) return;
    const key = `${this._habitacionActualKey}:${target.dataset.idx}`;
    if (this._horroresAbiertos.has(key)) this._horroresAbiertos.delete(key);
    else this._horroresAbiertos.add(key);
    this.render();
  }

  static _onElegirAmenaza(_event, target) {
    const key = target.dataset.amenaza;
    if (!BARBAZUL.AMENAZAS_HABITACION[key]) return;
    this._amenazaActiva = key;
    this.render();
  }

  static _onToggleMovimientoUsado(_event, target) {
    const texto = target.dataset.movimiento || "";
    if (!texto) return;
    const set = this._usadosPorAmenaza[this._amenazaActiva];
    if (set.has(texto)) set.delete(texto);
    else set.add(texto);
    this.render();
  }

  static _onLimpiarUsados() {
    this._usadosPorAmenaza[this._amenazaActiva].clear();
    this.render();
  }

  static _onInspirarHabitacion() {
    const hab = pickRandom(BARBAZUL.HABITACIONES_LISTA);
    const tipo = pickRandom(BARBAZUL.GENERADOR_OBJETOS.tipos);
    const amenazaKey = pickRandom(Object.keys(BARBAZUL.AMENAZAS_HABITACION));
    const amenaza = BARBAZUL.AMENAZAS_HABITACION[amenazaKey];
    const aspecto = pickRandom(amenaza.aspectos);
    this._chispa = {
      titulo: game.i18n.localize("BARBAZUL.Guardesa.ChispaHabitacion"),
      texto: `${hab} (${tipo}) — ${amenaza.label}: ${aspecto}.`,
    };
    this.render();
  }

  static _onInspirarObjeto() {
    const gen = BARBAZUL.GENERADOR_OBJETOS;
    this._chispa = {
      titulo: game.i18n.localize("BARBAZUL.Guardesa.ChispaObjeto"),
      texto: `Objeto ${pickRandom(gen.formas)}, cargado de ${pickRandom(gen.emociones)}, ${pickRandom(gen.ubicaciones)} (${pickRandom(gen.tipos)}).`,
    };
    this.render();
  }

  static _onInspirarHabitante() {
    const gen = BARBAZUL.GENERADOR_HABITANTES;
    this._chispa = {
      titulo: game.i18n.localize("BARBAZUL.Guardesa.ChispaHabitante"),
      texto: `Impulso: ${pickRandom(gen.impulsos)} — ${pickRandom(gen.manifestaciones)}.`,
    };
    this.render();
  }

  static async _onAnunciarEntrada() {
    const entry = await this._resolveEntryByKey(this._habitacionActualKey);
    await BarbazulRooms.announceRoomEntry(entry?.item?.name);
  }

  static _onElegirFinal(_event, target) {
    this._finalSeleccionado = target.dataset.final || "";
    this.render();
  }

  static async _onAnunciarProhibida() {
    const novia = BarbazulActor.getNoviaActiva();
    const finalKey = this._finalSeleccionado || novia?.system?.finalElegido || "";
    const cfg = finalKey ? BARBAZUL.HABITACION_PROHIBIDA.finales[finalKey] : null;
    const content = await foundry.applications.handlebars.renderTemplate(
      "systems/barbazul/templates/chat/prohibida-card.hbs",
      {
        intro: BARBAZUL.HABITACION_PROHIBIDA.intro,
        finalCfg: cfg,
        actor: novia ?? { name: "La Novia" },
      }
    );
    await ChatMessage.create({ content });
  }
}
