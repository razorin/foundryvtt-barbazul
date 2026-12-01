const {
  ArrayField,
  BooleanField,
  HTMLField,
  NumberField,
  SchemaField,
  StringField,
} = foundry.data.fields;

export class MovimientoData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      categoria: new StringField({
        required: true,
        initial: "doncella",
        choices: ["doncella", "anillo", "salida", "cara", "habitante"],
      }),
      libretoOrigen: new StringField({ initial: "" }),
      tirada: new StringField({
        required: true,
        initial: "ninguna",
        choices: ["ninguna", "carne", "entereza", "sangre"],
      }),
      modificadorExtra: new NumberField({ required: true, nullable: false, integer: true, initial: 0, min: -5, max: 5 }),
      activador: new StringField({ initial: "" }),
      descripcion: new HTMLField({ initial: "" }),
      opciones: new ArrayField(new StringField({ initial: "" }), { initial: [] }),
      resultado10: new HTMLField({ initial: "" }),
      resultado79: new HTMLField({ initial: "" }),
      resultado6: new HTMLField({ initial: "" }),
      acciones: new SchemaField({
        pasarAnillo: new BooleanField({ initial: false }),
        marcarTrauma: new BooleanField({ initial: false }),
        curarTrauma: new BooleanField({ initial: false }),
        proponerVerdad: new BooleanField({ initial: false }),
        renunciarAnillo: new BooleanField({ initial: false }),
      }),
      secreto: new BooleanField({ initial: false }),
    };
  }

  prepareDerivedData() {
    this.tieneTirada = this.tirada !== "ninguna";
  }
}
