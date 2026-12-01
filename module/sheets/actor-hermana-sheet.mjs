import { BARBAZUL } from "../config.mjs";
import { BarbazulActor } from "../documents/actor.mjs";
import { BarbazulRoller } from "../dice/roller.mjs";
import { BarbazulChat } from "../dice/chat.mjs";
import { buildPips } from "../helpers/handlebars.mjs";

const { api, sheets } = foundry.applications;
const { TextEditor } = foundry.applications.ux;

export class BarbazulHermanaSheet extends api.HandlebarsApplicationMixin(sheets.ActorSheetV2) {
  /** Estado visual local para alternar anverso/reverso cuando la Hermana está desgarrada */
  _verDorso = null;
  /** Grupos de movimientos colapsados por la jugadora */
  _collapsedGroups = new Set();
  /** Filtro rápido activo: "todos" | "doncella" | "anillo" | "salida" | "tirada" */
  _moveFilter = "todos";
  /** Búsqueda instantánea en movimientos */
  _moveSearch = "";
  /** Mostrar las 3 Caras aunque ya se haya elegido una */
  _mostrarTodasCaras = false;

  static DEFAULT_OPTIONS = {
    classes: ["barbazul", "sheet", "actor", "hermana"],
    position: {
      width: 820,
      height: 790,
    },
    window: {
      resizable: true,
    },
    form: {
      submitOnChange: true,
      closeOnSubmit: false,
    },
    actions: {
      onEditImage: this._onEditImage,
      rollAtributo: this._onRollAtributo,
      setAtributo: this._onSetAtributo,
      setTrauma: this._onSetTrauma,
      toggleDesgarroVista: this._onToggleDesgarroVista,
      anunciarDesgarro: this._onAnunciarDesgarro,
      usarMovimiento: this._onUsarMovimiento,
      elegirCara: this._onElegirCara,
      revelarCara: this._onRevelarCara,
      toggleTodasCaras: this._onToggleTodasCaras,
      toggleGrupo: this._onToggleGrupo,
      toggleTodosGrupos: this._onToggleTodosGrupos,
      setFiltroMovimientos: this._onSetFiltroMovimientos,
      proponerVerdad: this._onProponerVerdad,
      ajustarTrauma: this._onAjustarTrauma,
      crearMovimiento: this._onCrearMovimiento,
      abrirItem: this._onAbrirItem,
      borrarItem: this._onBorrarItem,
      pasarAnillo: this._onPasarAnillo,
      renunciarAnillo: this._onRenunciarAnillo,
      abrirNovia: this._onAbrirNovia,
      restaurarBasicos: this._onRestaurarBasicos,
    },
  };

  static PARTS = {
    header: { template: "systems/barbazul/templates/actor/hermana-header.hbs" },
    tabs: { template: "systems/barbazul/templates/actor/hermana-tabs.hbs" },
    movimientos: {
      template: "systems/barbazul/templates/actor/hermana-movimientos.hbs",
      scrollable: [""],
    },
    preparativos: {
      template: "systems/barbazul/templates/actor/hermana-preparativos.hbs",
      scrollable: [""],
    },
    desgarro: {
      template: "systems/barbazul/templates/actor/hermana-desgarro.hbs",
      scrollable: [""],
    },
    footer: { template: "systems/barbazul/templates/actor/hermana-footer.hbs" },
  };

  static TABS = {
    primary: {
      initial: "movimientos",
      tabs: [
        { id: "movimientos", label: "BARBAZUL.Tabs.HermanaMovimientos", icon: "fas fa-book-open" },
        { id: "preparativos", label: "BARBAZUL.Tabs.HermanaPreparativos", icon: "fas fa-feather-alt" },
        { id: "desgarro", label: "BARBAZUL.Tabs.HermanaDesgarro", icon: "fas fa-heart-crack" },
      ],
    },
  };

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const actor = this.actor;
    const system = actor.system;

    const esPropietaria = actor.isOwner || game.user.isGM;
    const estaDesgarrada = system.estaDesgarrada;
    const mostrarDorso = estaDesgarrada && this._verDorso !== false;

    const atributos = ["carne", "entereza", "sangre"].map((key) => ({
      key,
      label: game.i18n.localize(BARBAZUL.ATRIBUTOS[key].label),
      desc: game.i18n.localize(BARBAZUL.ATRIBUTOS[key].desc),
      value: system.atributos[key],
      esFijo: system.atributoFijo === key,
    }));

