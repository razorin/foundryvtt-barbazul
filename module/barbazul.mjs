import { BARBAZUL } from "./config.mjs";
import * as dataModels from "./data/_module.mjs";
import { BarbazulActor } from "./documents/actor.mjs";
import { BarbazulItem } from "./documents/item.mjs";
import { BarbazulNoviaSheet } from "./sheets/actor-novia-sheet.mjs";
import { BarbazulHermanaSheet } from "./sheets/actor-hermana-sheet.mjs";
import { BarbazulHabitanteSheet } from "./sheets/actor-habitante-sheet.mjs";
import { BarbazulItemSheet } from "./sheets/item-sheet.mjs";
import { BarbazulRoller } from "./dice/roller.mjs";
import { BarbazulChat } from "./dice/chat.mjs";
import { registerDiceSoNice } from "./dice/dice-so-nice.mjs";
import { BarbazulGuardesaScreen } from "./apps/guardesa-screen.mjs";
import { BarbazulBrideHUD } from "./apps/bride-hud.mjs";
import { registerHandlebarsHelpers } from "./helpers/handlebars.mjs";

Hooks.once("init", async () => {
  console.log("La Novia de Barbazul | Inicializando sistema nativo para Foundry VTT v14");

  CONFIG.BARBAZUL = BARBAZUL;

  game.barbazul = {
    BarbazulActor,
    BarbazulItem,
    BarbazulRoller,
    BarbazulChat,
    BarbazulGuardesaScreen,
    guardesaScreen: null,
    hud: null,
  };

  // Document classes
  CONFIG.Actor.documentClass = BarbazulActor;
  CONFIG.Item.documentClass = BarbazulItem;

  // TypeDataModels nativos de Foundry v14
  CONFIG.Actor.dataModels = {
    novia: dataModels.NoviaData,
    hermana: dataModels.HermanaData,
    habitante: dataModels.HabitanteData,
  };

  CONFIG.Item.dataModels = {
    libreto: dataModels.LibretoData,
    movimiento: dataModels.MovimientoData,
    prenda: dataModels.PrendaData,
    llave: dataModels.LlaveData,
  };

  // Ajustes del sistema
  game.settings.register(BARBAZUL.SYSTEM_ID, "noviaActivaId", {
    name: "BARBAZUL.Settings.NoviaActiva",
    hint: "BARBAZUL.Settings.NoviaActivaHint",
    scope: "world",
    config: false,
    type: String,
    default: "",
    onChange: () => game.barbazul.hud?.render(),
  });

  game.settings.register(BARBAZUL.SYSTEM_ID, "mostrarHud", {
    name: "BARBAZUL.Settings.MostrarHud",
    hint: "BARBAZUL.Settings.MostrarHudHint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
    onChange: (enabled) => {
      if (enabled) game.barbazul.hud?.render(true);
      else game.barbazul.hud?.close();
    },
  });

  // Registro de hojas ApplicationV2
  const { DocumentSheetConfig } = foundry.applications.apps;

  if (foundry.appv1?.sheets?.ActorSheet) {
    DocumentSheetConfig.unregisterSheet(Actor, "core", foundry.appv1.sheets.ActorSheet);
  }
  if (foundry.appv1?.sheets?.ItemSheet) {
    DocumentSheetConfig.unregisterSheet(Item, "core", foundry.appv1.sheets.ItemSheet);
  }

  DocumentSheetConfig.registerSheet(Actor, BARBAZUL.SYSTEM_ID, BarbazulNoviaSheet, {
    types: ["novia"],
    makeDefault: true,
    label: "BARBAZUL.Sheet.Novia",
  });

  DocumentSheetConfig.registerSheet(Actor, BARBAZUL.SYSTEM_ID, BarbazulHermanaSheet, {
    types: ["hermana"],
    makeDefault: true,
    label: "BARBAZUL.Sheet.Hermana",
  });

  DocumentSheetConfig.registerSheet(Actor, BARBAZUL.SYSTEM_ID, BarbazulHabitanteSheet, {
    types: ["habitante"],
    makeDefault: true,
    label: "BARBAZUL.Sheet.Habitante",
  });

  DocumentSheetConfig.registerSheet(Item, BARBAZUL.SYSTEM_ID, BarbazulItemSheet, {
    types: ["libreto", "movimiento", "prenda", "llave"],
    makeDefault: true,
    label: "BARBAZUL.Sheet.Item",
  });

  registerHandlebarsHelpers();
  registerDiceSoNice();
  BarbazulChat.registerHooks();

  await foundry.applications.handlebars.loadTemplates([
    "systems/barbazul/templates/actor/novia-header.hbs",
    "systems/barbazul/templates/actor/novia-hermandad.hbs",
    "systems/barbazul/templates/actor/hermana-header.hbs",
    "systems/barbazul/templates/actor/hermana-tabs.hbs",
    "systems/barbazul/templates/actor/hermana-movimientos.hbs",
    "systems/barbazul/templates/actor/hermana-preparativos.hbs",
    "systems/barbazul/templates/actor/hermana-desgarro.hbs",
    "systems/barbazul/templates/actor/hermana-footer.hbs",
    "systems/barbazul/templates/actor/habitante-sheet.hbs",
    "systems/barbazul/templates/item/item-header.hbs",
    "systems/barbazul/templates/item/item-body.hbs",
    "systems/barbazul/templates/apps/bride-hud.hbs",
    "systems/barbazul/templates/apps/guardesa-tabs.hbs",
    "systems/barbazul/templates/apps/guardesa-amenazas.hbs",
    "systems/barbazul/templates/apps/guardesa-hoja.hbs",
    "systems/barbazul/templates/apps/guardesa-municion.hbs",
    "systems/barbazul/templates/chat/movimiento-card.hbs",
    "systems/barbazul/templates/chat/item-card.hbs",
    "systems/barbazul/templates/chat/anillo-card.hbs",
    "systems/barbazul/templates/chat/desgarro-card.hbs",
    "systems/barbazul/templates/chat/cara-revelada-card.hbs",
    "systems/barbazul/templates/chat/prohibida-card.hbs",
  ]);
});

