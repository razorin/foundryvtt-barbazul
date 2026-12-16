import { BARBAZUL } from "../config.mjs";
import { BarbazulRoller } from "../dice/roller.mjs";

const DEFAULT_ITEM_ICONS = {
  libreto: "systems/barbazul/assets/icons/libreto.svg",
  movimiento: "systems/barbazul/assets/icons/movimiento.svg",
  prenda: "systems/barbazul/assets/icons/prenda.svg",
  llave: "systems/barbazul/assets/icons/llave.svg",
  habitacion: "systems/barbazul/assets/icons/keyhole.svg",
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

    // Las Habitaciones contienen Horrores secretos: nacen privadas (solo Guardesa) salvo que se indique otra cosa
    if (this.type === "habitacion" && !data.ownership) {
      this.updateSource({ ownership: { default: 0 } });
    }
  }

  /**
   * Activa el Item en mesa (tirada/tarjeta de Movimiento, carga de Habitación en Pantalla de Guardesa,
   * o tarjeta descriptiva de Prenda/Llave/Libreto).
   */
  async usar(options = {}) {
    if (this.type === "movimiento") {
      return BarbazulRoller.ejecutarMovimiento(this, options);
    }

    if (this.type === "habitacion") {
      if (game.user.isGM && game.barbazul?.guardesaScreen) {
        await game.barbazul.guardesaScreen.cargarHabitacion(this);
        await game.barbazul.guardesaScreen.render({ force: true, tab: "amenazas" });
      }
      return null;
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
