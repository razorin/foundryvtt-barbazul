import { BarbazulActor } from "../documents/actor.mjs";

/**
 * Listeners ligeros y de 1 clic para las tarjetas de chat.
 * Sin diálogos innecesarios ni formularios que corten la escena.
 */
export class BarbazulChat {
  static registerHooks() {
    Hooks.on("renderChatMessageHTML", (message, html) => {
      this._attachListeners(message, html);
    });
  }

  static _attachListeners(message, html) {
    if (!html) return;

    html.querySelectorAll("[data-bb-action='toggleOpcion']").forEach((el) => {
      el.addEventListener("click", () => el.classList.toggle("is-picked"));
    });

    html.querySelectorAll("[data-bb-action='ajustarTrauma']").forEach((btn) => {
      btn.addEventListener("click", async (ev) => {
        ev.preventDefault();
        const delta = Number(btn.dataset.delta || 0);
        const actor = this._resolveActor(message, btn.dataset.actorId);
        if (!actor || actor.type !== "hermana") {
          ui.notifications?.warn(game.i18n.localize("BARBAZUL.Notif.SinHermanaActiva"));
          return;
        }
        if (!actor.isOwner) {
          ui.notifications?.warn(game.i18n.localize("BARBAZUL.Notif.SinPermiso"));
          return;
        }
        await actor.ajustarTrauma(delta);
        ui.notifications?.info(
          delta > 0
            ? game.i18n.format("BARBAZUL.Notif.TraumaMarcado", { actor: actor.name })
            : game.i18n.format("BARBAZUL.Notif.TraumaCurado", { actor: actor.name })
        );
      });
    });

    html.querySelectorAll("[data-bb-action='pasarAnillo'], [data-bb-action='renunciarAnillo']").forEach((btn) => {
      btn.addEventListener("click", async (ev) => {
        ev.preventDefault();
        const renuncia = btn.dataset.bbAction === "renunciarAnillo";
        const novia = BarbazulActor.getNoviaActiva();
        if (!novia) {
          ui.notifications?.warn(game.i18n.localize("BARBAZUL.Notif.SinNovia"));
          return;
        }
        await this.abrirSelectorAnillo(novia, { renuncia });
      });
    });

    // Proponer una Verdad: 1 clic directo, sin formularios que corten la escena
    html.querySelectorAll("[data-bb-action='anotarPrenda']").forEach((btn) => {
      btn.addEventListener("click", async (ev) => {
        ev.preventDefault();
        const tipo = btn.dataset.tipo;
        const novia = BarbazulActor.getNoviaActiva();
        if (!novia) {
          ui.notifications?.warn(game.i18n.localize("BARBAZUL.Notif.SinNovia"));
          return;
        }
        const hermana = this._resolveActor(message, btn.dataset.actorId);
        await this.registrarVerdadDirecta(novia, tipo, hermana);
      });
    });
  }

  static _resolveActor(message, explicitId) {
    const id = explicitId || message.flags?.barbazul?.actorId || message.speaker?.actor;
    if (id) return game.actors.get(id) ?? null;
    return game.user.character?.type === "hermana" ? game.user.character : null;
  }

  /**
   * Registra directamente una Prenda de Fidelidad o Deslealtad en 1 clic sin modales:
   * actualiza el marcador en La Novia, cura/marca 1 Trauma en la Hermana y deja un breve aviso en chat.
   */
  static async registrarVerdadDirecta(novia, tipo, hermana = null) {
    if (!novia || (tipo !== "fidelidad" && tipo !== "deslealtad")) return;
    await novia.registrarPrendaEnMarcador(tipo, { hermana });
    const esFidelidad = tipo === "fidelidad";
    const total = novia.system[tipo];

    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: hermana ?? novia }),
      content: `
        <div class="bb-chat-card ${esFidelidad ? "bb-chat-fidelidad" : "bb-chat-deslealtad"}">
          <header class="bb-chat-header">
            <img class="bb-chat-medallion" src="systems/barbazul/assets/medallions/${tipo}.webp" alt="" />
            <div class="bb-chat-titles">
              <span class="bb-chat-cat">${game.i18n.localize("BARBAZUL.Prenda.VerdadPropuestaChat")}</span>
              <h3>${esFidelidad ? game.i18n.localize("BARBAZUL.Prenda.Fidelidad") : game.i18n.localize("BARBAZUL.Prenda.Deslealtad")} (${total}/3)</h3>
            </div>
          </header>
          <p class="bb-chat-trigger">
            ${esFidelidad
              ? game.i18n.localize("BARBAZUL.Prenda.EfectoFidelidad")
              : game.i18n.localize("BARBAZUL.Prenda.EfectoDeslealtad")}
          </p>
        </div>
      `,
    });
  }

  /**
   * Selector mínimo de 1 clic (botones por Hermana, sin dropdown) para pasar/renunciar al Anillo.
   */
  static async abrirSelectorAnillo(novia, { renuncia = false } = {}) {
    const hermanas = novia.hermanasVinculadas.length
      ? novia.hermanasActivas
      : game.actors.filter((a) => a.type === "hermana");

    const candidatas = hermanas.filter((h) => !h.system.estaDesgarrada && h.id !== novia.system.anillo.portadoraId);
    if (!candidatas.length) {
      ui.notifications?.warn(game.i18n.localize("BARBAZUL.Notif.SinCandidatasAnillo"));
      return;
    }

    // Si solo queda una candidata, pasa directamente sin preguntar
    if (candidatas.length === 1) {
      await novia.pasarAnillo(candidatas[0].id, { renuncia });
      return;
    }

    const buttons = candidatas.map((h) => ({
      action: h.id,
      label: h.name,
      icon: "fas fa-ring",
      callback: () => novia.pasarAnillo(h.id, { renuncia }),
    }));

    const title = renuncia
      ? game.i18n.localize("BARBAZUL.Dialog.RenunciarAnilloTitulo")
      : game.i18n.localize("BARBAZUL.Dialog.PasarAnilloTitulo");

    await foundry.applications.api.DialogV2.wait({
      window: { title, icon: "fas fa-ring" },
      content: `<p class="bb-dialog-hint">${renuncia ? game.i18n.localize("BARBAZUL.Dialog.RenunciarAnilloHint") : game.i18n.localize("BARBAZUL.Dialog.PasarAnilloHint")}</p>`,
      buttons,
      rejectClose: false,
    });
  }
}
