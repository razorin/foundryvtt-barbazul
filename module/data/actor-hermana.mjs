const {
  BooleanField,
  HTMLField,
  NumberField,
  SchemaField,
  StringField,
} = foundry.data.fields;

export class HermanaData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      libretoClave: new StringField({ initial: "" }),
      arquetipoNombre: new StringField({ initial: "" }),
      cita: new StringField({ initial: "" }),
      atributoFijo: new StringField({
        required: true,
        blank: true,
        initial: "",
        choices: ["", "carne", "entereza", "sangre"],
      }),
      aspectoClave: new StringField({
        required: true,
        blank: false,
        initial: "cabello",
        choices: ["cabello", "boca", "manos", "cuerpo", "ojos", "otro"],
      }),
      atributos: new SchemaField({
        carne: new NumberField({ required: true, nullable: false, integer: true, initial: 0, min: -2, max: 3 }),
        entereza: new NumberField({ required: true, nullable: false, integer: true, initial: 0, min: -2, max: 3 }),
        sangre: new NumberField({ required: true, nullable: false, integer: true, initial: 0, min: -2, max: 3 }),
      }),
      trauma: new SchemaField({
        value: new NumberField({ required: true, nullable: false, integer: true, initial: 0, min: 0, max: 10 }),
        max: new NumberField({ required: true, nullable: false, integer: true, initial: 5, min: 1, max: 10 }),
      }),
      desgarrada: new BooleanField({ initial: false }),
      preparativos: new SchemaField({
        preguntaFisica1: new StringField({ initial: "¿Cómo es este rasgo de la Novia?" }),
        respuestaFisica1: new StringField({ initial: "" }),
        preguntaFisica2: new StringField({ initial: "¿Qué ven o exigen los demás?" }),
        respuestaFisica2: new StringField({ initial: "" }),
        renuncia: new StringField({ initial: "" }),
        gestoAmoroso: new StringField({ initial: "" }),
        regaloBoda: new StringField({ initial: "" }),
        confianzaSospecha: new StringField({ initial: "" }),
      }),
      lazos: new SchemaField({
        intro: new StringField({ initial: "" }),
        lazo1Antes: new StringField({ initial: "…" }),
        lazo1Hermana: new StringField({ initial: "" }),
        lazo1Despues: new StringField({ initial: "" }),
        lazo1Nota: new StringField({ initial: "" }),
        lazo2Antes: new StringField({ initial: "…" }),
        lazo2Hermana: new StringField({ initial: "" }),
        lazo2Despues: new StringField({ initial: "" }),
        lazo2Nota: new StringField({ initial: "" }),
      }),
      caraElegidaId: new StringField({ initial: "" }),
      caraRevelada: new BooleanField({ initial: false }),
      notas: new HTMLField({ initial: "" }),
    };
  }

  prepareDerivedData() {
    this.trauma.value = Math.clamp(this.trauma.value, 0, this.trauma.max);
    this.estaDesgarrada = this.desgarrada || this.trauma.value >= this.trauma.max;
  }
}
