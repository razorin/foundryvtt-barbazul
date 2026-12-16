import { BARBAZUL } from "../config.mjs";
import { BarbazulChat } from "../dice/chat.mjs";
import { buildPips } from "../helpers/handlebars.mjs";

const { api, sheets } = foundry.applications;

export class BarbazulNoviaSheet extends api.HandlebarsApplicationMixin(sheets.ActorSheetV2) {
  _activeContextMenu = null;

  static DEFAULT_OPTIONS = {
    classes: ["barbazul", "sheet", "actor", "novia"],
    position: {
      width: 860,
      height: 780,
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
      setFidelidad: this._onSetFidelidad,
      setDeslealtad: this._onSetDeslealtad,
      entregarAnillo: this._onEntregarAnillo,
      pasarAnilloDialog: this._onPasarAnilloDialog,
      abrirHermana: this._onAbrirHermana,
      toggleHermanaActiva: this._onToggleHermanaActiva,
      desvincularHermana: this._onDesvincularHermana,
      cargarTodasHermanas: this._onCargarTodasHermanas,
      sincronizarConectadas: this._onSincronizarConectadas,
      reiniciarPartida: this._onReiniciarPartida,
      crearPrenda: this._onCrearPrenda,
      abrirItem: this._onAbrirItem,
      usarItem: this._onUsarItem,
      borrarItem: this._onBorrarItem,
      definirNoviaActiva: this._onDefinirNoviaActiva,
    },
  };

  // Vista única compartida sin pestaña de Habitación Prohibida (evita spoilers a jugadoras)
  static PARTS = {
    header: { template: "systems/barbazul/templates/actor/novia-header.hbs" },
    body: {
      template: "systems/barbazul/templates/actor/novia-hermandad.hbs",
      scrollable: [""],
    },
  };

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const actor = this.actor;
    const system = actor.system;

    const portadoraId = system.anillo.portadoraId;
    const inmunes = system.anillo.inmunesIds ?? [];
    const inactivasSet = new Set(system.inactivas ?? []);

    const hermanas = actor.hermanasVinculadas.map((h) => {
      const activa = !inactivasSet.has(h.id);
      // Buscar jugadoras (no DJ) propietarias de esta Hermana
      const propietarias = game.users.filter(
        (u) => !u.isGM && h.testUserPermission(u, CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER)
      );
      const jugadoraPrincipal = propietarias.find((u) => u.active) ?? propietarias[0] ?? null;

      return {
        id: h.id,
        name: h.name,
        img: h.img,
        arquetipo: h.system.arquetipoNombre || game.i18n.localize("BARBAZUL.Hermana.SinLibreto"),
        activa,
        jugadoraNombre: jugadoraPrincipal?.name ?? "",
        jugadoraConectada: Boolean(jugadoraPrincipal?.active),
        traumaValue: h.system.trauma.value,
        traumaMax: h.system.trauma.max,
        traumaPips: buildPips(h.system.trauma.value, h.system.trauma.max),
        desgarrada: h.system.estaDesgarrada,
        tieneAnillo: activa && h.id === portadoraId,
        inmune: activa && inmunes.includes(h.id),
        regaloBoda: h.system.preparativos?.regaloBoda || "",
        aspectoClave: h.system.aspectoClave,
        aspectoRespuesta: h.system.preparativos?.respuestaFisica1 || "",
        caraRevelada: h.system.caraRevelada,
        caraNombre: h.system.caraRevelada ? (h.items.get(h.system.caraElegidaId)?.name ?? "") : "",
      };
    });

    const hermanasActivas = hermanas.filter((h) => h.activa);
    const portadora = hermanasActivas.find((h) => h.tieneAnillo) ?? null;

    const aspectoPorClave = (clave) => {
      if (system.aspecto?.[clave]) return system.aspecto[clave];
      const match = hermanasActivas.find((h) => h.aspectoClave === clave && h.aspectoRespuesta);
      return match?.aspectoRespuesta ?? "";
    };

    const prendas = actor.items.filter((i) => i.type === "prenda");
    const activaId = game.settings?.get?.(BARBAZUL.SYSTEM_ID, "noviaActivaId") || "";

