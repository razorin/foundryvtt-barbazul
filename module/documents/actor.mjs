import { BARBAZUL } from "../config.mjs";
import { BarbazulRooms } from "../helpers/room-scene.mjs";

const DEFAULT_IMGS = {
  novia: "systems/barbazul/assets/art/portada-novia.webp",
  hermana: "systems/barbazul/assets/art/hermanas-velo.webp",
  habitante: "systems/barbazul/assets/art/servidumbre.webp",
};

export class BarbazulActor extends Actor {
  /** @override */
  async _preCreate(data, options, user) {
    await super._preCreate(data, options, user);

    const updates = {};
    if (!data.img || data.img === "icons/svg/mystery-man.svg") {
      updates.img = DEFAULT_IMGS[this.type] ?? "systems/barbazul/assets/icons/keyhole.svg";
    }

    if (this.type === "novia") {
      // La Novia es compartida: otorgamos propiedad por defecto a los jugadores para colaborar libremente
      updates["ownership.default"] = CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER;
      updates["prototypeToken.actorLink"] = true;
    } else if (this.type === "hermana") {
      updates["prototypeToken.actorLink"] = true;
    }

    if (!foundry.utils.isEmpty(updates)) {
      this.updateSource(updates);
    }
  }

  /** @override */
  async _onCreate(data, options, userId) {
    await super._onCreate(data, options, userId);
    if (game.user.id !== userId) return;

    // Al crear una Hermana vacía, poblamos automáticamente los 10 Movimientos básicos
    if (this.type === "hermana" && !options.barbazulSkipBasicMoves) {
      const hasBasics = this.items.some((i) =>
        i.type === "movimiento" && ["doncella", "anillo", "salida"].includes(i.system.categoria)
      );
      if (!hasBasics) {
        const docs = BARBAZUL.MOVIMIENTOS_BASICOS.map((m, idx) => ({
          ...foundry.utils.deepClone(m),
          sort: (idx + 1) * 10000,
        }));
        await this.createEmbeddedDocuments("Item", docs);
      }
    }
  }

  /**
   * Devuelve el Actor de La Novia activo en el mundo.
   */
  static getNoviaActiva() {
    if (!game.actors) return null;
    const configuredId = game.settings?.get?.(BARBAZUL.SYSTEM_ID, "noviaActivaId");
    if (configuredId) {
      const found = game.actors.get(configuredId);
      if (found?.type === "novia") return found;
    }
    return game.actors.find((a) => a.type === "novia") ?? null;
  }

  /**
   * Devuelve la lista de Actores Hermana vinculados a esta Novia.
   */
  get hermanasVinculadas() {
    if (this.type !== "novia") return [];
    const ids = this.system.hermanas ?? [];
    return ids.map((id) => game.actors.get(id)).filter((a) => a?.type === "hermana");
  }

  /**
   * Devuelve únicamente las Hermanas activas en la partida actual.
   */
  get hermanasActivas() {
    if (this.type !== "novia") return [];
    const inactivas = new Set(this.system.inactivas ?? []);
    return this.hermanasVinculadas.filter((h) => !inactivas.has(h.id));
  }

  /**
   * Indica si una Hermana concreta está activa en esta Novia.
   */
  esHermanaActiva(hermanaId) {
    if (this.type !== "novia") return true;
    return !(this.system.inactivas ?? []).includes(hermanaId);
  }

  /**
   * Indica si esta Hermana lleva actualmente el Anillo de Bodas.
   */
  get tieneAnillo() {
    if (this.type !== "hermana") return false;
    const novia = BarbazulActor.getNoviaActiva();
    return novia?.system?.anillo?.portadoraId === this.id;
  }

  /**
   * Indica si esta Hermana es inmune al trauma por haber renunciado al anillo.
   */
  get esInmuneTrauma() {
    if (this.type !== "hermana") return false;
    const novia = BarbazulActor.getNoviaActiva();
    return (novia?.system?.anillo?.inmunesIds ?? []).includes(this.id);
  }

  /**
   * Devuelve el Item de Libreto embebido en esta Hermana (si existe).
   */
  get libretoActivo() {
    if (this.type !== "hermana") return null;
    return this.items.find((i) => i.type === "libreto") ?? null;
  }

