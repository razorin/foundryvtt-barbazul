const { HTMLField, StringField } = foundry.data.fields;

export class HabitanteData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      naturaleza: new StringField({
        required: true,
        initial: "sirviente",
        choices: ["sirviente", "horror"],
      }),
      rol: new StringField({ initial: "" }),
      motivacion: new StringField({ initial: "" }),
      habitacion: new StringField({ initial: "" }),
      aspectoSensorial: new StringField({ initial: "" }),
      descripcion: new HTMLField({ initial: "" }),
      secretos: new HTMLField({ initial: "" }),
    };
  }
}
