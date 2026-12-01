const { BooleanField, HTMLField, StringField } = foundry.data.fields;

export class LlaveData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      material: new StringField({ initial: "" }),
      dientes: new StringField({ initial: "" }),
      hermana: new StringField({ initial: "" }),
      habitacion: new StringField({ initial: "" }),
      usada: new BooleanField({ initial: false }),
      descripcion: new HTMLField({ initial: "" }),
    };
  }
}
