import { BARBAZUL } from "../config.mjs";

const { api, sheets } = foundry.applications;
const { TextEditor } = foundry.applications.ux;

export class BarbazulItemSheet extends api.HandlebarsApplicationMixin(sheets.ItemSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["barbazul", "sheet", "item"],
    position: {
      width: 640,
      height: 660,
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
      tipoLabel: game.i18n.localize(`TYPES.Item.${item.type}`),
      esLibreto: item.type === "libreto",
      esMovimiento: item.type === "movimiento",
      esPrenda: item.type === "prenda",
      esLlave: item.type === "llave",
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
    }

    return ctx;
  }

  static async _onEditImage() {
    if (!this.isEditable) return;
    const fp = new foundry.applications.apps.FilePicker.implementation({
      type: "image",
      current: this.item.img,
      callback: (path) => this.item.update({ img: path }),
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
}
