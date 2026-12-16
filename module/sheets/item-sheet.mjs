import { BARBAZUL } from "../config.mjs";
import { BarbazulRooms } from "../helpers/room-scene.mjs";

const { api, sheets } = foundry.applications;
const { TextEditor } = foundry.applications.ux;

export class BarbazulItemSheet extends api.HandlebarsApplicationMixin(sheets.ItemSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["barbazul", "sheet", "item"],
    position: {
      width: 740,
      height: 740,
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
      usarItem: this._onUsarItem,
      addOpcion: this._onAddOpcion,
      removeOpcion: this._onRemoveOpcion,
      addCara: this._onAddCara,
      removeCara: this._onRemoveCara,
      addObjetoHabitacion: this._onAddObjetoHabitacion,
      removeObjetoHabitacion: this._onRemoveObjetoHabitacion,
      addHorrorHabitacion: this._onAddHorrorHabitacion,
      removeHorrorHabitacion: this._onRemoveHorrorHabitacion,
      abrirEnPantalla: this._onAbrirEnPantalla,
      activarEscenaHabitacion: this._onActivarEscenaHabitacion,
      mostrarIlustracion: this._onMostrarIlustracion,
      abrirEscenaVinculada: this._onAbrirEscenaVinculada,
    },
  };

  static PARTS = {
    header: { template: "systems/barbazul/templates/item/item-header.hbs" },
    body: {
      template: "systems/barbazul/templates/item/item-body.hbs",
      scrollable: [""],
    },
  };

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const item = this.item;
    const system = item.system;

    const toSelect = (obj, current) =>
      Object.entries(obj).map(([key, val]) => ({
        key,
        label: game.i18n.localize(typeof val === "string" ? val : val.label),
        selected: current === key,
      }));

    const ctx = {
      ...context,
      item,
      system,
      editable: this.isEditable,
      esGM: game.user.isGM,
      tipoLabel: game.i18n.localize(`TYPES.Item.${item.type}`),
      esLibreto: item.type === "libreto",
      esMovimiento: item.type === "movimiento",
      esPrenda: item.type === "prenda",
      esLlave: item.type === "llave",
      esHabitacion: item.type === "habitacion",
      descripcionHTML: await TextEditor.implementation.enrichHTML(system.descripcion || "", {
        relativeTo: item,
        secrets: item.isOwner,
      }),
    };

    if (item.type === "libreto") {
      ctx.atributosSelect = toSelect(BARBAZUL.ATRIBUTOS, system.atributoFijo);
      ctx.aspectosSelect = toSelect(BARBAZUL.ASPECTOS_NOVIA, system.aspectoClave);
      ctx.caras = (system.caras ?? []).map((c, index) => ({ ...c, index }));
    } else if (item.type === "movimiento") {
      ctx.categoriasSelect = toSelect(BARBAZUL.CATEGORIAS_MOVIMIENTO, system.categoria);
      ctx.tiradasSelect = toSelect(BARBAZUL.TIRADAS, system.tirada);
      ctx.opciones = (system.opciones ?? []).map((texto, index) => ({ texto, index }));
      ctx.resultado10HTML = await TextEditor.implementation.enrichHTML(system.resultado10 || "", { relativeTo: item });
      ctx.resultado79HTML = await TextEditor.implementation.enrichHTML(system.resultado79 || "", { relativeTo: item });
      ctx.resultado6HTML = await TextEditor.implementation.enrichHTML(system.resultado6 || "", { relativeTo: item });
    } else if (item.type === "prenda") {
      ctx.tiposPrendaSelect = toSelect(BARBAZUL.TIPOS_PRENDA, system.tipo);
      ctx.tiposHabitacionSelect = toSelect(BARBAZUL.TIPOS_HABITACION, system.tipoHabitacion);
      ctx.verdadHTML = await TextEditor.implementation.enrichHTML(system.verdad || "", { relativeTo: item });
    } else if (item.type === "habitacion") {
      ctx.alasSelect = toSelect(BARBAZUL.ALAS_HABITACION, system.ala || "personalizada");
      ctx.amenazasSelect = Object.entries(BARBAZUL.AMENAZAS_HABITACION).map(([key, cfg]) => ({
        key,
        label: cfg.label,
        selected: (system.amenaza || "cuerpo") === key,
      }));
      ctx.aspectosSugeridos =
        BARBAZUL.AMENAZAS_HABITACION[system.amenaza || "cuerpo"]?.aspectos ?? [];
      ctx.objetosHabitacion = (system.objetos ?? []).map((texto, index) => ({ texto, index }));
      ctx.horroresHabitacion = (system.horrores ?? []).map((h, index) => ({
        nombre: h.nombre || "",
        texto: h.texto || "",
        index,
      }));
      ctx.escenasSelect = (game.scenes?.contents ?? [])
        .map((s) => ({
          uuid: s.uuid,
          name: s.name,
          selected: system.escenaUuid === s.uuid,
        }))
        .sort((a, b) => a.name.localeCompare(b.name));
      ctx.escenaVinculada = system.escenaUuid
        ? game.scenes?.find((s) => s.uuid === system.escenaUuid) ?? null
        : null;
      ctx.notasGuardesaHTML = await TextEditor.implementation.enrichHTML(system.notasGuardesa || "", {
        relativeTo: item,
        secrets: game.user.isGM,
      });
    }

    return ctx;
  }

  /** @override */
  _onRender(context, options) {
    super._onRender(context, options);

    // Permitir arrastrar una Escena sobre la ficha de una Habitación para vincularla
    if (this.item.type === "habitacion" && this.isEditable) {
      this.element.addEventListener("dragover", (ev) => ev.preventDefault());
      this.element.addEventListener("drop", (ev) => this._onDropScene(ev));
    }
  }

  async _onDropScene(event) {
    if (!this.isEditable || this.item.type !== "habitacion") return;
    let data;
    try {
      data = TextEditor.implementation.getDragEventData(event);
    } catch {
      return;
    }
    if (data?.type !== "Scene" || !data.uuid) return;
    event.preventDefault();
    const scene = await fromUuid(data.uuid);
    if (!scene || scene.documentName !== "Scene") return;
    await this.item.update({ "system.escenaUuid": scene.uuid });
    ui.notifications?.info(
      game.i18n.format("BARBAZUL.Notif.EscenaVinculada", {
        escena: scene.name,
        habitacion: this.item.name,
      })
    );
  }

  static async _onEditImage() {
    if (!this.isEditable) return;
    const fp = new foundry.applications.apps.FilePicker.implementation({
      type: "image",
      current: this.item.img,
      callback: (path) => {
        const update = { img: path };
        if (this.item.type === "habitacion") {
          update["system.thumb"] = path;
        }
        return this.item.update(update);
      },
    });
    return fp.browse();
  }

  static async _onUsarItem() {
    await this.item.usar();
  }

  static async _onAddOpcion() {
    if (!this.isEditable || this.item.type !== "movimiento") return;
    const opciones = [...(this.item.system.opciones ?? []), ""];
    await this.item.update({ "system.opciones": opciones });
  }

  static async _onRemoveOpcion(event, target) {
    if (!this.isEditable || this.item.type !== "movimiento") return;
    const idx = Number(target.dataset.index);
    const opciones = (this.item.system.opciones ?? []).filter((_, i) => i !== idx);
    await this.item.update({ "system.opciones": opciones });
  }

  static async _onAddCara() {
    if (!this.isEditable || this.item.type !== "libreto") return;
    const caras = [
      ...(this.item.system.caras ?? []),
      {
        nombre: game.i18n.localize("BARBAZUL.Movimientos.NuevaCara"),
        activador: "",
        descripcion: "",
        opciones: [],
        marcarTrauma: false,
        curarTrauma: false,
      },
    ];
    await this.item.update({ "system.caras": caras });
  }

  static async _onRemoveCara(event, target) {
    if (!this.isEditable || this.item.type !== "libreto") return;
    const idx = Number(target.dataset.index);
    const caras = (this.item.system.caras ?? []).filter((_, i) => i !== idx);
    await this.item.update({ "system.caras": caras });
  }

  static async _onAddObjetoHabitacion() {
    if (!this.isEditable || this.item.type !== "habitacion") return;
    const objetos = [...(this.item.system.objetos ?? []), ""];
    await this.item.update({ "system.objetos": objetos });
  }

  static async _onRemoveObjetoHabitacion(_event, target) {
    if (!this.isEditable || this.item.type !== "habitacion") return;
    const idx = Number(target.dataset.index);
    const objetos = (this.item.system.objetos ?? []).filter((_, i) => i !== idx);
    await this.item.update({ "system.objetos": objetos });
  }

  static async _onAddHorrorHabitacion() {
    if (!this.isEditable || this.item.type !== "habitacion") return;
    const horrores = [...(this.item.system.horrores ?? []), { nombre: "", texto: "" }];
    await this.item.update({ "system.horrores": horrores });
  }

  static async _onRemoveHorrorHabitacion(_event, target) {
    if (!this.isEditable || this.item.type !== "habitacion") return;
    const idx = Number(target.dataset.index);
    const horrores = (this.item.system.horrores ?? []).filter((_, i) => i !== idx);
    await this.item.update({ "system.horrores": horrores });
  }

  static async _onAbrirEnPantalla() {
    if (!game.user.isGM || this.item.type !== "habitacion") return;
    await this.item.usar();
  }

  static async _onActivarEscenaHabitacion() {
    if (!game.user.isGM || this.item.type !== "habitacion") return;
    await BarbazulRooms.activateRoomScene(this.item);
  }

  static async _onMostrarIlustracion() {
    if (this.item.type !== "habitacion") return;
    await BarbazulRooms.shareRoomIllustration(this.item);
  }

  static async _onAbrirEscenaVinculada() {
    if (!game.user.isGM || !this.item.system?.escenaUuid) return;
    const scene = game.scenes?.find((s) => s.uuid === this.item.system.escenaUuid);
    scene?.sheet?.render(true);
  }
}
