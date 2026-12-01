import { formatSignedMod } from "../dice/roller.mjs";

/**
 * Construye una lista de pips (1..max) marcando cuáles están llenos.
 */
export function buildPips(value, max) {
  const safeMax = Math.max(0, Number(max) || 0);
  const safeVal = Math.clamp(Number(value) || 0, 0, safeMax);
  const out = [];
  for (let i = 1; i <= safeMax; i++) {
    out.push({
      index: i,
      filled: i <= safeVal,
    });
  }
  return out;
}

export function registerHandlebarsHelpers() {
  Handlebars.registerHelper("bbSigned", (val) => formatSignedMod(val));
  Handlebars.registerHelper("bbEq", (a, b) => a === b);
  Handlebars.registerHelper("bbNeq", (a, b) => a !== b);
  Handlebars.registerHelper("bbOr", (a, b) => Boolean(a || b));
  Handlebars.registerHelper("bbAnd", (a, b) => Boolean(a && b));
  Handlebars.registerHelper("bbIncludes", (arr, val) => Array.isArray(arr) && arr.includes(val));
  Handlebars.registerHelper("bbAdd", (a, b) => (Number(a) || 0) + (Number(b) || 0));
  Handlebars.registerHelper("bbPrendaLabel", (tipo) => {
    const map = {
      fidelidad: "BARBAZUL.Prenda.Fidelidad",
      deslealtad: "BARBAZUL.Prenda.Deslealtad",
      objeto: "BARBAZUL.Prenda.Objeto",
    };
    return game.i18n.localize(map[tipo] ?? "BARBAZUL.Prenda.Objeto");
  });
}
