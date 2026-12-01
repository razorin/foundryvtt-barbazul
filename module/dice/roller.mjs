import { BARBAZUL } from "../config.mjs";

/**
 * Clasifica el resultado de una tirada PbtA 2d6+Atributo.
 * @param {number} total
 * @returns {"exito"|"parcial"|"fallo"}
 */
export function classifyPbtAResult(total) {
  if (total >= 10) return "exito";
  if (total >= 7) return "parcial";
  return "fallo";
}

/**
 * Formatea un modificador numérico con signo explícito (+1, 0, −1).
 * @param {number} value
 * @returns {string}
 */
export function formatSignedMod(value) {
  const n = Number(value) || 0;
  if (n > 0) return `+${n}`;
  if (n < 0) return `−${Math.abs(n)}`;
  return "0";
}

export class BarbazulRoller {
  /**
   * Ejecuta una tirada rápida de 2d6 + Atributo desde la ficha de Hermana.
   */
  static async tirarAtributo(actor, atributoKey, { bonus = 0 } = {}) {
    if (!actor || !BARBAZUL.ATRIBUTOS[atributoKey]) return null;

    const baseMod = Number(actor.system?.atributos?.[atributoKey] ?? 0);
    const totalMod = baseMod + Number(bonus || 0);
    const formula = totalMod === 0 ? "2d6" : `2d6 + ${totalMod}`;

    const roll = new Roll(formula);
    await roll.evaluate();

    const tier = classifyPbtAResult(roll.total);
    const diceResults = roll.dice[0]?.results?.map((r) => r.result) ?? [];

    const content = await foundry.applications.handlebars.renderTemplate(
      "systems/barbazul/templates/chat/movimiento-card.hbs",
      {
        actor,
        titulo: game.i18n.localize(BARBAZUL.ATRIBUTOS[atributoKey].label),
        categoriaLabel: game.i18n.localize("BARBAZUL.Chat.TiradaAtributo"),
        medallion: "systems/barbazul/assets/medallions/anillo.webp",
        activador: game.i18n.localize(BARBAZUL.ATRIBUTOS[atributoKey].desc),
        tieneTirada: true,
        atributoLabel: game.i18n.localize(BARBAZUL.ATRIBUTOS[atributoKey].label),
        modText: formatSignedMod(totalMod),
        diceResults,
        total: roll.total,
        tier,
        tierLabel: game.i18n.localize(`BARBAZUL.Resultado.${tier}`),
        resultado10: `<p>${game.i18n.localize("BARBAZUL.Resultado.exitoDesc")}</p>`,
        resultado79: `<p>${game.i18n.localize("BARBAZUL.Resultado.parcialDesc")}</p>`,
        resultado6: `<p>${game.i18n.localize("BARBAZUL.Resultado.falloDesc")}</p>`,
        acciones: { pasarAnillo: false, marcarTrauma: false, curarTrauma: false, proponerVerdad: false, renunciarAnillo: false },
      }
    );

    return ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      rolls: [roll],
      content,
    });
  }

  /**
   * Ejecuta un Item `movimiento`: tira 2d6+Atributo si corresponde o muestra su tarjeta narrativa.
   */
  static async ejecutarMovimiento(item, { actor = null, bonus = 0 } = {}) {
    const owner = actor ?? item.actor ?? null;
    const sys = item.system;
    const catCfg = BARBAZUL.CATEGORIAS_MOVIMIENTO[sys.categoria] ?? BARBAZUL.CATEGORIAS_MOVIMIENTO.doncella;

    let roll = null;
    let diceResults = [];
    let total = null;
    let tier = null;
    let atributoLabel = "";
    let modText = "";

    if (sys.tirada && sys.tirada !== "ninguna") {
      const attrVal = Number(owner?.system?.atributos?.[sys.tirada] ?? 0);
      const totalMod = attrVal + Number(sys.modificadorExtra || 0) + Number(bonus || 0);
      const formula = totalMod === 0 ? "2d6" : `2d6 + ${totalMod}`;

      roll = new Roll(formula);
      await roll.evaluate();
      diceResults = roll.dice[0]?.results?.map((r) => r.result) ?? [];
      total = roll.total;
      tier = classifyPbtAResult(roll.total);
      atributoLabel = game.i18n.localize(BARBAZUL.ATRIBUTOS[sys.tirada]?.label ?? sys.tirada);
      modText = formatSignedMod(totalMod);
    }

    const content = await foundry.applications.handlebars.renderTemplate(
      "systems/barbazul/templates/chat/movimiento-card.hbs",
      {
        actor: owner,
        item,
        titulo: item.name,
        categoria: sys.categoria,
        categoriaLabel: game.i18n.localize(catCfg.label),
        medallion: item.img || catCfg.medallion,
        activador: sys.activador,
        descripcion: sys.descripcion,
        opciones: (sys.opciones ?? []).filter((o) => o && o.trim().length > 0),
        tieneTirada: Boolean(roll),
        atributoLabel,
        modText,
        diceResults,
        total,
        tier,
        tierLabel: tier ? game.i18n.localize(`BARBAZUL.Resultado.${tier}`) : "",
        resultado10: sys.resultado10,
        resultado79: sys.resultado79,
        resultado6: sys.resultado6,
        acciones: sys.acciones ?? {},
      }
    );

    const msgData = {
      speaker: ChatMessage.getSpeaker({ actor: owner }),
      content,
      flags: {
        barbazul: {
          actorId: owner?.id ?? "",
          itemId: item.id,
          categoria: sys.categoria,
        },
      },
    };
    if (roll) msgData.rolls = [roll];

    return ChatMessage.create(msgData);
  }
}