  /**
   * Aplica un Item `libreto` a una Hermana:
   * - Sustituye el libreto embebido anterior
   * - Configura atributos base (+1 fijo, 0 y -1 en los otros dos), Preparativos, Lazos y Trauma máximo
   * - Crea las 3 Caras (sendas) del libreto como Items `movimiento` de categoría `cara`
   */
  async aplicarLibreto(libretoItem) {
    if (this.type !== "hermana" || !libretoItem || libretoItem.type !== "libreto") return;

    const sys = libretoItem.system;
    const fijo = sys.atributoFijo || "sangre";
    const otros = ["carne", "entereza", "sangre"].filter((k) => k !== fijo);
    const atributos = {
      [fijo]: 1,
      [otros[0]]: 0,
      [otros[1]]: -1,
    };

    // Eliminar libreto anterior y sus Caras asociadas
    const toDelete = this.items
      .filter((i) => i.type === "libreto" || (i.type === "movimiento" && i.system.categoria === "cara"))
      .map((i) => i.id);
    if (toDelete.length) {
      await this.deleteEmbeddedDocuments("Item", toDelete);
    }

    // Incrustar copia del libreto
    const libretoData = libretoItem.toObject();
    delete libretoData._id;

    // Generar las Caras del libreto como movimientos de categoría `cara`
    const carasDocs = (sys.caras ?? []).map((cara, idx) => ({
      name: cara.nombre,
      type: "movimiento",
      img: "systems/barbazul/assets/icons/cara.svg",
      sort: (idx + 1) * 10000,
      system: {
        categoria: "cara",
        libretoOrigen: sys.clave || libretoItem.name.toLowerCase(),
        tirada: "ninguna",
        activador: cara.activador || "",
        descripcion: cara.descripcion || "",
        opciones: Array.isArray(cara.opciones) ? [...cara.opciones] : [],
        acciones: {
          pasarAnillo: false,
          marcarTrauma: Boolean(cara.marcarTrauma),
          curarTrauma: Boolean(cara.curarTrauma),
          proponerVerdad: false,
          renunciarAnillo: false,
        },
        secreto: true,
      },
    }));

    await this.createEmbeddedDocuments("Item", [libretoData, ...carasDocs]);

    const updates = {
      "system.libretoClave": sys.clave || libretoItem.name.toLowerCase(),
      "system.arquetipoNombre": libretoItem.name,
      "system.cita": sys.cita || "",
      "system.atributoFijo": fijo,
      "system.aspectoClave": sys.aspectoClave || "cabello",
      "system.atributos": atributos,
      "system.trauma.max": sys.traumaMax || 5,
      "system.preparativos.preguntaFisica1": sys.preguntaFisica1 || "",
      "system.preparativos.preguntaFisica2": sys.preguntaFisica2 || "",
      "system.lazos.intro": sys.lazoIntro || "",
      "system.lazos.lazo1Antes": sys.lazo1Antes || "…",
      "system.lazos.lazo1Despues": sys.lazo1Despues || "",
      "system.lazos.lazo2Antes": sys.lazo2Antes || "…",
      "system.lazos.lazo2Despues": sys.lazo2Despues || "",
      "system.caraElegidaId": "",
      "system.caraRevelada": false,
    };

    if (
      libretoItem.img &&
      !libretoItem.img.endsWith("libreto.svg") &&
      (this.img === DEFAULT_IMGS.hermana || this.img === "icons/svg/mystery-man.svg" || this.img.includes("/portraits/"))
    ) {
      updates.img = libretoItem.img;
    }

    await this.update(updates);
    ui.notifications?.info(game.i18n.format("BARBAZUL.Notif.LibretoAplicado", { libreto: libretoItem.name, actor: this.name }));
  }

  /**
   * Ajusta el Trauma de una Hermana y gestiona el Desgarro al alcanzar el máximo.
   */
  async ajustarTrauma(delta) {
    if (this.type !== "hermana") return;
    const prev = this.system.trauma.value;
    const max = this.system.trauma.max;
    const next = Math.clamp(prev + delta, 0, max);
    const recienDesgarrada = prev < max && next >= max;

    await this.update({
      "system.trauma.value": next,
      "system.desgarrada": next >= max ? true : this.system.desgarrada,
    });

    if (recienDesgarrada) {
      await this.anunciarDesgarro();
    }
  }