    return {
      ...context,
      actor,
      system,
      editable: this.isEditable,
      isGM: game.user.isGM,
      esNoviaActiva:
        activaId === actor.id || (!activaId && game.actors.find((a) => a.type === "novia")?.id === actor.id),
      hermanas,
      numActivas: hermanasActivas.length,
      numTotal: hermanas.length,
      faltanLibretos: hermanas.length < 5,
      portadora,
      fidelidadPips: buildPips(system.fidelidad, 3),
      deslealtadPips: buildPips(system.deslealtad, 3),
      aspectoCompuesto: {
        cabello: aspectoPorClave("cabello"),
        boca: aspectoPorClave("boca"),
        manos: aspectoPorClave("manos"),
        cuerpo: aspectoPorClave("cuerpo"),
        ojos: aspectoPorClave("ojos"),
      },
      prendas,
    };
  }

  /** @override */
  _onRender(context, options) {
    super._onRender(context, options);
    this._closeContextMenu();

    // Menú contextual (clic derecho) sobre cada tarjeta de Hermana
    this.element.querySelectorAll(".bb-sister-card[data-hermana-id]").forEach((card) => {
      card.addEventListener("contextmenu", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        this._openSisterContextMenu(ev, card.dataset.hermanaId);
      });
    });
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
  }

  _openSisterContextMenu(event, hermanaId) {
    this._closeContextMenu();
    const hermana = game.actors.get(hermanaId);
    if (!hermana) return;

    const activa = this.actor.esHermanaActiva(hermanaId);
    const esPortadora = this.actor.system.anillo.portadoraId === hermanaId;

    const entries = [
      {
        icon: activa ? "fas fa-user-slash" : "fas fa-user-check",
        label: activa
          ? game.i18n.localize("BARBAZUL.Novia.CtxDesactivar")
          : game.i18n.localize("BARBAZUL.Novia.CtxActivar"),
        show: this.isEditable,
        onClick: () => this.actor.establecerHermanaActiva(hermanaId, !activa),
      },
      {
        icon: "fas fa-ring",
        label: game.i18n.localize("BARBAZUL.Acciones.DarAnillo"),
        show: this.isEditable && activa && !esPortadora && !hermana.system.estaDesgarrada,
        onClick: () => this.actor.pasarAnillo(hermanaId, { renuncia: false }),
      },
      {
        icon: "fas fa-book-open",
        label: game.i18n.localize("BARBAZUL.Novia.CtxAbrir"),
        show: true,
        onClick: () => hermana.sheet?.render(true),
      },
      {
        icon: "fas fa-user-tag",
        label: game.i18n.localize("BARBAZUL.Novia.CtxAsignarJugadora"),
        show: game.user.isGM,
        onClick: () => this._abrirAsignarJugadora(hermana),
      },
      {
        icon: "fas fa-unlink",
        label: game.i18n.localize("BARBAZUL.Acciones.Desvincular"),
        show: this.isEditable,
        danger: true,
        onClick: () => this.actor.desvincularHermana(hermanaId),
      },
    ].filter((e) => e.show);

    const menu = document.createElement("nav");
    menu.className = "bb-context-menu";
    menu.style.left = `${event.clientX}px`;
    menu.style.top = `${event.clientY}px`;

    for (const item of entries) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `bb-ctx-item ${item.danger ? "is-danger" : ""}`;
      btn.innerHTML = `<i class="${item.icon}"></i><span>${foundry.utils.escapeHTML(item.label)}</span>`;
      btn.addEventListener("click", async () => {
        this._closeContextMenu();
        await item.onClick();
      });
      menu.appendChild(btn);
    }

    document.body.appendChild(menu);
    this._activeContextMenu = menu;

    // Ajustar si se sale del borde inferior o derecho
    const rect = menu.getBoundingClientRect();
    if (rect.right > window.innerWidth) menu.style.left = `${window.innerWidth - rect.width - 8}px`;
    if (rect.bottom > window.innerHeight) menu.style.top = `${window.innerHeight - rect.height - 8}px`;

    const dismiss = (ev) => {
      if (!menu.contains(ev.target)) {
        this._closeContextMenu();
        document.removeEventListener("pointerdown", dismiss, true);
        document.removeEventListener("keydown", onKey);
      }
    };
    const onKey = (ev) => {
      if (ev.key === "Escape") {
        this._closeContextMenu();
        document.removeEventListener("pointerdown", dismiss, true);
        document.removeEventListener("keydown", onKey);
      }
    };
    document.addEventListener("pointerdown", dismiss, true);
    document.addEventListener("keydown", onKey);
  }

  async _abrirAsignarJugadora(hermana) {
    const jugadoras = game.users.filter((u) => !u.isGM);
    if (!jugadoras.length) {
      ui.notifications?.warn(game.i18n.localize("BARBAZUL.Notif.SinJugadoras"));
      return;
    }

    const buttons = jugadoras.map((u) => ({
      action: u.id,
      label: `${u.active ? "● " : "○ "}${u.name}`,
      callback: async () => {
        const ownership = { default: CONST.DOCUMENT_OWNERSHIP_LEVELS.OBSERVER, [u.id]: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER };
        await hermana.update({ ownership });
        await this.actor.update({ [`ownership.${u.id}`]: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER });
        ui.notifications?.info(
          game.i18n.format("BARBAZUL.Notif.JugadoraAsignada", { jugadora: u.name, hermana: hermana.name })
        );
        this.render();
      },
    }));

    buttons.push({
      action: "none",
      label: game.i18n.localize("BARBAZUL.Novia.SinAsignar"),
      callback: async () => {
        await hermana.update({ ownership: { default: CONST.DOCUMENT_OWNERSHIP_LEVELS.OBSERVER } });
        this.render();
      },
    });

    await foundry.applications.api.DialogV2.wait({
      window: { title: `${hermana.name} — ${game.i18n.localize("BARBAZUL.Novia.CtxAsignarJugadora")}`, icon: "fas fa-user-tag" },
      content: `<p class="bb-dialog-hint">${game.i18n.localize("BARBAZUL.Novia.AsignarJugadoraHint")}</p>`,
      buttons,
      rejectClose: false,
    });
  }

  /** @override */
  async _onDropActor(event, actorOrData) {
    if (!this.isEditable) return false;
    const actor =
      actorOrData instanceof Actor
        ? actorOrData
        : await Actor.implementation.fromDropData(actorOrData);
    if (actor?.type === "hermana") {
      await this.actor.vincularHermana(actor);
      ui.notifications?.info(
        game.i18n.format("BARBAZUL.Notif.HermanaVinculada", { hermana: actor.name, novia: this.actor.name })
      );
      return true;
    }
    return super._onDropActor(event, actorOrData);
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
      const nueva = await this.actor.crearYVincularDesdeLibreto(item);
      if (nueva) {
        ui.notifications?.info(
          game.i18n.format("BARBAZUL.Notif.HermanaCreadaDesdeLibreto", { hermana: nueva.name })
        );
      }
      return true;
    }
    if (item.type === "prenda" || item.type === "llave") {
      return super._onDropItem(event, itemOrData);
    }
    ui.notifications?.warn(game.i18n.localize("BARBAZUL.Notif.DropNoAdmitidoNovia"));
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

  static async _onSetFidelidad(_event, target) {
    if (!this.isEditable) return;
    const idx = Number(target.dataset.index);
    const actual = this.actor.system.fidelidad;
    const nuevo = idx === actual ? idx - 1 : idx;
    await this.actor.update({ "system.fidelidad": Math.clamp(nuevo, 0, 3) });
  }

  static async _onSetDeslealtad(_event, target) {
    if (!this.isEditable) return;
    const idx = Number(target.dataset.index);
    const actual = this.actor.system.deslealtad;
    const nuevo = idx === actual ? idx - 1 : idx;
    await this.actor.update({ "system.deslealtad": Math.clamp(nuevo, 0, 3) });
  }

  static async _onEntregarAnillo(_event, target) {
    if (!this.isEditable) return;
    const hermanaId = target.dataset.hermanaId;
    if (!hermanaId || !this.actor.esHermanaActiva(hermanaId)) return;
    await this.actor.pasarAnillo(hermanaId, { renuncia: false });
  }

  static async _onPasarAnilloDialog() {
    if (!this.isEditable) return;
    await BarbazulChat.abrirSelectorAnillo(this.actor, { renuncia: false });
  }

  static _onAbrirHermana(_event, target) {
    const hermana = game.actors.get(target.dataset.hermanaId);
    hermana?.sheet?.render(true);
  }

  static async _onToggleHermanaActiva(_event, target) {
    if (!this.isEditable) return;
    const hermanaId = target.dataset.hermanaId;
    if (!hermanaId) return;
    const activa = this.actor.esHermanaActiva(hermanaId);
    await this.actor.establecerHermanaActiva(hermanaId, !activa);
  }

  static async _onDesvincularHermana(_event, target) {
    if (!this.isEditable) return;
    const hermanaId = target.dataset.hermanaId;
    if (hermanaId) await this.actor.desvincularHermana(hermanaId);
  }

  static async _onCargarTodasHermanas() {
    if (!game.user.isGM) return;
    const n = await this.actor.cargarTodosLosLibretos();
    ui.notifications?.info(
      n > 0
        ? game.i18n.format("BARBAZUL.Notif.LibretosCargados", { cantidad: n })
        : game.i18n.localize("BARBAZUL.Notif.TodosLibretosPresentes")
    );
  }

  static async _onSincronizarConectadas() {
    if (!game.user.isGM) return;
    await this.actor.sincronizarActivasPorConexion();
    ui.notifications?.info(game.i18n.localize("BARBAZUL.Notif.ActivasSincronizadas"));
  }

  static async _onReiniciarPartida() {
    if (!game.user.isGM) return;
    const result = await foundry.applications.api.DialogV2.wait({
      window: { title: game.i18n.localize("BARBAZUL.Novia.ResetTitulo"), icon: "fas fa-rotate-left" },
      content: `
        <form class="bb-dialog-form">
          <p>${game.i18n.localize("BARBAZUL.Novia.ResetConfirm")}</p>
          <div class="bb-reset-options">
            <label class="bb-reset-opt">
              <input type="checkbox" name="vaciarPreparadas" />
              <span>${game.i18n.localize("BARBAZUL.Novia.ResetVaciarPreparadas")}</span>
            </label>
            <label class="bb-reset-opt">
              <input type="checkbox" name="borrarEscenasAuto" />
              <span>${game.i18n.localize("BARBAZUL.Novia.ResetBorrarEscenasAuto")}</span>
            </label>
          </div>
        </form>
      `,
      buttons: [
        {
          action: "confirm",
          label: game.i18n.localize("BARBAZUL.Novia.ResetBoton"),
          icon: "fas fa-rotate-left",
          default: true,
          callback: (_event, button) => {
            const form = button.form;
            return {
              confirmed: true,
              vaciarPreparadas: Boolean(form?.elements?.vaciarPreparadas?.checked),
              borrarEscenasAuto: Boolean(form?.elements?.borrarEscenasAuto?.checked),
            };
          },
        },
        {
          action: "cancel",
          label: game.i18n.localize("Cancel"),
          icon: "fas fa-times",
          callback: () => null,
        },
      ],
      rejectClose: false,
    });
    if (!result?.confirmed) return;
    await this.actor.reiniciarParaNuevaPartida({
      vaciarPreparadas: result.vaciarPreparadas,
      borrarEscenasAuto: result.borrarEscenasAuto,
    });
    ui.notifications?.info(game.i18n.localize("BARBAZUL.Notif.PartidaReiniciada"));
  }

  static async _onCrearPrenda(_event, target) {
    if (!this.isEditable) return;
    const tipo = target.dataset.tipo || "objeto";
    const [created] = await this.actor.createEmbeddedDocuments("Item", [
      {
        name: game.i18n.localize("BARBAZUL.Prenda.Nueva"),
        type: "prenda",
        system: { tipo },
      },
    ]);
    created?.sheet?.render(true);
  }

  static _onAbrirItem(_event, target) {
    const item = this.actor.items.get(target.dataset.itemId);
    item?.sheet?.render(true);
  }

  static async _onUsarItem(_event, target) {
    const item = this.actor.items.get(target.dataset.itemId);
    await item?.usar({ actor: this.actor });
  }

  static async _onBorrarItem(_event, target) {
    if (!this.isEditable) return;
    const itemId = target.dataset.itemId;
    if (itemId) await this.actor.deleteEmbeddedDocuments("Item", [itemId]);
  }

  static async _onDefinirNoviaActiva() {
    if (!game.user.isGM) return;
    await game.settings.set(BARBAZUL.SYSTEM_ID, "noviaActivaId", this.actor.id);
    ui.notifications?.info(game.i18n.format("BARBAZUL.Notif.NoviaActiva", { nombre: this.actor.name }));
    this.render();
  }
}
