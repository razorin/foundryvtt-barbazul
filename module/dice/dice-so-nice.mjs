/**
 * Integración elegante con Dice So Nice! (v6+ / Foundry v14)
 * Registra el sistema de dados de La Novia de Barbazul (cara 6 con cerradura gótica)
 * y tres temas cromáticos fieles a la edición impresa.
 */
export function registerDiceSoNice() {
  Hooks.once("diceSoNiceReady", (dice3d) => {
    // 1. Sistema de dados con cerradura barroca en el 6 del d6
    dice3d.addSystem({ id: "barbazul", name: "La Novia de Barbazul" }, "default");

    dice3d.addDicePreset(
      {
        type: "d6",
        labels: [
          "1",
          "2",
          "3",
          "4",
          "5",
          "systems/barbazul/assets/dice/d6-keyhole.png",
        ],
        system: "barbazul",
      },
      "d6"
    );

    // 2. Tres sets cromáticos elegantes fieles a los tonos del juego
    dice3d.addColorset(
      {
        name: "barbazul-terciopelo",
        description: "Terciopelo de Barbazul (Azul Prusia y Oro)",
        category: "La Novia de Barbazul",
        foreground: "#E3C376",
        background: "#103456",
        outline: "#071829",
        edge: "#9B8654",
        texture: "marble",
        material: "metal",
        font: "Georgia",
        visibility: "visible",
      },
      "preferred"
    );

    dice3d.addColorset(
      {
        name: "barbazul-marfil",
        description: "Marfil y Sangre (Pergamino y Carmesí)",
        category: "La Novia de Barbazul",
        foreground: "#7A1F24",
        background: "#EFE6D4",
        outline: "#1A1614",
        edge: "#B89958",
        texture: "paper",
        material: "wood",
        font: "Georgia",
        visibility: "visible",
      },
      "default"
    );

    dice3d.addColorset(
      {
        name: "barbazul-desgarro",
        description: "Desgarro (Obsidiana y Hueso)",
        category: "La Novia de Barbazul",
        foreground: "#EDE4D3",
        background: "#121010",
        outline: "#7A1F24",
        edge: "#2E2826",
        texture: "stone",
        material: "stone",
        font: "Georgia",
        visibility: "visible",
      },
      "default"
    );
  });
}
