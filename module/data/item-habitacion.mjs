const {
  ArrayField,
  HTMLField,
  NumberField,
  SchemaField,
  StringField,
} = foundry.data.fields;

/**
 * Modelo de datos nativo de Foundry v14 para Items de tipo "habitacion".
 * Permite tanto las 40 habitaciones oficiales de "El libro de las habitaciones"
 * como habitaciones personalizadas o variaciones creadas por la Guardesa.
 */
export class HabitacionData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      slug: new StringField({ initial: "" }),
      orden: new NumberField({ required: true, nullable: false, integer: true, initial: 0, min: 0 }),
      ala: new StringField({
        required: true,
        blank: true,
        initial: "personalizada",
        choices: ["", "norte", "oeste", "este", "sur", "personalizada"],
      }),
      amenaza: new StringField({
        required: true,
        blank: true,
        initial: "cuerpo",
        choices: ["", "cuerpo", "maternidad", "religion", "sexualidad"],
      }),
      aspecto: new StringField({ initial: "" }),
      thumb: new StringField({ initial: "" }),
      descripcion: new HTMLField({ initial: "" }),
      objetos: new ArrayField(new StringField({ initial: "" }), {
        initial: () => ["", "", "", ""],
      }),
      horrores: new ArrayField(
        new SchemaField({
          nombre: new StringField({ initial: "" }),
          texto: new StringField({ initial: "" }),
        }),
        {
          initial: () => [
            { nombre: "", texto: "" },
            { nombre: "", texto: "" },
          ],
        }
      ),
      escenaUuid: new StringField({ initial: "" }),
      notasGuardesa: new HTMLField({ initial: "" }),
    };
  }

  prepareDerivedData() {
    this.objetosActivos = (this.objetos ?? []).filter((o) => Boolean(o?.trim()));
    this.horroresActivos = (this.horrores ?? []).filter(
      (h) => Boolean(h?.nombre?.trim() || h?.texto?.trim())
    );
  }
}