  /**
   * Establece directamente el valor de Trauma (p. ej. al pulsar un corazón).
   */
  async establecerTrauma(valor) {
    if (this.type !== "hermana") return;
    const prev = this.system.trauma.value;
    const max = this.system.trauma.max;
    const next = Math.clamp(valor, 0, max);
    const recienDesgarrada = prev < max && next >= max;

    await this.update({
      "system.trauma.value": next,
      "system.desgarrada": next >= max,
    });

    if (recienDesgarrada) {
      await this.anunciarDesgarro();
    }
  }

  /**
   * Publica la tarjeta dramática de Desgarro con el pasaje ritual del reverso del libreto.
   */
  async anunciarDesgarro() {
    const content = await foundry.applications.handlebars.renderTemplate(
      "systems/barbazul/templates/chat/desgarro-card.hbs",
      {
        actor: this,
        pasaje: BARBAZUL.PASAJE_DESGARRO,
        pautas: BARBAZUL.PAUTAS_DESGARRO,
      }
    );

    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: this }),
      content,
    });
  }

  /**
   * Revela la Cara secreta de esta Hermana en el chat.
   */
  async revelarCara() {
    if (this.type !== "hermana") return;
    const cara = this.items.get(this.system.caraElegidaId);
    if (!cara) {
      ui.notifications?.warn(game.i18n.localize("BARBAZUL.Notif.SinCaraElegida"));
      return;
    }

    await this.update({ "system.caraRevelada": true });
    await cara.update({ "system.secreto": false });

    const content = await foundry.applications.handlebars.renderTemplate(
      "systems/barbazul/templates/chat/cara-revelada-card.hbs",
      {
        actor: this,
        cara,
      }
    );

    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: this }),
      content,
    });
  }

  /**
   * Vincula un Actor Hermana existente a La Novia y sincroniza permisos.
   */
  async vincularHermana(hermanaActor) {
    if (this.type !== "novia" || !hermanaActor || hermanaActor.type !== "hermana") return;
    const actuales = new Set(this.system.hermanas ?? []);
    actuales.add(hermanaActor.id);

    const updates = {
      "system.hermanas": Array.from(actuales),
    };

    // Si nadie tiene el anillo aún, se lo entregamos a la primera Hermana
    if (!this.system.anillo.portadoraId) {
      updates["system.anillo.portadoraId"] = hermanaActor.id;
    }

    // Sincronizar aspecto físico de la Hermana si tiene respuesta
    const clave = hermanaActor.system.aspectoClave;
    const resp = hermanaActor.system.preparativos?.respuestaFisica1;
    if (clave && clave !== "otro" && resp && !this.system.aspecto?.[clave]) {
      updates[`system.aspecto.${clave}`] = resp;
    }

    // Garantizar permisos de Propietario a los propietarios de la Hermana en La Novia
    if (game.user.isGM) {
      for (const [userId, level] of Object.entries(hermanaActor.ownership ?? {})) {
        if (userId !== "default" && level >= CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER) {
          updates[`ownership.${userId}`] = CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER;
        }
      }
    }

    await this.update(updates);
  }

  /**
   * Desvincula una Hermana de La Novia.
   */
  async desvincularHermana(hermanaId) {
    if (this.type !== "novia") return;
    const restantes = (this.system.hermanas ?? []).filter((id) => id !== hermanaId);
    const inactivas = (this.system.inactivas ?? []).filter((id) => id !== hermanaId);
    const updates = {
      "system.hermanas": restantes,
      "system.inactivas": inactivas,
    };
    if (this.system.anillo.portadoraId === hermanaId) {
      const siguienteActiva = restantes.find((id) => !inactivas.includes(id)) ?? "";
      updates["system.anillo.portadoraId"] = siguienteActiva;
    }
    updates["system.anillo.inmunesIds"] = (this.system.anillo.inmunesIds ?? []).filter((id) => id !== hermanaId);
    await this.update(updates);
  }

  /**
   * Activa o desactiva una Hermana en esta partida sin desvincularla.
   * Si se desactiva la portadora actual del anillo, el anillo pasa a la primera Hermana activa disponible.
   */
  async establecerHermanaActiva(hermanaId, activa) {
    if (this.type !== "novia") return;
    const set = new Set(this.system.inactivas ?? []);
    if (activa) set.delete(hermanaId);
    else set.add(hermanaId);

    const updates = { "system.inactivas": Array.from(set) };

    if (!activa && this.system.anillo.portadoraId === hermanaId) {
      const siguiente = this.hermanasVinculadas.find(
        (h) => h.id !== hermanaId && !set.has(h.id) && !h.system.estaDesgarrada
      );
      updates["system.anillo.portadoraId"] = siguiente?.id ?? "";
    } else if (activa && !this.system.anillo.portadoraId) {
      updates["system.anillo.portadoraId"] = hermanaId;
    }

    await this.update(updates);
  }

  /**
   * Sincroniza qué Hermanas están activas según si tienen al menos una jugadora propietaria conectada.
   */
  async sincronizarActivasPorConexion() {
    if (this.type !== "novia") return;
    const inactivas = [];
    for (const h of this.hermanasVinculadas) {
      const tieneJugadoraConectada = game.users.some(
        (u) => !u.isGM && u.active && h.testUserPermission(u, CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER)
      );
      if (!tieneJugadoraConectada) inactivas.push(h.id);
    }

    const updates = { "system.inactivas": inactivas };
    if (inactivas.includes(this.system.anillo.portadoraId) || !this.system.anillo.portadoraId) {
      const siguiente = this.hermanasVinculadas.find(
        (h) => !inactivas.includes(h.id) && !h.system.estaDesgarrada
      );
      updates["system.anillo.portadoraId"] = siguiente?.id ?? "";
    }
    await this.update(updates);
  }

  /**
   * Carga y vincula en 1 clic los 5 Libretos oficiales desde el compendio (evitando duplicados).
   */
  async cargarTodosLosLibretos() {
    if (this.type !== "novia") return 0;
    const pack = game.packs.get("barbazul.libretos");
    if (!pack) return 0;
    const docs = await pack.getDocuments();
    let creadas = 0;

    for (const libreto of docs) {
      const yaVinculada = this.hermanasVinculadas.find(
        (h) => h.system.libretoClave && h.system.libretoClave === libreto.system.clave
      );
      if (yaVinculada) continue;

      // Si ya existe en el mundo una Hermana con ese libreto, la vinculamos en lugar de duplicarla
      const existenteMundo = game.actors.find(
        (a) => a.type === "hermana" && a.system.libretoClave === libreto.system.clave
      );
      if (existenteMundo) {
        await this.vincularHermana(existenteMundo);
        creadas++;
      } else {
        const nueva = await this.crearYVincularDesdeLibreto(libreto);
        if (nueva) creadas++;
      }
    }
    return creadas;
  }

  /**
   * Reinicia una Hermana para una nueva partida conservando su Libreto, Caras y Movimientos.
   */
  async reiniciarParaNuevaPartida(options = {}) {
    if (this.type === "hermana") {
      const fijo = this.system.atributoFijo || "sangre";
      const otros = ["carne", "entereza", "sangre"].filter((k) => k !== fijo);
      const atributos = { [fijo]: 1, [otros[0]]: 0, [otros[1]]: -1 };

      // Volver a marcar como secretas todas sus Caras
      const caraUpdates = this.items
        .filter((i) => i.type === "movimiento" && i.system.categoria === "cara")
        .map((i) => ({ _id: i.id, "system.secreto": true }));
      if (caraUpdates.length) {
        await this.updateEmbeddedDocuments("Item", caraUpdates);
      }

      await this.update({
        "system.atributos": atributos,
        "system.trauma.value": 0,
        "system.desgarrada": false,
        "system.caraElegidaId": "",
        "system.caraRevelada": false,
        "system.preparativos.respuestaFisica1": "",
        "system.preparativos.respuestaFisica2": "",
        "system.preparativos.renuncia": "",
        "system.preparativos.gestoAmoroso": "",
        "system.preparativos.regaloBoda": "",
        "system.preparativos.confianzaSospecha": "",
        "system.lazos.lazo1Hermana": "",
        "system.lazos.lazo1Nota": "",
        "system.lazos.lazo2Hermana": "",
        "system.lazos.lazo2Nota": "",
        "system.notas": "",
      });
      return;
    }

    if (this.type === "novia") {
      // Reiniciar todas las Hermanas vinculadas
      for (const h of this.hermanasVinculadas) {
        await h.reiniciarParaNuevaPartida();
      }

      // Eliminar prendas y llaves recogidas en la partida anterior
      const itemIds = this.items
        .filter((i) => i.type === "prenda" || i.type === "llave")
        .map((i) => i.id);
      if (itemIds.length) {
        await this.deleteEmbeddedDocuments("Item", itemIds);
      }

      const primeraActiva = this.hermanasActivas[0]?.id ?? "";
      await this.update({
        "system.fidelidad": 0,
        "system.deslealtad": 0,
        "system.anillo.portadoraId": primeraActiva,
        "system.anillo.inmunesIds": [],
        "system.aspecto": { cabello: "", boca: "", manos: "", cuerpo: "", ojos: "" },
        "system.finalElegido": "",
        "system.epilogoNotas": "",
        "system.notas": "",
      });

      // Limpiar también el estado de habitaciones y la Pantalla de la Guardesa
      if (game.barbazul?.guardesaScreen) {
        await game.barbazul.guardesaScreen.resetSessionState?.(options);
      } else {
        await BarbazulRooms.resetWorldState(options);
      }
    }
  }

  /**
   * Crea una nueva Hermana a partir de un Item Libreto arrastrado sobre La Novia y la vincula.
   */
  async crearYVincularDesdeLibreto(libretoItem) {
    if (this.type !== "novia" || !libretoItem || libretoItem.type !== "libreto") return null;

    const existing = this.hermanasVinculadas.find(
      (h) => h.system.libretoClave && h.system.libretoClave === libretoItem.system.clave
    );
    if (existing) {
      ui.notifications?.warn(
        game.i18n.format("BARBAZUL.Notif.HermanaDuplicada", { nombre: libretoItem.name })
      );
      return existing;
    }

    const nueva = await Actor.create({
      name: libretoItem.name,
      type: "hermana",
      img: libretoItem.img || DEFAULT_IMGS.hermana,
      ownership: { default: CONST.DOCUMENT_OWNERSHIP_LEVELS.OBSERVER },
    });

    if (nueva) {
      await nueva.aplicarLibreto(libretoItem);
      await this.vincularHermana(nueva);
    }
    return nueva;
  }

  /**
   * Pasa el Anillo de Bodas a otra Hermana.
   * Si `renuncia` es true, la portadora anterior queda inmune al trauma hasta el siguiente relevo.
   */
  async pasarAnillo(nuevaPortadoraId, { renuncia = false } = {}) {
    if (this.type !== "novia") return;
    const anteriorId = this.system.anillo.portadoraId;
    const anterior = anteriorId ? game.actors.get(anteriorId) : null;
    const nueva = nuevaPortadoraId ? game.actors.get(nuevaPortadoraId) : null;

    const inmunes = renuncia && anteriorId ? [anteriorId] : [];

    await this.update({
      "system.anillo.portadoraId": nuevaPortadoraId || "",
      "system.anillo.inmunesIds": inmunes,
    });

    if (nueva) {
      const content = await foundry.applications.handlebars.renderTemplate(
        "systems/barbazul/templates/chat/anillo-card.hbs",
        {
          anterior,
          nueva,
          renuncia,
        }
      );

      await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: nueva }),
        content,
      });
    }
  }

  /**
   * Suma o ajusta una Prenda en el marcador de Fidelidad o Deslealtad (0..3).
   */
  async registrarPrendaEnMarcador(tipo, { nombre = "", habitacion = "", verdad = "", hermana = null } = {}) {
    if (this.type !== "novia") return;
    if (tipo !== "fidelidad" && tipo !== "deslealtad") return;

    const actual = this.system[tipo] ?? 0;
    const nuevo = Math.clamp(actual + 1, 0, 3);
    await this.update({ [`system.${tipo}`]: nuevo });

    if (nombre) {
      await this.createEmbeddedDocuments("Item", [
        {
          name: nombre,
          type: "prenda",
          img:
            tipo === "fidelidad"
              ? "systems/barbazul/assets/medallions/fidelidad.webp"
              : "systems/barbazul/assets/medallions/deslealtad.webp",
          system: {
            tipo,
            habitacion,
            verdad,
          },
        },
      ]);
    }

    // Según "Proponer una Verdad": Fidelidad cura 1 trauma; Deslealtad marca 1 trauma
    if (hermana?.type === "hermana") {
      await hermana.ajustarTrauma(tipo === "fidelidad" ? -1 : 1);
    }
  }
}
