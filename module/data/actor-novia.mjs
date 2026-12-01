const {
  ArrayField,
  HTMLField,
  NumberField,
  SchemaField,
  StringField,
} = foundry.data.fields;

export class NoviaData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      hermanas: new ArrayField(new StringField({ blank: false }), { initial: [] }),
      inactivas: new ArrayField(new StringField({ blank: false }), { initial: [] }),
      anillo: new SchemaField({
        portadoraId: new StringField({ initial: "" }),
        inmunesIds: new ArrayField(new StringField({ blank: false }), { initial: [] }),
      }),
      fidelidad: new NumberField({ required: true, nullable: false, integer: true, initial: 0, min: 0, max: 3 }),
      deslealtad: new NumberField({ required: true, nullable: false, integer: true, initial: 0, min: 0, max: 3 }),
      aspecto: new SchemaField({
        cabello: new StringField({ initial: "" }),
        boca: new StringField({ initial: "" }),
        manos: new StringField({ initial: "" }),
        cuerpo: new StringField({ initial: "" }),
        ojos: new StringField({ initial: "" }),
      }),
      finalElegido: new StringField({
        required: true,
        blank: true,
        initial: "",
        choices: [
          "",
          "fiel-entra",
          "fiel-cerradura",
          "desleal-pueblo",
          "desleal-huye",
          "desgarrada-esposa",
          "desgarrada-educar",
        ],
      }),
      epilogoNotas: new HTMLField({ initial: "" }),
      notas: new HTMLField({ initial: "" }),
    };
  }

  prepareDerivedData() {
    this.fidelidadCompleta = this.fidelidad >= 3;
    this.deslealtadCompleta = this.deslealtad >= 3;
  }
}
