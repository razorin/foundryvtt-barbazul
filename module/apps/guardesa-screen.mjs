import { BARBAZUL } from "../config.mjs";
import { BarbazulActor } from "../documents/actor.mjs";

const { api } = foundry.applications;

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

/**
 * Pantalla de la Guardesa (solo DJ):
 * Referencia instantánea e improvisación en mesa sin formularios ni burocracia.
 *  - Pestaña 1 (Amenazas): 4 Amenazas, 5 Aspectos, 10 Movimientos de Habitación marcables + chispa de improvisación en 1 clic.
 *  - Pestaña 2 (Guardesa): Objetivos, Principios y 12 Movimientos de la Guardesa.
 *  - Pestaña 3 (La Novia): Regalos, Aspecto, Temores y Lazos leídos en vivo de las Hermanas + Habitación Prohibida.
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

  static DEFAULT_OPTIONS = {
    id: "barbazul-guardesa-screen",
    classes: ["barbazul", "sheet", "guardesa-screen"],
    position: {
      width: 720,
      height: 740,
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

  /**
   * Limpia los movimientos usados y chispas al reiniciar una partida.
   */
  resetSessionState() {
    for (const set of Object.values(this._usadosPorAmenaza)) set.clear();
    this._chispa = null;
    this._finalSeleccionado = "";
    if (this.rendered) this.render();
  }

  /**
   * Si la escena activa recuerda una Amenaza elegida previamente, la sincronizamos silenciosamente.
   */
  syncWithActiveScene() {
    const saved = canvas?.scene?.flags?.barbazul?.amenaza;
    if (saved && BARBAZUL.AMENAZAS_HABITACION[saved]) {
      this._amenazaActiva = saved;
    }
  }

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const amenazaKey = this._amenazaActiva;
    const amenazaCfg = BARBAZUL.AMENAZAS_HABITACION[amenazaKey] ?? BARBAZUL.AMENAZAS_HABITACION.cuerpo;
    const usados = this._usadosPorAmenaza[amenazaKey] ?? new Set();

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

    return {
      ...context,
      sceneName: canvas?.scene?.name ?? "",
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

  static async _onElegirAmenaza(_event, target) {
    const key = target.dataset.amenaza;
    if (!BARBAZUL.AMENAZAS_HABITACION[key]) return;
    this._amenazaActiva = key;
    // Recuerda la amenaza en la escena actual silenciosamente si hay escena activa
    if (game.user.isGM && canvas?.scene) {
      await canvas.scene.setFlag(BARBAZUL.SYSTEM_ID, "amenaza", key);
    }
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
    await ChatMessage.create({
      content: `
        <div class="bb-chat-card bb-chat-entrada">
          <header class="bb-chat-header">
            <img class="bb-chat-medallion" src="systems/barbazul/assets/icons/keyhole.svg" alt="" />
            <div class="bb-chat-titles">
              <span class="bb-chat-cat">${game.i18n.localize("BARBAZUL.Habitacion.NuevaPuerta")}</span>
              <h3>${foundry.utils.escapeHTML(canvas?.scene?.name || "La Casa de Barbazul")}</h3>
            </div>
          </header>
          <blockquote class="bb-chat-quote">«La habitación os llama. Entráis y la puerta se cierra a vuestra espalda».</blockquote>
        </div>
      `,
    });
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
