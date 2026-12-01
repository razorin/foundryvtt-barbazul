import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

// Polyfill Math.clamp (Foundry global) for pure unit testing
if (typeof Math.clamp !== "function") {
  Math.clamp = (n, min, max) => Math.min(Math.max(n, min), max);
}

import { BARBAZUL } from "../module/config.mjs";
import { classifyPbtAResult, formatSignedMod } from "../module/dice/roller.mjs";
import { buildPips } from "../module/helpers/handlebars.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const FOUNDRY_CLASSIC_LEVEL =
  "C:/Program Files/Foundry Virtual Tabletop/resources/app/node_modules/classic-level/index.js";

async function walkFiles(dir, exts) {
  const results = [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await walkFiles(full, exts)));
    } else if (!exts || exts.some((e) => entry.name.endsWith(e))) {
      results.push(full);
    }
  }
  return results;
}

function flattenKeys(obj, prefix = "") {
  const keys = [];
  for (const [k, v] of Object.entries(obj)) {
    const next = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      keys.push(...flattenKeys(v, next));
    } else {
      keys.push(next);
    }
  }
  return keys;
}

describe("La Novia de Barbazul — Manifiesto y estructura", () => {
  it("system.json es válido y apunta a archivos existentes", async () => {
    const manifest = JSON.parse(await fs.readFile(path.join(ROOT, "system.json"), "utf8"));
    assert.equal(manifest.id, "barbazul");
    assert.equal(manifest.compatibility.verified, "14");

    for (const rel of [...manifest.esmodules, ...manifest.styles, ...manifest.languages.map((l) => l.path)]) {
      await assert.doesNotReject(() => fs.access(path.join(ROOT, rel)), `Falta archivo: ${rel}`);
    }
    for (const pack of manifest.packs) {
      await assert.doesNotReject(() => fs.access(path.join(ROOT, pack.path)), `Falta pack compilado: ${pack.path}`);
    }
  });

  it("todas las plantillas registradas en loadTemplates existen y tienen bloques balanceados", async () => {
    const entrySrc = await fs.readFile(path.join(ROOT, "module", "barbazul.mjs"), "utf8");
    const matches = [...entrySrc.matchAll(/"systems\/barbazul\/(templates\/[^"]+\.hbs)"/g)];
    assert.ok(matches.length >= 20, "Debe registrar todas las plantillas Handlebars");

    for (const m of matches) {
      const rel = m[1];
      const full = path.join(ROOT, rel);
      const src = await fs.readFile(full, "utf8");
      const opens = (src.match(/\{\{#(if|each|unless|with)\b/g) || []).length;
      const closes = (src.match(/\{\{\/(if|each|unless|with)\}\}/g) || []).length;
      assert.equal(opens, closes, `Bloques Handlebars desbalanceados en ${rel} (${opens} vs ${closes})`);
    }
  });

  it("todas las rutas systems/barbazul/assets/... referenciadas existen en disco", async () => {
    const files = [
      ...(await walkFiles(path.join(ROOT, "module"), [".mjs"])),
      ...(await walkFiles(path.join(ROOT, "templates"), [".hbs"])),
      ...(await walkFiles(path.join(ROOT, "src", "packs"), [".json"])),
    ];
    const missing = new Set();
    for (const f of files) {
      const txt = await fs.readFile(f, "utf8");
      for (const m of txt.matchAll(/systems\/barbazul\/(assets\/[a-zA-Z0-9_./-]+)/g)) {
        const assetPath = path.join(ROOT, m[1]);
        try {
          await fs.access(assetPath);
        } catch {
          missing.add(`${path.relative(ROOT, f)} -> ${m[1]}`);
        }
      }
    }
    assert.deepEqual([...missing], [], `Faltan assets referenciados: ${[...missing].join(", ")}`);
  });
});

describe("La Novia de Barbazul — Traducciones ES / EN", () => {
  it("es.json y en.json tienen paridad exacta de claves y cubren todas las claves usadas", async () => {
    const es = JSON.parse(await fs.readFile(path.join(ROOT, "lang", "es.json"), "utf8"));
    const en = JSON.parse(await fs.readFile(path.join(ROOT, "lang", "en.json"), "utf8"));
    const esKeys = new Set(flattenKeys(es));
    const enKeys = new Set(flattenKeys(en));

    const onlyEs = [...esKeys].filter((k) => !enKeys.has(k));
    const onlyEn = [...enKeys].filter((k) => !esKeys.has(k));
    assert.deepEqual(onlyEs, [], `Claves solo en ES: ${onlyEs.join(", ")}`);
    assert.deepEqual(onlyEn, [], `Claves solo en EN: ${onlyEn.join(", ")}`);

    const codeFiles = [
      ...(await walkFiles(path.join(ROOT, "module"), [".mjs"])),
      ...(await walkFiles(path.join(ROOT, "templates"), [".hbs"])),
    ];
    const missingKeys = new Set();
    for (const f of codeFiles) {
      const txt = await fs.readFile(f, "utf8");
      for (const m of txt.matchAll(/(?:localize|format)\s*\(\s*["'](BARBAZUL\.[A-Za-z0-9_.]+)["']/g)) {
        if (!esKeys.has(m[1])) missingKeys.add(m[1]);
      }
      for (const m of txt.matchAll(/\{\{localize\s+["'](BARBAZUL\.[A-Za-z0-9_.]+)["']\}\}/g)) {
        if (!esKeys.has(m[1])) missingKeys.add(m[1]);
      }
    }
    assert.deepEqual([...missingKeys], [], `Claves i18n faltantes: ${[...missingKeys].join(", ")}`);
  });
});

describe("La Novia de Barbazul — Mecánicas y Catálogo Canónico", () => {
  it("clasifica correctamente tiradas PbtA 2d6+Atributo (10+, 7–9, 6−)", () => {
    assert.equal(classifyPbtAResult(12), "exito");
    assert.equal(classifyPbtAResult(10), "exito");
    assert.equal(classifyPbtAResult(9), "parcial");
    assert.equal(classifyPbtAResult(7), "parcial");
    assert.equal(classifyPbtAResult(6), "fallo");
    assert.equal(classifyPbtAResult(2), "fallo");
  });

  it("formatea modificadores con signo y genera pips correctamente", () => {
    assert.equal(formatSignedMod(1), "+1");
    assert.equal(formatSignedMod(0), "0");
    assert.equal(formatSignedMod(-1), "−1");

    const pips = buildPips(2, 5);
    assert.equal(pips.length, 5);
    assert.deepEqual(
      pips.map((p) => p.filled),
      [true, true, false, false, false]
    );
  });

  it("catálogo canónico completo: 10 movimientos básicos, 4 Amenazas x 10 movimientos y 6 finales x 5 preguntas", () => {
    assert.equal(BARBAZUL.MOVIMIENTOS_BASICOS.length, 10);
    assert.equal(Object.keys(BARBAZUL.AMENAZAS_HABITACION).length, 4);
    for (const [k, cfg] of Object.entries(BARBAZUL.AMENAZAS_HABITACION)) {
      assert.equal(cfg.aspectos.length, 5, `${k} debe tener 5 aspectos`);
      assert.equal(cfg.movimientos.length, 10, `${k} debe tener 10 movimientos de habitación`);
    }
    assert.equal(Object.keys(BARBAZUL.HABITACION_PROHIBIDA.finales).length, 6);
    for (const [k, cfg] of Object.entries(BARBAZUL.HABITACION_PROHIBIDA.finales)) {
      assert.equal(cfg.preguntas.length, 5, `Final ${k} debe tener 5 preguntas`);
    }
  });
});

describe("La Novia de Barbazul — Validación estricta de TypeDataModels (Foundry v14 real)", () => {
  it("todos los TypeDataModels, movimientos básicos, valores en blanco y compendios superan la validación estricta de Foundry v14", async () => {
    const commonBase = "C:/Program Files/Foundry Virtual Tabletop/resources/app/common";
    globalThis.logger = console;
    const fields = await import(pathToFileURL(`${commonBase}/data/fields.mjs`).href);
    const { default: TypeDataModel } = await import(pathToFileURL(`${commonBase}/abstract/type-data.mjs`).href);
    globalThis.foundry = { data: { fields }, abstract: { TypeDataModel } };

    const models = await import("../module/data/_module.mjs");
    const allModels = {
      novia: models.NoviaData,
      hermana: models.HermanaData,
      habitante: models.HabitanteData,
      libreto: models.LibretoData,
      movimiento: models.MovimientoData,
      prenda: models.PrendaData,
      llave: models.LlaveData,
    };

    // 1. Creación vacía + prepareDerivedData
    for (const [name, Cls] of Object.entries(allModels)) {
      const inst = new Cls({});
      inst.validate({ strict: true });
      inst.prepareDerivedData?.();
      assert.ok(inst, `Instancia válida para ${name}`);
    }

    // 2. Casos límite: cadenas vacías en campos con choices, arrays indexados de FormDataExtended
    new models.NoviaData({ finalElegido: "" }).validate({ strict: true });
    new models.HermanaData({ atributoFijo: "" }).validate({ strict: true });
    new models.LibretoData({
      atributoFijo: "",
      caras: { 0: { nombre: "Prueba", activador: "Al hacer algo", marcarTrauma: true } },
    }).validate({ strict: true });
    new models.MovimientoData({
      categoria: "doncella",
      opciones: { 0: "¿De quién es?", 1: "" },
    }).validate({ strict: true });
    new models.PrendaData({ tipo: "objeto", tipoHabitacion: "" }).validate({ strict: true });

    // 3. Movimientos básicos canónicos
    for (const mov of BARBAZUL.MOVIMIENTOS_BASICOS) {
      const m = new models.MovimientoData(mov.system);
      m.validate({ strict: true });
      m.prepareDerivedData();
    }

    // 4. Todos los documentos de compendios (Actores e Items)
    for (const fn of ["libretos.json", "movimientos.json", "prendas-y-llaves.json", "habitantes.json"]) {
      const arr = JSON.parse(await fs.readFile(path.join(ROOT, "src", "packs", fn), "utf8"));
      for (const doc of arr) {
        const Cls = allModels[doc.type];
        assert.ok(Cls, `Modelo existente para ${doc.type}`);
        const inst = new Cls(doc.system);
        inst.validate({ strict: true });
        inst.prepareDerivedData?.();
      }
    }
  });
});

describe("La Novia de Barbazul — Compendios LevelDB Compilados", () => {
  it("todos los packs LevelDB se abren (o existen si Foundry los tiene bloqueados) con claves válidas de Foundry v14", async () => {
    const { ClassicLevel } = await import(pathToFileURL(FOUNDRY_CLASSIC_LEVEL).href);

    const expectations = [
      { name: "libretos", prefix: "!items!", minCount: 5 },
      { name: "movimientos", prefix: "!items!", minCount: 25 },
      { name: "prendas-y-llaves", prefix: "!items!", minCount: 12 },
      { name: "habitantes", prefix: "!actors!", minCount: 12 },
      { name: "tablas", prefix: "!tables!", minCount: 9 },
      { name: "guias", prefix: "!journal!", minCount: 4 },
    ];

    for (const exp of expectations) {
      const packDir = path.join(ROOT, "packs", exp.name);
      await assert.doesNotReject(() => fs.access(path.join(packDir, "CURRENT")));
      const db = new ClassicLevel(packDir, {
        keyEncoding: "utf8",
        valueEncoding: "json",
      });
      try {
        await db.open();
      } catch (err) {
        if (err?.code === "LEVEL_LOCKED" || err?.cause?.code === "LEVEL_LOCKED") {
          continue;
        }
        throw err;
      }
      try {
        let count = 0;
        for await (const [k, v] of db.iterator()) {
          if (k.startsWith(exp.prefix)) {
            count++;
            assert.equal(v._id.length, 16, `ID inválido en ${exp.name}: ${v._id}`);
            assert.ok(v.name && v.name.length > 0, `Documento sin nombre en ${exp.name}`);
          }
        }
        assert.ok(count >= exp.minCount, `Pack ${exp.name} tiene ${count} docs, se esperaban >= ${exp.minCount}`);
      } finally {
        await db.close();
      }
    }
  });
});
