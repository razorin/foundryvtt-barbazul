import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const FOUNDRY_CLASSIC_LEVEL =
  "C:/Program Files/Foundry Virtual Tabletop/resources/app/node_modules/classic-level/index.js";

const { ClassicLevel } = await import(pathToFileURL(FOUNDRY_CLASSIC_LEVEL).href);

const ROOT = path.resolve(import.meta.dirname, "..");
const SRC_DIR = path.join(ROOT, "src", "packs");
const OUT_DIR = path.join(ROOT, "packs");
const SYSTEM_MANIFEST = JSON.parse(await fs.readFile(path.join(ROOT, "system.json"), "utf8"));

function makeStats() {
  const now = Date.now();
  return {
    systemId: "barbazul",
    systemVersion: SYSTEM_MANIFEST.version,
    coreVersion: "14.370",
    createdTime: now,
    modifiedTime: now,
    lastModifiedBy: "barbazulBuild001",
  };
}

function makeSubId(prefix, idx) {
  return `${prefix}${String(idx).padStart(4, "0")}`.padEnd(16, "0").slice(0, 16);
}

async function openFreshPack(packName) {
  const packOutDir = path.join(OUT_DIR, packName);
  await fs.mkdir(packOutDir, { recursive: true });
  const db = new ClassicLevel(packOutDir, {
    keyEncoding: "utf8",
    valueEncoding: "json",
  });
  try {
    await db.open();
  } catch (err) {
    if (
      err?.code === "EBUSY" ||
      err?.code === "EPERM" ||
      err?.code === "LEVEL_LOCKED" ||
      err?.cause?.code === "LEVEL_LOCKED"
    ) {
      console.warn(`[AVISO] El compendio "${packName}" está bloqueado por Foundry; se omite su recompilación.`);
      return null;
    }
    throw err;
  }
  await db.clear();
  return db;
}

const HABITACIONES_FOLDERS = {
  norte: { _id: "bbFldAlaNorte001", name: "El Ala Norte", color: "#144570", sort: 100000 },
  oeste: { _id: "bbFldAlaOeste002", name: "El Ala Oeste", color: "#4d2336", sort: 200000 },
  este: { _id: "bbFldAlaEste0003", name: "El Ala Este", color: "#3d3320", sort: 300000 },
  sur: { _id: "bbFldAlaSur00004", name: "El Ala Sur", color: "#5c141c", sort: 400000 },
};

async function buildItemPack(packName, { foldersByAla = false } = {}) {
  const entries = JSON.parse(await fs.readFile(path.join(SRC_DIR, `${packName}.json`), "utf8"));
  const db = await openFreshPack(packName);
  if (!db) return;
  try {
    const batch = db.batch();
    if (foldersByAla) {
      for (const fld of Object.values(HABITACIONES_FOLDERS)) {
        batch.put(`!folders!${fld._id}`, {
          _id: fld._id,
          name: fld.name,
          type: "Item",
          description: "",
          folder: null,
          sorting: "m",
          sort: fld.sort,
          color: fld.color,
          flags: {},
          _stats: makeStats(),
        });
      }
    }
    entries.forEach((entry, idx) => {
      const folderId =
        foldersByAla && entry.system?.ala ? HABITACIONES_FOLDERS[entry.system.ala]?._id ?? null : null;
      const doc = {
        _id: entry._id,
        name: entry.name,
        type: entry.type,
        img: entry.img,
        system: entry.system,
        effects: [],
        folder: folderId,
        sort: (idx + 1) * 100000,
        ownership: { default: 0 },
        flags: {},
        _stats: makeStats(),
      };
      batch.put(`!items!${doc._id}`, doc);
    });
    await batch.write();
    console.log(
      `Compilado pack Item "${packName}": ${entries.length} entradas${foldersByAla ? " (4 carpetas por Ala)" : ""}`
    );
  } finally {
    await db.close();
  }
}