Hooks.once("ready", () => {
  // Instancia singleton de la Pantalla de la Guardesa (solo DJ)
  if (game.user.isGM) {
    game.barbazul.guardesaScreen = new BarbazulGuardesaScreen();
  }

  // HUD discreto del Anillo y Prendas
  game.barbazul.hud = new BarbazulBrideHUD();
  if (game.settings.get(BARBAZUL.SYSTEM_ID, "mostrarHud")) {
    game.barbazul.hud.render(true);
  }

  const refreshSyncedViews = (doc) => {
    if (game.settings.get(BARBAZUL.SYSTEM_ID, "mostrarHud")) {
      game.barbazul.hud?.render();
    }
    if (game.barbazul.guardesaScreen?.rendered) {
      game.barbazul.guardesaScreen.render();
    }
    if (doc?.type === "hermana") {
      for (const app of foundry.applications.instances.values()) {
        if (app instanceof BarbazulNoviaSheet) app.render();
      }
    }
    if (doc?.type === "novia") {
      for (const app of foundry.applications.instances.values()) {
        if (app instanceof BarbazulHermanaSheet) app.render();
      }
    }
  };

  Hooks.on("updateActor", refreshSyncedViews);
  Hooks.on("createActor", refreshSyncedViews);
  Hooks.on("deleteActor", refreshSyncedViews);
  Hooks.on("userConnected", () => {
    for (const app of foundry.applications.instances.values()) {
      if (app instanceof BarbazulNoviaSheet) app.render();
    }
  });
  Hooks.on("canvasReady", () => {
    if (game.barbazul.guardesaScreen) {
      game.barbazul.guardesaScreen.syncWithActiveScene();
      if (game.barbazul.guardesaScreen.rendered) game.barbazul.guardesaScreen.render();
    }
  });
});
