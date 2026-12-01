import { BARBAZUL } from "../config.mjs";
import { BarbazulRoller } from "../dice/roller.mjs";

const DEFAULT_ITEM_ICONS = {
  libreto: "systems/barbazul/assets/icons/libreto.svg",
  movimiento: "systems/barbazul/assets/icons/movimiento.svg",
  prenda: "systems/barbazul/assets/icons/prenda.svg",
  llave: "systems/barbazul/assets/icons/llave.svg",
};

export class BarbazulItem extends Item {
  /** @override */
  async _preCreate(data, options, user) {
    await super._preCreate(data, options, user);

    if (!data.img || data.img === "icons/svg/item-bag.svg") {
      let img = DEFAULT_ITEM_ICONS[this.type] ?? "systems/barbazul/assets/icons/keyhole.svg";
      if (this.type === "movimiento") {
        const cat = data.system?.categoria ?? this.system?.categoria ?? "doncella";
        img = BARBAZUL.CATEGORIAS_MOVIMIENTO[cat]?.medallion ?? img;
      } else if (this.type === "prenda") {
        const tipo = data.system?.tipo ?? this.system?.tipo;
        if (tipo === "fidelidad") img = "systems/barbazul/assets/medallions/fidelidad.webp";
        else if (tipo === "deslealtad") img = "systems/barbazul/assets/medallions/deslealtad.webp";
      }
      this.updateSource({ img });
    }
  }

  /**
   * Activa el Item en mesa (tirada/tarjeta de Movimiento o tarjeta descriptiva de Prenda/Llave/Libreto).
   */
  async usar(options = {}) {
    if (this.type === "movimiento") {
      return BarbazulRoller.ejecutarMovimiento(this, options);
    }

    const actor = options.actor ?? this.actor ?? null;
    const content = await foundry.applications.handlebars.renderTemplate(
      "systems/barbazul/templates/chat/item-card.hbs",
      {
        item: this,
        actor,
        system: this.system,
        tipoLabel: game.i18n.localize(`TYPES.Item.${this.type}`),
      }
    );

    return ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      content,
    });
  }
}
