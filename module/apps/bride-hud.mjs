import { BarbazulActor } from "../documents/actor.mjs";
import { BarbazulChat } from "../dice/chat.mjs";
import { buildPips } from "../helpers/handlebars.mjs";

const { api } = foundry.applications;

/**
 * HUD discreto y colapsable en mesa:
 *  - Portadora actual del Anillo de Bodas (clic para pasar)
 *  - Marcador de Prendas: Fidelidad (3) / Deslealtad (3) (clic abre La Novia)
 *  - Solo DJ: 1 único botón para abrir la Pantalla de la Guardesa
 *  - Sin Tarjeta X (se respeta el uso de módulos dedicados)
 */
export class BarbazulBrideHUD extends api.HandlebarsApplicationMixin(api.ApplicationV2) {
  _collapsed = false;

  static DEFAULT_OPTIONS = {
    id: "barbazul-bride-hud",
    classes: ["barbazul", "bb-hud-app"],
    window: {
      frame: false,
      positioned: false,
    },
    actions: {
      toggleCollapse: this._onToggleCollapse,
      abrirNovia: this._onAbrirNovia,
      pasarAnillo: this._onPasarAnillo,
      abrirPantallaGuardesa: this._onAbrirPantallaGuardesa,
    },
  };

  static PARTS = {
    hud: {
      template: "systems/barbazul/templates/apps/bride-hud.hbs",
    },
  };

  /** @override */
  async _prepareContext() {
    const novia = BarbazulActor.getNoviaActiva();
    const portadoraId = novia?.system?.anillo?.portadoraId ?? "";
    const portadora = portadoraId ? game.actors.get(portadoraId) : null;

    return {
      collapsed: this._collapsed,
      isGM: game.user.isGM,
      novia,
      portadora,
      fidelidadPips: buildPips(novia?.system?.fidelidad ?? 0, 3),
      deslealtadPips: buildPips(novia?.system?.deslealtad ?? 0, 3),
    };
  }

  /** @override */
  _insertElement(element) {
    const existing = document.getElementById(this.id);
    if (existing) existing.replaceWith(element);
    else document.body.appendChild(element);
    return element;
  }

  static _onToggleCollapse() {
    this._collapsed = !this._collapsed;
    this.render();
  }

  static _onAbrirNovia() {
    const novia = BarbazulActor.getNoviaActiva();
    if (!novia) {
      ui.notifications?.warn(game.i18n.localize("BARBAZUL.Notif.SinNovia"));
      return;
    }
    novia.sheet?.render(true);
  }

  static async _onPasarAnillo() {
    const novia = BarbazulActor.getNoviaActiva();
    if (!novia) {
      ui.notifications?.warn(game.i18n.localize("BARBAZUL.Notif.SinNovia"));
      return;
    }
    await BarbazulChat.abrirSelectorAnillo(novia, { renuncia: false });
  }

  static _onAbrirPantallaGuardesa() {
    if (!game.user.isGM) return;
    game.barbazul.guardesaScreen?.syncWithActiveScene();
    game.barbazul.guardesaScreen?.render(true);
  }
}
