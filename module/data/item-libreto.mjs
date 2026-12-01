const {
  ArrayField,
  BooleanField,
  HTMLField,
  NumberField,
  SchemaField,
  StringField,
} = foundry.data.fields;

export class LibretoData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      clave: new StringField({ initial: "" }),
      cita: new StringField({ initial: "" }),
      atributoFijo: new StringField({
        required: true,
        blank: true,
        initial: "sangre",
        choices: ["", "carne", "entereza", "sangre"],
      }),
      aspectoClave: new StringField({
        required: true,
        blank: false,
        initial: "cabello",
        choices: ["cabello", "boca", "manos", "cuerpo", "ojos", "otro"],
      }),
      traumaMax: new NumberField({ required: true, nullable: false, integer: true, initial: 5, min: 1, max: 10 }),
      preguntaFisica1: new StringField({ initial: "" }),
      preguntaFisica2: new StringField({ initial: "" }),
      lazoIntro: new StringField({ initial: "" }),
      lazo1Antes: new StringField({ initial: "…" }),
      lazo1Despues: new StringField({ initial: "" }),
      lazo2Antes: new StringField({ initial: "…" }),
      lazo2Despues: new StringField({ initial: "" }),
      caras: new ArrayField(
        new SchemaField({
          nombre: new StringField({ initial: "" }),
          activador: new StringField({ initial: "" }),
          descripcion: new StringField({ initial: "" }),
          opciones: new ArrayField(new StringField({ initial: "" }), { initial: [] }),
          marcarTrauma: new BooleanField({ initial: false }),
          curarTrauma: new BooleanField({ initial: false }),
        }),
        { initial: [] }
      ),
      descripcion: new HTMLField({ initial: "" }),
    };
  }
}