    const movimientosItems = actor.items
      .filter((i) => i.type === "movimiento")
      .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));

    const mapMove = (m) => ({
      id: m.id,
      name: m.name,
      img: m.img,
      categoria: m.system.categoria,
      tirada: m.system.tirada,
      tieneTirada: m.system.tirada !== "ninguna",
      tiradaLabel: m.system.tirada !== "ninguna" ? game.i18n.localize(BARBAZUL.ATRIBUTOS[m.system.tirada]?.label ?? m.system.tirada) : "",
      activador: m.system.activador,
      opciones: (m.system.opciones ?? []).filter(Boolean),
      acciones: m.system.acciones ?? {},
      esCaraElegida: m.id === system.caraElegidaId,
    });

    const filtro = this._moveFilter || "todos";
    const tieneAnillo = actor.tieneAnillo;

    const gruposMovimientos = ["doncella", "anillo", "salida"]
      .map((catKey) => {
        const cfg = BARBAZUL.CATEGORIAS_MOVIMIENTO[catKey];
        let items = movimientosItems.filter((m) => m.system.categoria === catKey).map(mapMove);
        if (filtro === "tirada") {
          items = items.filter((m) => m.tieneTirada);
        }
        const visiblePorFiltro =
          filtro === "todos" ||
          filtro === catKey ||
          (filtro === "tirada" && items.length > 0);
        return {
          key: catKey,
          label: game.i18n.localize(cfg.label),
          desc: game.i18n.localize(cfg.desc),
          medallion: cfg.medallion,
          requiereAnillo: cfg.requiereAnillo,
          anilloListo: cfg.requiereAnillo && tieneAnillo,
          sinAnillo: cfg.requiereAnillo && !tieneAnillo,
          collapsed: filtro === "todos" && this._collapsedGroups.has(catKey),
          visible: visiblePorFiltro,
          count: items.length,
          items,
        };
      })
      .filter((g) => g.visible);

    // Caras (sendas del libreto) respetando privacidad de "La Cara que Ocultas"
    const carasRaw = movimientosItems.filter((m) => m.system.categoria === "cara").map(mapMove);
    const caraElegida = carasRaw.find((c) => c.esCaraElegida) ?? null;
    const carasVisibles =
      caraElegida && !this._mostrarTodasCaras ? [caraElegida] : carasRaw;

    const totalConTirada = movimientosItems.filter(
      (m) => ["doncella", "anillo", "salida"].includes(m.system.categoria) && m.system.tirada !== "ninguna"
    ).length;

    const filtrosMovimientos = [
      { key: "todos", label: game.i18n.localize("BARBAZUL.Movimientos.FiltroTodos"), active: filtro === "todos" },
      { key: "doncella", label: game.i18n.localize("BARBAZUL.Movimientos.FiltroDoncella"), active: filtro === "doncella" },
      { key: "anillo", label: game.i18n.localize("BARBAZUL.Movimientos.FiltroAnillo"), active: filtro === "anillo" },
      { key: "salida", label: game.i18n.localize("BARBAZUL.Movimientos.FiltroSalida"), active: filtro === "salida" },
      { key: "tirada", label: `${game.i18n.localize("BARBAZUL.Movimientos.FiltroTirada")} (${totalConTirada})`, active: filtro === "tirada" },
    ];

    const novia = BarbazulActor.getNoviaActiva();
    const otrasHermanas = game.actors
      .filter((a) => a.type === "hermana" && a.id !== actor.id)
      .map((a) => a.name);

    return {
      ...context,
      actor,
      system,
      editable: this.isEditable,
      esPropietaria,
      isGM: game.user.isGM,
      libreto: actor.libretoActivo,
      tieneAnillo,
      esInmuneTrauma: actor.esInmuneTrauma,
      tieneNovia: Boolean(novia),
      noviaNombre: novia?.name ?? "",
      atributos,
      gruposMovimientos,
      filtrosMovimientos,
      moveSearch: this._moveSearch,
      todoColapsado: ["cara", "doncella", "anillo", "salida"].every((k) => this._collapsedGroups.has(k)),
      caraCollapsed: this._collapsedGroups.has("cara"),
      caras: carasRaw,
      carasVisibles,
      caraElegida,
      mostrarTodasCaras: this._mostrarTodasCaras,
      tieneOtrasCarasOcultas: Boolean(caraElegida && carasRaw.length > 1),
      puedeVerCaraSecreta: esPropietaria || system.caraRevelada,
      traumaPips: buildPips(system.trauma.value, system.trauma.max),
      estaDesgarrada,
      mostrarDorso,
      pasajeDesgarro: BARBAZUL.PASAJE_DESGARRO,
      pautasDesgarro: BARBAZUL.PAUTAS_DESGARRO,
      otrasHermanas,
      notasHTML: await TextEditor.implementation.enrichHTML(system.notas || "", {
        relativeTo: actor,
        secrets: actor.isOwner,
      }),
      tabs: this._prepareTabs("primary"),
    };
  }

  /** @override */
  async _preparePartContext(partId, context, options) {
    context = await super._preparePartContext(partId, context, options);
    if (["movimientos", "preparativos", "desgarro"].includes(partId)) {
      context.tab = context.tabs[partId];
    }
    return context;
  }

  /** @override */
  _onRender(context, options) {
    super._onRender(context, options);
    const desgarrada = this.actor.system.estaDesgarrada && this._verDorso !== false;
    this.element.classList.toggle("is-desgarrada", desgarrada);

    // Buscador instantáneo en vivo sobre los movimientos (sin re-render)
    const searchInput = this.element.querySelector("[data-bb-move-search]");
    if (searchInput) {
      const applyFilter = (raw) => {
        this._moveSearch = raw;
        const q = raw.trim().toLowerCase();
        this.element.querySelectorAll(".bb-move-row").forEach((row) => {
          const text = row.textContent.toLowerCase();
          row.classList.toggle("is-hidden-search", Boolean(q && !text.includes(q)));
        });
        // Si hay búsqueda activa, expandir temporalmente grupos con coincidencias
        if (q) {
          this.element.querySelectorAll(".bb-move-group").forEach((grp) => {
            const hasVisible = grp.querySelector(".bb-move-row:not(.is-hidden-search)");
            grp.classList.toggle("is-collapsed", !hasVisible);
          });
        }
      };

      searchInput.addEventListener("input", (ev) => applyFilter(ev.target.value));
      if (this._moveSearch) applyFilter(this._moveSearch);
    }
  }

  /** @override */
  async _onDropItem(event, itemOrData) {
    if (!this.isEditable) return false;
    const item =
      itemOrData instanceof Item
        ? itemOrData
        : await Item.implementation.fromDropData(itemOrData);
    if (!item) return false;

    if (item.type === "libreto") {
      await this.actor.aplicarLibreto(item);
      return true;
    }
    if (item.type === "movimiento") {
      return super._onDropItem(event, itemOrData);
    }
    ui.notifications?.warn(game.i18n.localize("BARBAZUL.Notif.DropNoAdmitidoHermana"));
    return false;
  }

  static async _onEditImage() {
    if (!this.isEditable) return;
    const fp = new foundry.applications.apps.FilePicker.implementation({
      type: "image",
      current: this.actor.img,
      callback: (path) => this.actor.update({ img: path }),
    });
    return fp.browse();
  }

  static async _onRollAtributo(event, target) {
    const key = target.dataset.atributo;
    await BarbazulRoller.tirarAtributo(this.actor, key);
  }

  static async _onSetAtributo(event, target) {
    if (!this.isEditable) return;
    const key = target.dataset.atributo;
    const delta = Number(target.dataset.delta || 0);
    const actual = Number(this.actor.system.atributos[key] ?? 0);
    const siguiente = Math.clamp(actual + delta, -2, 3);
    await this.actor.update({ [`system.atributos.${key}`]: siguiente });
  }

  static async _onSetTrauma(event, target) {
    if (!this.isEditable) return;
    const idx = Number(target.dataset.index);
    const actual = this.actor.system.trauma.value;
    const nuevo = idx === actual ? idx - 1 : idx;
    this._verDorso = null;
    await this.actor.establecerTrauma(nuevo);
  }

  static async _onToggleDesgarroVista() {
    this._verDorso = this._verDorso === false ? true : false;
    this.render();
  }

  static async _onAnunciarDesgarro() {
    await this.actor.anunciarDesgarro();
  }

  static async _onUsarMovimiento(event, target) {
    const item = this.actor.items.get(target.dataset.itemId);
    if (!item) return;
    // Si es una Cara oculta y se activa directamente, ofrecemos usarla y revelarla
    if (item.system.categoria === "cara" && item.id === this.actor.system.caraElegidaId && !this.actor.system.caraRevelada) {
      await this.actor.update({ "system.caraRevelada": true });
      await item.update({ "system.secreto": false });
    }
    await item.usar({ actor: this.actor });
  }

  static async _onElegirCara(event, target) {
    if (!this.isEditable) return;
    const itemId = target.dataset.itemId;
    if (!itemId) return;
    const yaElegida = this.actor.system.caraElegidaId === itemId;
    this._mostrarTodasCaras = false;
    await this.actor.update({
      "system.caraElegidaId": yaElegida ? "" : itemId,
      "system.caraRevelada": false,
    });
  }

  static _onToggleTodasCaras() {
    this._mostrarTodasCaras = !this._mostrarTodasCaras;
    this.render();
  }

  static _onToggleGrupo(_event, target) {
    const key = target.dataset.grupo;
    if (!key) return;
    if (this._collapsedGroups.has(key)) this._collapsedGroups.delete(key);
    else this._collapsedGroups.add(key);
    this.render();
  }

  static _onToggleTodosGrupos() {
    const keys = ["cara", "doncella", "anillo", "salida"];
    const allCollapsed = keys.every((k) => this._collapsedGroups.has(k));
    this._collapsedGroups.clear();
    if (!allCollapsed) {
      for (const k of keys) this._collapsedGroups.add(k);
    }
    this.render();
  }

  static _onSetFiltroMovimientos(_event, target) {
    const key = target.dataset.filtro || "todos";
    this._moveFilter = key;
    if (key !== "todos") {
      this._collapsedGroups.delete(key);
    }
    this.render();
  }

  static async _onRevelarCara() {
    if (!this.isEditable) return;
    await this.actor.revelarCara();
  }

  static async _onProponerVerdad(_event, target) {
    if (!this.isEditable) return;
    const tipo = target.dataset.tipo;
    const novia = BarbazulActor.getNoviaActiva();
    if (!novia) {
      ui.notifications?.warn(game.i18n.localize("BARBAZUL.Notif.SinNovia"));
      return;
    }
    await BarbazulChat.registrarVerdadDirecta(novia, tipo, this.actor);
  }

  static async _onAjustarTrauma(_event, target) {
    if (!this.isEditable) return;
    const delta = Number(target.dataset.delta || 0);
    await this.actor.ajustarTrauma(delta);
  }

  static async _onCrearMovimiento(event, target) {
    if (!this.isEditable) return;
    const categoria = target.dataset.categoria || "doncella";
    const [created] = await this.actor.createEmbeddedDocuments("Item", [
      {
        name:
          categoria === "cara"
            ? game.i18n.localize("BARBAZUL.Movimientos.NuevaCara")
            : game.i18n.localize("BARBAZUL.Movimientos.Nuevo"),
        type: "movimiento",
        system: { categoria },
      },
    ]);
    created?.sheet?.render(true);
  }

  static async _onAbrirItem(event, target) {
    const item = this.actor.items.get(target.dataset.itemId);
    item?.sheet?.render(true);
  }

  static async _onBorrarItem(event, target) {
    if (!this.isEditable) return;
    const itemId = target.dataset.itemId;
    if (!itemId) return;
    if (this.actor.system.caraElegidaId === itemId) {
      await this.actor.update({ "system.caraElegidaId": "", "system.caraRevelada": false });
    }
    await this.actor.deleteEmbeddedDocuments("Item", [itemId]);
  }

  static async _onPasarAnillo() {
    const novia = BarbazulActor.getNoviaActiva();
    if (!novia) {
      ui.notifications?.warn(game.i18n.localize("BARBAZUL.Notif.SinNovia"));
      return;
    }
    await BarbazulChat.abrirSelectorAnillo(novia, { renuncia: false });
  }

  static async _onRenunciarAnillo() {
    const novia = BarbazulActor.getNoviaActiva();
    if (!novia) {
      ui.notifications?.warn(game.i18n.localize("BARBAZUL.Notif.SinNovia"));
      return;
    }
    await BarbazulChat.abrirSelectorAnillo(novia, { renuncia: true });
  }

  static async _onAbrirNovia() {
    const novia = BarbazulActor.getNoviaActiva();
    if (!novia) {
      ui.notifications?.warn(game.i18n.localize("BARBAZUL.Notif.SinNovia"));
      return;
    }
    novia.sheet?.render(true);
  }

  static async _onRestaurarBasicos() {
    if (!this.isEditable) return;
    const existentes = new Set(
      this.actor.items
        .filter((i) => i.type === "movimiento")
        .map((i) => i.name.trim().toLowerCase())
    );
    const faltantes = BARBAZUL.MOVIMIENTOS_BASICOS.filter(
      (m) => !existentes.has(m.name.trim().toLowerCase())
    ).map((m, idx) => ({
      ...foundry.utils.deepClone(m),
      sort: (idx + 1) * 10000,
    }));

    if (faltantes.length) {
      await this.actor.createEmbeddedDocuments("Item", faltantes);
      ui.notifications?.info(
        game.i18n.format("BARBAZUL.Notif.BasicosRestaurados", { cantidad: faltantes.length })
      );
    } else {
      ui.notifications?.info(game.i18n.localize("BARBAZUL.Notif.BasicosCompletos"));
    }
  }
}
