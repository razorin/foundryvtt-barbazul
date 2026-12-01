import { BARBAZUL } from "../config.mjs";

const { api, sheets } = foundry.applications;
const { TextEditor } = foundry.applications.ux;

export class BarbazulHabitanteSheet extends api.HandlebarsApplicationMixin(sheets.ActorSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["barbazul", "sheet", "actor", "habitante"],
    position: {
      width: 660,
      height: 680,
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
      crearMovimiento: this._onCrearMovimiento,
      usarMovimiento: this._onUsarMovimiento,
      abrirItem: this._onAbrirItem,
      borrarItem: this._onBorrarItem,
    },
  };

  static PARTS = {
    body: {
      template: "systems/barbazul/templates/actor/habitante-sheet.hbs",
      scrollable: [""],
    },
  };

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const actor = this.actor;
    const system = actor.system;

    return {
      ...context,
      actor,
      system,
      editable: this.isEditable,
      isGM: game.user.isGM,
      naturalezas: Object.entries(BARBAZUL.NATURALEZAS_HABITANTE).map(([key, label]) => ({
        key,
        label: game.i18n.localize(label),
        selected: system.naturaleza === key,
      })),
      movimientos: actor.items.filter((i) => i.type === "movimiento"),
      descripcionHTML: await TextEditor.implementation.enrichHTML(system.descripcion || "", {
        relativeTo: actor,
        secrets: actor.isOwner,
      }),
      secretosHTML: await TextEditor.implementation.enrichHTML(system.secretos || "", {
        relativeTo: actor,
        secrets: game.user.isGM,
      }),
    };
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

  static async _onCrearMovimiento() {
    if (!this.isEditable) return;
    const [created] = await this.actor.createEmbeddedDocuments("Item", [
      {
        name: game.i18n.localize("BARBAZUL.Movimientos.NuevoHabitante"),
        type: "movimiento",
        system: { categoria: "habitante" },
      },
    ]);
    created?.sheet?.render(true);
  }

  static async _onUsarMovimiento(event, target) {
    const item = this.actor.items.get(target.dataset.itemId);
    await item?.usar({ actor: this.actor });
  }

  static async _onAbrirItem(event, target) {
    const item = this.actor.items.get(target.dataset.itemId);
    item?.sheet?.render(true);
  }

  static async _onBorrarItem(event, target) {
    if (!this.isEditable) return;
    const itemId = target.dataset.itemId;
    if (itemId) await this.actor.deleteEmbeddedDocuments("Item", [itemId]);
  }
}