async function buildActorPack(packName) {
  const entries = JSON.parse(await fs.readFile(path.join(SRC_DIR, `${packName}.json`), "utf8"));
  const db = await openFreshPack(packName);
  if (!db) return;
  try {
    const batch = db.batch();
    entries.forEach((entry, idx) => {
      const doc = {
        _id: entry._id,
        name: entry.name,
        type: entry.type,
        img: entry.img,
        system: entry.system,
        prototypeToken: {
          name: entry.name,
          texture: { src: entry.img },
          actorLink: false,
        },
        items: [],
        effects: [],
        folder: null,
        sort: (idx + 1) * 100000,
        ownership: { default: 0 },
        flags: {},
        _stats: makeStats(),
      };
      batch.put(`!actors!${doc._id}`, doc);
    });
    await batch.write();
    console.log(`Compilado pack Actor "${packName}": ${entries.length} entradas`);
  } finally {
    await db.close();
  }
}

async function buildTablePack(packName) {
  const entries = JSON.parse(await fs.readFile(path.join(SRC_DIR, `${packName}.json`), "utf8"));
  const db = await openFreshPack(packName);
  if (!db) return;
  try {
    const batch = db.batch();
    entries.forEach((entry, tIdx) => {
      const resultIds = [];
      entry.results.forEach((text, rIdx) => {
        const resId = makeSubId(`bbTR${String(tIdx + 1).padStart(2, "0")}`, rIdx + 1);
        resultIds.push(resId);
        const resDoc = {
          _id: resId,
          type: "text",
          text,
          img: entry.img || "icons/svg/d20-black.svg",
          documentCollection: null,
          documentId: null,
          weight: 1,
          range: [rIdx + 1, rIdx + 1],
          drawn: false,
          flags: {},
        };
        batch.put(`!tables.results!${entry._id}.${resId}`, resDoc);
      });

      const tableDoc = {
        _id: entry._id,
        name: entry.name,
        img: entry.img || "icons/svg/d20-grey.svg",
        description: entry.description || "",
        results: resultIds,
        formula: entry.formula || `1d${entry.results.length}`,
        replacement: true,
        displayRoll: true,
        folder: null,
        sort: (tIdx + 1) * 100000,
        ownership: { default: 0 },
        flags: {},
        _stats: makeStats(),
      };
      batch.put(`!tables!${tableDoc._id}`, tableDoc);
    });
    await batch.write();
    console.log(`Compilado pack RollTable "${packName}": ${entries.length} tablas`);
  } finally {
    await db.close();
  }
}

async function buildJournalPack(packName) {
  const entries = JSON.parse(await fs.readFile(path.join(SRC_DIR, `${packName}.json`), "utf8"));
  const db = await openFreshPack(packName);
  if (!db) return;
  try {
    const batch = db.batch();
    entries.forEach((entry, jIdx) => {
      const pageIds = [];
      entry.pages.forEach((page, pIdx) => {
        pageIds.push(page._id);
        const pageDoc = {
          _id: page._id,
          name: page.name,
          type: "text",
          system: {},
          title: { show: true, level: 1 },
          image: {},
          text: { content: page.content, format: 1 },
          video: { controls: true, volume: 0.5 },
          src: null,
          sort: (pIdx + 1) * 100000,
          ownership: { default: -1 },
          flags: {},
          _stats: makeStats(),
        };
        batch.put(`!journal.pages!${entry._id}.${page._id}`, pageDoc);
      });

      const journalDoc = {
        _id: entry._id,
        name: entry.name,
        pages: pageIds,
        folder: null,
        sort: (jIdx + 1) * 100000,
        ownership: entry.ownership ?? { default: 0 },
        flags: {},
        _stats: makeStats(),
      };
      batch.put(`!journal!${journalDoc._id}`, journalDoc);
    });
    await batch.write();
    console.log(`Compilado pack JournalEntry "${packName}": ${entries.length} diarios`);
  } finally {
    await db.close();
  }
}

await buildItemPack("libretos");
await buildItemPack("movimientos");
await buildItemPack("prendas-y-llaves");
await buildItemPack("habitaciones", { foldersByAla: true });
await buildActorPack("habitantes");
await buildTablePack("tablas");
await buildJournalPack("guias");
console.log("Todos los compendios de La Novia de Barbazul compilados correctamente.");
