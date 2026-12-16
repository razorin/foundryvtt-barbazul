import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { pathToFileURL } from "node:url";

// Polyfill Math.clamp (Foundry global) for pure unit testing
if (typeof Math.clamp !== "function") {
  Math.clamp = (n, min, max) => Math.min(Math.max(n, min), max);
}

import { BARBAZUL } from "../module/config.mjs";
import { classifyPbtAResult, formatSignedMod } from "../module/dice/roller.mjs";
import { buildPips } from "../module/helpers/handlebars.mjs";
import { BarbazulRooms } from "../module/helpers/room-scene.mjs";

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
    assert.ok(manifest.documentTypes?.Item?.habitacion, "system.json debe registrar Item.habitacion");
    const habPack = manifest.packs.find((p) => p.name === "habitaciones");
    assert.ok(habPack, "system.json debe declarar el compendio 'habitaciones'");
    assert.equal(habPack.type, "Item");
    assert.equal(habPack.ownership?.PLAYER, "NONE", "El compendio de habitaciones debe ser solo para la Guardesa");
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

  it("El Libro de las Habitaciones contiene las 40 habitaciones como Items (10 por Ala) con ilustraciones WebP", async () => {
    const rooms = JSON.parse(await fs.readFile(path.join(ROOT, "src", "packs", "habitaciones.json"), "utf8"));
    assert.equal(rooms.length, 40, "Debe haber exactamente 40 habitaciones");

    const byAla = { norte: 0, oeste: 0, este: 0, sur: 0 };
    const slugs = new Set();
    const ordenes = new Set();
    const imgHashes = new Set();

    for (const room of rooms) {
      assert.equal(room.type, "habitacion", `${room.name} debe ser tipo habitacion`);
      assert.ok(room.name && room.name.length > 0, "Habitación sin nombre");
      const sys = room.system;
      assert.ok(sys.slug && !slugs.has(sys.slug), `Slug duplicado o vacío: ${sys.slug}`);
      slugs.add(sys.slug);
      assert.ok(Number.isInteger(sys.orden) && sys.orden >= 1 && sys.orden <= 40, `Orden inválido: ${sys.orden}`);
      ordenes.add(sys.orden);

      assert.ok(sys.ala in byAla, `Ala desconocida: ${sys.ala}`);
      byAla[sys.ala]++;

      assert.ok(
        sys.amenaza in BARBAZUL.AMENAZAS_HABITACION,
        `Amenaza desconocida en ${room.name}: ${sys.amenaza}`
      );
      assert.ok(sys.aspecto && sys.aspecto.length > 0, `Falta aspecto en ${room.name}`);
      assert.ok(typeof sys.descripcion === "string" && sys.descripcion.includes("<p>"), `Falta descripción HTML en ${room.name}`);
      assert.equal(sys.objetos?.length, 4, `${room.name} debe tener exactamente 4 objetos misteriosos`);
      assert.equal(sys.horrores?.length, 2, `${room.name} debe tener exactamente 2 horrores secretos`);
      for (const hor of sys.horrores) {
        assert.ok(hor.nombre && hor.nombre.length > 0, `Horror sin nombre en ${room.name}`);
        assert.ok(hor.texto && hor.texto.length > 0, `Horror sin texto en ${room.name}`);
      }

      const imgRel = room.img.replace(/^systems\/barbazul\//, "");
      const thumbRel = sys.thumb.replace(/^systems\/barbazul\//, "");
      const imgBuf = await fs.readFile(path.join(ROOT, imgRel));
      assert.ok(imgBuf.length > 80_000, `La ilustración ${imgRel} es demasiado pequeña (${imgBuf.length}B), podría ser un fondo`);
      imgHashes.add(crypto.createHash("sha256").update(imgBuf).digest("hex"));
      await assert.doesNotReject(() => fs.access(path.join(ROOT, thumbRel)), `Falta miniatura: ${thumbRel}`);
    }

    assert.equal(ordenes.size, 40, "Los números de orden 1..40 deben ser únicos");
    assert.equal(imgHashes.size, 40, "Las 40 ilustraciones deben ser todas únicas (sin fondos repetidos)");
    assert.deepEqual(byAla, { norte: 10, oeste: 10, este: 10, sur: 10 });
  });

  it("BarbazulRooms deduplica Mundo/Compendios, excluye visitadas en aleatorias y separa escenas libres", () => {
    const worldRoom = {
      type: "habitacion",
      uuid: "Item.world01",
      name: "La Cocina (Personalizada)",
      system: { slug: "la-cocina", escenaUuid: "Scene.custom01" },
    };
    const compRoom = {
      type: "habitacion",
      uuid: "Compendium.barbazul.habitaciones.Item.comp01",
      name: "La Cocina",
      system: { slug: "la-cocina", escenaUuid: "" },
    };
    const compRoom2 = {
      type: "habitacion",
      uuid: "Compendium.barbazul.habitaciones.Item.comp02",
      name: "La Capilla",
      system: { slug: "la-capilla", escenaUuid: "" },
    };

    // Deduplicación: la cocina del Mundo reemplaza a la del compendio sin duplicarse
    const dedup = BarbazulRooms.deduplicateRooms([worldRoom], [compRoom, compRoom2]);
    assert.equal(dedup.length, 2, "No debe haber duplicados al importar del compendio al Mundo");
    assert.equal(dedup[0].item, worldRoom);
    assert.equal(dedup[1].item, compRoom2);

    // Selección aleatoria estricta: nunca devuelve visitadas; devuelve null si no quedan disponibles
    const picked = BarbazulRooms.pickRandomAvailable(dedup, new Set(["la-cocina"]));
    assert.equal(picked?.item, compRoom2);
    const none = BarbazulRooms.pickRandomAvailable(dedup, new Set(["la-cocina", "la-capilla"]));
    assert.equal(none, null);

    // Multiselección en Pool de Preparadas: si hay marcadas, sortea SOLO entre esas; si no hay marcadas, entre todas las no visitadas
    const compRoom3 = {
      type: "habitacion",
      uuid: "Compendium.barbazul.habitaciones.Item.comp03",
      name: "La Biblioteca",
      system: { slug: "la-biblioteca", escenaUuid: "" },
    };
    const pool3 = BarbazulRooms.deduplicateRooms([worldRoom], [compRoom2, compRoom3]);
    // Con selección [la-capilla, la-biblioteca], nunca devuelve la-cocina
    const pickedSel0 = BarbazulRooms.pickRandomFromPool(
      pool3,
      new Set(["la-capilla", "la-biblioteca"]),
      new Set(),
      () => 0
    );
    assert.equal(pickedSel0?.key, "la-capilla");
    const pickedSel1 = BarbazulRooms.pickRandomFromPool(
      pool3,
      new Set(["la-capilla", "la-biblioteca"]),
      new Set(),
      () => 0.99
    );
    assert.equal(pickedSel1?.key, "la-biblioteca");
    // Si una de las seleccionadas está visitada, la excluye
    const pickedSelVisited = BarbazulRooms.pickRandomFromPool(
      pool3,
      new Set(["la-capilla", "la-biblioteca"]),
      new Set(["la-capilla"]),
      () => 0
    );
    assert.equal(pickedSelVisited?.key, "la-biblioteca");
    // Si NO hay ninguna seleccionada, sortea entre todas las preparadas no visitadas
    const pickedAll = BarbazulRooms.pickRandomFromPool(pool3, new Set(), new Set(["la-cocina"]), () => 0);
    assert.equal(pickedAll?.key, "la-capilla");

    // Generación nativa Foundry v14 de Escena automática (levels + initialLevel + fog.mode + settings)
    const sampleRoom = {
      id: "bbHab01",
      uuid: "Item.bbHab01",
      name: "La Sala de Música",
      img: "systems/barbazul/assets/rooms/la-sala-de-musica.webp",
      system: {
        slug: "la-sala-de-musica",
        thumb: "systems/barbazul/assets/rooms/thumbs/la-sala-de-musica.webp",
        amenaza: "religion",
      },
    };
    const sceneV14Default = BarbazulRooms.buildAutoSceneData(sampleRoom, {
      folderId: "fld0000000000001",
      dims: { width: 1024, height: 1024 },
      isV14: true,
      settings: { colorFondo: "#000000", padding: 0, sinCuadricula: true, visionToken: false, navegacion: true },
    });
    assert.equal(sceneV14Default.padding, 0);
    assert.equal(sceneV14Default.grid.type, 0);
    assert.equal(sceneV14Default.tokenVision, false);
    assert.equal(sceneV14Default.fog.mode, 0);
    assert.equal(sceneV14Default.environment.globalLight.enabled, true);
    assert.equal(sceneV14Default.initialLevel, "defaultLevel0000");
    assert.equal(sceneV14Default.levels.length, 1);
    assert.equal(sceneV14Default.levels[0]._id, "defaultLevel0000");
    assert.equal(sceneV14Default.levels[0].background.src, sampleRoom.img);
    assert.equal(sceneV14Default.levels[0].background.color, "#000000");
    assert.equal(sceneV14Default.levels[0].textures.fit, "fill");
    assert.equal(sceneV14Default.flags.barbazul.autoGenerated, true);

    // Con ajustes personalizados (cuadrícula activa, visión de token, color custom, padding 0.15)
    const sceneV14Custom = BarbazulRooms.buildAutoSceneData(sampleRoom, {
      dims: { width: 1600, height: 900 },
      isV14: true,
      settings: { colorFondo: "#112233", padding: 0.15, sinCuadricula: false, visionToken: true, navegacion: false },
    });
    assert.equal(sceneV14Custom.width, 1600);
    assert.equal(sceneV14Custom.height, 900);
    assert.equal(sceneV14Custom.padding, 0.15);
    assert.equal(sceneV14Custom.grid.type, 1);
    assert.equal(sceneV14Custom.tokenVision, true);
    assert.equal(sceneV14Custom.fog.mode, 1);
    assert.equal(sceneV14Custom.navigation, false);
    assert.equal(sceneV14Custom.levels[0].background.color, "#112233");

    const prevGame = globalThis.game;
    globalThis.game = { items: { contents: [worldRoom] } };
    try {
      // Escena libre (portada / vestíbulo): debe devolver null
      const landingScene = { uuid: "Scene.portada", name: "Portada de la Mansión", flags: {} };
      assert.equal(BarbazulRooms.findRoomForScene(landingScene, [compRoom]), null);

      // Escena vinculada explícitamente a una habitación del Mundo
      const customScene = { uuid: "Scene.custom01", name: "Mi Cocina con Música", flags: {} };
      assert.equal(BarbazulRooms.findRoomForScene(customScene, [compRoom]), worldRoom);

      // Escena autogenerada por slug: prevalece la copia personalizada del Mundo sobre el compendio
      const slugScene = { uuid: "Scene.auto01", name: "La Cocina", flags: { barbazul: { habitacionSlug: "la-cocina" } } };
      assert.equal(BarbazulRooms.findRoomForScene(slugScene, [compRoom]), worldRoom);

      // Escena de compendio cuando NO hay copia en el Mundo
      globalThis.game = { items: { contents: [] } };
      assert.equal(BarbazulRooms.findRoomForScene(slugScene, [compRoom]), compRoom);
    } finally {
      globalThis.game = prevGame;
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
      habitacion: models.HabitacionData,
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
    new models.HabitacionData({
      ala: "",
      amenaza: "",
      objetos: { 0: "Un espejo agrietado", 1: "" },
      horrores: { 0: { nombre: "El reflejo", texto: "Te devuelve la mirada." } },
    }).validate({ strict: true });

    // 3. Movimientos básicos canónicos
    for (const mov of BARBAZUL.MOVIMIENTOS_BASICOS) {
      const m = new models.MovimientoData(mov.system);
      m.validate({ strict: true });
      m.prepareDerivedData();
    }

    // 4. Todos los documentos de compendios (Actores e Items, incluidas las 40 Habitaciones)
    for (const fn of ["libretos.json", "movimientos.json", "prendas-y-llaves.json", "habitaciones.json", "habitantes.json"]) {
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
      { name: "habitaciones", prefix: "!items!", minCount: 40 },
      { name: "tablas", prefix: "!tables!", minCount: 10 },
      { name: "guias", prefix: "!journal!", minCount: 5 },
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
        const folderIds = new Set();
        const itemFolderRefs = [];
        for await (const [k, v] of db.iterator()) {
          if (k.startsWith("!folders!")) {
            folderIds.add(v._id);
            assert.equal(v._id.length, 16, `ID de carpeta inválido en ${exp.name}: ${v._id}`);
            assert.ok(v.name && v.name.length > 0, `Carpeta sin nombre en ${exp.name}`);
          }
          if (k.startsWith(exp.prefix)) {
            count++;
            assert.equal(v._id.length, 16, `ID inválido en ${exp.name}: ${v._id}`);
            assert.ok(v.name && v.name.length > 0, `Documento sin nombre en ${exp.name}`);
            if (exp.name === "habitaciones") {
              assert.equal(v.type, "habitacion", `Tipo inválido en ${v.name}`);
              assert.equal(v.ownership?.default, 0, `La habitación ${v.name} debe ser solo Guardesa`);
              assert.ok(v.img?.startsWith("systems/barbazul/assets/rooms/"), `Imagen inválida en ${v.name}`);
              assert.ok(v.system?.slug, `Falta system.slug en ${v.name}`);
              assert.equal(v.system?.horrores?.length, 2, `Faltan horrores en ${v.name}`);
              assert.ok(v.folder, `La habitación ${v.name} debe estar asignada a una carpeta de Ala`);
              itemFolderRefs.push(v.folder);
            }
            if (exp.name === "guias" && v._id === "bbJourLibroHab05") {
              assert.equal(v.ownership?.default, 0, "El diario del Libro de las Habitaciones debe ser solo Guardesa");
            }
          }
        }
        assert.ok(count >= exp.minCount, `Pack ${exp.name} tiene ${count} docs, se esperaban >= ${exp.minCount}`);
        if (exp.name === "habitaciones") {
          assert.equal(folderIds.size, 4, "El compendio habitaciones debe tener las 4 carpetas por Ala");
          for (const fid of itemFolderRefs) {
            assert.ok(folderIds.has(fid), `Referencia a carpeta inexistente en habitaciones: ${fid}`);
          }
        }
      } finally {
        await db.close();
      }
    }
  });
});
