const { HTMLField, StringField } = foundry.data.fields;

export class PrendaData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      tipo: new StringField({
        required: true,
        initial: "objeto",
        choices: ["fidelidad", "deslealtad", "objeto"],
      }),
      habitacion: new StringField({ initial: "" }),
      tipoHabitacion: new StringField({
        required: true,
        blank: true,
        initial: "privada",
        choices: ["", "entretenimiento", "privada", "secreta", "trabajo", "servicio"],
      }),
      forma: new StringField({ initial: "" }),
      emocion: new StringField({ initial: "" }),
      ubicacion: new StringField({ initial: "" }),
      verdad: new HTMLField({ initial: "" }),
      descripcion: new HTMLField({ initial: "" }),
    };
  }
}
