/**
 * Configuración canónica de La Novia de Barbazul para Foundry VTT v14.
 */
export const BARBAZUL = {
  SYSTEM_ID: "barbazul",

  ATRIBUTOS: {
    carne: {
      label: "BARBAZUL.Atributos.Carne",
      desc: "BARBAZUL.Atributos.CarneDesc",
    },
    entereza: {
      label: "BARBAZUL.Atributos.Entereza",
      desc: "BARBAZUL.Atributos.EnterezaDesc",
    },
    sangre: {
      label: "BARBAZUL.Atributos.Sangre",
      desc: "BARBAZUL.Atributos.SangreDesc",
    },
  },

  TIRADAS: {
    ninguna: "BARBAZUL.Tirada.Ninguna",
    carne: "BARBAZUL.Atributos.Carne",
    entereza: "BARBAZUL.Atributos.Entereza",
    sangre: "BARBAZUL.Atributos.Sangre",
  },

  CATEGORIAS_MOVIMIENTO: {
    doncella: {
      label: "BARBAZUL.Movimientos.Categorias.Doncella",
      desc: "BARBAZUL.Movimientos.Categorias.DoncellaDesc",
      medallion: "systems/barbazul/assets/medallions/doncella.webp",
      icon: "fas fa-candle-holder",
      requiereAnillo: false,
    },
    anillo: {
      label: "BARBAZUL.Movimientos.Categorias.Anillo",
      desc: "BARBAZUL.Movimientos.Categorias.AnilloDesc",
      medallion: "systems/barbazul/assets/medallions/anillo.webp",
      icon: "fas fa-ring",
      requiereAnillo: true,
    },
    salida: {
      label: "BARBAZUL.Movimientos.Categorias.Salida",
      desc: "BARBAZUL.Movimientos.Categorias.SalidaDesc",
      medallion: "systems/barbazul/assets/medallions/salida.webp",
      icon: "fas fa-door-open",
      requiereAnillo: true,
    },
    cara: {
      label: "BARBAZUL.Movimientos.Categorias.Cara",
      desc: "BARBAZUL.Movimientos.Categorias.CaraDesc",
      medallion: "systems/barbazul/assets/icons/cara.svg",
      icon: "fas fa-mask",
      requiereAnillo: false,
    },
    habitante: {
      label: "BARBAZUL.Movimientos.Categorias.Habitante",
      desc: "BARBAZUL.Movimientos.Categorias.HabitanteDesc",
      medallion: "systems/barbazul/assets/icons/habitante.svg",
      icon: "fas fa-ghost",
      requiereAnillo: false,
    },
  },

  ASPECTOS_NOVIA: {
    cabello: "BARBAZUL.Aspecto.Cabello",
    boca: "BARBAZUL.Aspecto.Boca",
    manos: "BARBAZUL.Aspecto.Manos",
    cuerpo: "BARBAZUL.Aspecto.Cuerpo",
    ojos: "BARBAZUL.Aspecto.Ojos",
    otro: "BARBAZUL.Aspecto.Otro",
  },

  NATURALEZAS_HABITANTE: {
    sirviente: "BARBAZUL.Habitante.Sirviente",
    horror: "BARBAZUL.Habitante.Horror",
  },

  TIPOS_PRENDA: {
    fidelidad: "BARBAZUL.Prenda.Fidelidad",
    deslealtad: "BARBAZUL.Prenda.Deslealtad",
    objeto: "BARBAZUL.Prenda.Objeto",
  },

  TIPOS_HABITACION: {
    entretenimiento: "BARBAZUL.Habitacion.Tipos.Entretenimiento",
    privada: "BARBAZUL.Habitacion.Tipos.Privada",
    secreta: "BARBAZUL.Habitacion.Tipos.Secreta",
    trabajo: "BARBAZUL.Habitacion.Tipos.Trabajo",
    servicio: "BARBAZUL.Habitacion.Tipos.Servicio",
  },

  ALAS_HABITACION: {
    norte: "BARBAZUL.Habitacion.Alas.Norte",
    oeste: "BARBAZUL.Habitacion.Alas.Oeste",
    este: "BARBAZUL.Habitacion.Alas.Este",
    sur: "BARBAZUL.Habitacion.Alas.Sur",
    personalizada: "BARBAZUL.Habitacion.Alas.Personalizada",
  },

  AMENAZAS_HABITACION: {
    cuerpo: {
      label: "Cuerpo",
      aspectos: [
        "Enfermedad",
        "Género",
        "Incapacidad",
        "Patrones de belleza",
        "Trastornos de alimentación",
      ],
      movimientos: [
        "Drógala.",
        "Sométela a un tratamiento médico.",
        "Avergüénzala introduciendo una mujer perfecta.",
        "Inunda la habitación de exigencias sociales.",
        "Señala un defecto para que todos lo vean.",
        "Muéstrale las consecuencias de ser una mujer transgresora.",
        "Dale las herramientas que necesita para ser bella.",
        "Tiéntala con joyas, ropa o platos deliciosos.",
        "Encadena su cuerpo con seda y satén.",
        "Haz que se le caiga el cabello, los dientes o las uñas.",
      ],
    },
    maternidad: {
      label: "Maternidad",
      aspectos: [
        "Abuso",
        "Distanciamiento",
        "Duelo",
        "Familia",
        "Sacrificio",
      ],
      movimientos: [
        "Pon a prueba sus habilidades domésticas.",
        "Dile por qué debería avergonzarse de su cuerpo.",
        "Mímala para que sepa que no se lo merece.",
        "Usa la disciplina física para recordarle que es su culpa.",
        "Átala con el hijo o la madre de otra persona.",
        "Muéstrale lo que pudo haber sido.",
        "Enséñale pruebas físicas de un aborto o una muerte fetal.",
        "Ofrécele derramar sangre para salvar a otra persona.",
        "Asfixiala con las necesidades de los demás.",
        "Repite frases y revive las escenas hasta que lo haga bien.",
      ],
    },
    religion: {
      label: "Religión",
      aspectos: [
        "Castigo",
        "Inframundo",
        "Instrucción",
        "Posesión",
        "Rituales",
      ],
      movimientos: [
        "Atorméntala con plagas, fluidos o figuras de antaño.",
        "Oblígala a confesar sus pecados.",
        "Enséñale cómo ser una mujer piadosa.",
        "Inicia un ritual, una caza o una iniciación.",
        "Haz que un objeto de la habitación esté poseído.",
        "Haz que aflore lo que está enterrado bajo la superficie.",
        "Tiéntala con actos pecaminosos: orgías, robos, asesinatos.",
        "Usa la violencia y el amor para enseñarle a pensar.",
        "Rodéala con una iconografía que duela o cure.",
        "Celebra su matrimonio con Barbazul.",
      ],
    },
    sexualidad: {
      label: "Sexualidad",
      aspectos: [
        "Aborto",
        "Humillación",
        "Ninfomanía",
        "Perversión",
        "Violencia sexual",
      ],
      movimientos: [
        "Insinúate a una mujer con palabras, exhibiciones o tocándola.",
        "Imprégnala con palabras, rituales o una mentira.",
        "Ataca su sexualidad con críticas o agresiones.",
        "Muestra la perversidad inherente de los objetos.",
        "Invítala a unirse a un acto promiscuo.",
        "Edúcala sobre cómo debería complacer a su esposo.",
        "Muéstrale lo que Barbazul aprecia del arte, libros y juguetes.",
        "Infecta a alguien con una enfermedad sexual.",
        "Condena a una pareja o a un niño con violencia o palabras.",
        "Pregúntale lo que desea y proclámalo en público.",
      ],
    },
  },

  HABITACION_PROHIBIDA: {
    intro:
      "«Recorristeis estos oscuros pasillos en busca de la verdad más amarga. Cada habitación os proporcionó las pruebas que deseabais para tomar una decisión que marcará vuestra vida. Ahora estáis frente a la última habitación, la sala prohibida, y debéis decidir…».",
    finales: {
      "fiel-entra": {
        grupo: "Fiel",
        label: "Novia Fiel — Entra en la sala",
        preguntas: [
          "¿Cuáles fueron las últimas palabras amorosas que la Novia le dijo a Barbazul antes de que la matara?",
          "¿En qué habitación reside su alma?",
          "¿De qué modo expuso Barbazul el cadáver de la Novia que hizo que esta se sienta feliz?",
          "¿Cómo oculta la Novia el horror que se le ha hecho a su cuerpo?",
          "¿Cómo castiga la Novia a las futuras novias por sus agravios contra Barbazul?",
        ],
      },
      "fiel-cerradura": {
        grupo: "Fiel",
        label: "Novia Fiel — Mira por el ojo de la cerradura",
        preguntas: [
          "¿Qué perdió la Novia cuando vio los horrores a través del ojo de la cerradura?",
          "¿Qué impulso amoroso evitó que entrara en la habitación?",
          "¿Cómo la recompensó Barbazul por serle fiel y no entrar en la habitación?",
          "¿Cuál es su habitación favorita para pasar sus días?",
          "¿Cómo consigue vivir con los horrores que vio a través del ojo de la cerradura?",
        ],
      },
      "desleal-pueblo": {
        grupo: "Desleal",
        label: "Novia Desleal — Presenta sus pruebas ante el pueblo",
        preguntas: [
          "¿Qué hizo la ciudad para librarse de los desleales delirios de la Novia?",
          "¿Cómo chantajeó Barbazul a la familia de la Novia para que guardara silencio?",
          "¿Qué ofrenda de amor le envía Barbazul por su aniversario de boda?",
          "¿Qué nueva habitación de la casa de Barbazul atormenta cada noche los sueños de la Novia?",
          "¿Cómo logra sentirse como en casa en esa nueva y perfecta habitación?",
        ],
      },
      "desleal-huye": {
        grupo: "Desleal",
        label: "Novia Desleal — Huye para rehacer su vida",
        preguntas: [
          "¿Cómo castiga Barbazul a la familia de la Novia por la deslealtad de esta?",
          "¿Cómo convence la Novia a otra persona para que se case con ella?",
          "¿Por qué guarda las prendas que descubrió?",
          "¿Qué recuerdo de la casa de Barbazul le resulta placentero, aun cuando no debería?",
          "¿Qué gesto amoroso le hace Barbazul cuando logra encontrarla?",
        ],
      },
      "desgarrada-esposa": {
        grupo: "Desgarrada",
        label: "Novia Desgarrada — Obsesionada con ser mejor esposa",
        preguntas: [
          "¿En qué habitación reside el alma de la Novia?",
          "¿Qué es lo único que puede sentir?",
          "¿Cómo muestra su dolor?",
          "¿Cómo intenta mejorarse a sí misma?",
          "¿Por qué fracasa una y otra vez en sus intentos por mejorar?",
        ],
      },
      "desgarrada-educar": {
        grupo: "Desgarrada",
        label: "Novia Desgarrada — Educar a las futuras novias",
        preguntas: [
          "¿En qué habitación reside el alma de la Novia?",
          "¿Cómo ven las futuras novias de Barbazul a la Novia?",
          "¿Qué les ofrece a cambio de su obediencia?",
          "¿Cómo castiga a las novias desobedientes?",
          "¿Por qué espera ansiosa la llegada de la próxima novia?",
        ],
      },
    },
  },

  PASAJE_DESGARRO:
    "Ya no somos una… Nuestra conexión se ha roto. Nuestra mente se ha desgarrado. Nuestros miedos más profundos han sido expuestos. Nuestra sangre alimenta el horror. Y le doy la bienvenida.",

  PAUTAS_DESGARRO: [
    "Responde con lo que a ti te resulte aterrador.",
    "Ilustra el horror que hay tanto en la belleza como en la violencia.",
    "Describe los detalles interesantes usando los cinco sentidos.",
  ],

  GUARDESA: {
    pasos: [
      "Se cuenta la historia de «La novia de Barbazul».",
      "Se crean las Hermanas.",
      "La Novia se queda sola en la casa.",
      "Se exploran las habitaciones, una por una.",
      "Se reúnen pruebas (Fidelidad / Deslealtad).",
      "Se llega a la habitación prohibida.",
    ],
    objetivos: [
      "Haz que la Novia y sus experiencias parezcan reales.",
      "Llena de miedo y horror la vida de las Hermanas.",
      "Juega para averiguar la decisión de la Novia.",
    ],
    principios: [
      "Insufla vida antinatural en la casa.",
      "Dirígete a las Hermanas, no a los jugadores.",
      "Dale una motivación a cada habitante de la casa.",
      "Pregunta por los miedos de la Novia y apóyate en las respuestas.",
      "Rodea tus movimientos con un halo de misterio.",
      "Haz responsable a la Novia de sus votos matrimoniales.",
      "Llena la casa con ecos de violencia.",
      "Difumina la frontera entre lo normal y lo monstruoso.",
      "Centra la historia en las experiencias de las mujeres.",
    ],
    movimientos: [
      "Insinúa la presencia del horror.",
      "Presenta pruebas del sufrimiento de otras novias.",
      "Invoca los recuerdos y secretos de la casa.",
      "Socava los sentidos de la Novia.",
      "Recuérdale a la Novia sus límites físicos y sociales.",
      "Pon a la Novia en peligro físico o emocional.",
      "Inflige tanto trauma como debas.",
      "Introduce un sirviente u horror.",
      "Ofrece una oportunidad a cambio de un precio.",
      "Utiliza sus propios movimientos contra ellos.",
      "Haz un movimiento de habitación.",
      "Después de cada movimiento, pregunta: «¿Qué hacéis?».",
    ],
  },

  HABITACIONES_LISTA: [
    "Armería", "Ático", "Aula", "Baño", "Biblioteca", "Bodega", "Cámara de tortura", "Capilla",
    "Cocina", "Cripta", "Cuarto de invitados", "Cuarto de juguetes", "Cuarto de la colada",
    "Cuarto de música", "Cuarto de servicio", "Cuadra", "Despensa", "Despensa del mayordomo",
    "Dormitorio", "Enfermería", "Establos", "Estudio", "Estudio de arte", "Estudio de danza",
    "Galería", "Guardería", "Habitación para el sexo", "Habitaciones del servicio", "Laboratorio",
    "Mausoleo", "Observatorio", "Pajarera", "Perrera", "Sala de calderas", "Sala de esgrima",
    "Sala de estar", "Sala de fumadores", "Sala familiar", "Salón de baile",
  ],

  GENERADOR_OBJETOS: {
    tipos: ["De entretenimiento", "Privada", "Secreta", "De trabajo", "De servicio"],
    formas: ["antropomórfico", "dorado", "deforme", "inmaculado", "viejo o podrido", "vivo"],
    emociones: ["desdén", "hambre", "inseguridad", "obsesión", "rabia", "soledad"],
    ubicaciones: [
      "abandonado",
      "bajo llave",
      "disfrazado bajo otra apariencia",
      "expuesto a la vista de todos",
      "invisible hasta que sea provocado",
      "oculto",
    ],
  },

  GENERADOR_HABITANTES: {
    impulsos: [
      "Autoridad", "Codicia", "Curiosidad", "Disciplina", "Honor",
      "Libertad", "Protección", "Rechazo", "Soledad", "Venganza",
    ],
    manifestaciones: [
      "Abusa de la compasión de la Novia",
      "Desafía abiertamente a la Novia",
      "Muestra su necesidad por medios físicos",
      "Pervierte su propósito",
    ],
  },

  /**
   * Catálogo canónico de los 10 Movimientos básicos de la Novia
   * (se cargan automáticamente al crear una nueva Hermana si no tiene movimientos básicos).
   */
  MOVIMIENTOS_BASICOS: [
    {
      name: "Cuidar a Alguien",
      type: "movimiento",
      img: "systems/barbazul/assets/medallions/doncella.webp",
      system: {
        categoria: "doncella",
        tirada: "ninguna",
        activador: "Cuando cuides a alguien (sirviente u horror), alivias su sufrimiento y frenas su tormento, aunque puede que exija una prueba de tu sinceridad.",
        descripcion: "<p>Muestra compasión o cuidado hacia un sirviente u horror al que desees calmar o tranquilizar. Cualquier Hermana puede activar este movimiento en cualquier momento.</p>",
        opciones: [],
        resultado10: "",
        resultado79: "",
        resultado6: "",
        acciones: { pasarAnillo: false, marcarTrauma: false, curarTrauma: false, proponerVerdad: false, renunciarAnillo: false },
      },
    },
    {
      name: "Examinar un Objeto Misterioso",
      type: "movimiento",
      img: "systems/barbazul/assets/medallions/doncella.webp",
      system: {
        categoria: "doncella",
        tirada: "ninguna",
        activador: "Cuando examines un objeto misterioso de una habitación, haz dos preguntas:",
        descripcion: "<p>Toca, desempolva, recoge o examina físicamente un objeto de la habitación para descubrir pistas sobre lo sucedido.</p>",
        opciones: [
          "¿De quién es?",
          "¿Qué recuerdos encierra?",
          "¿Qué tiene de único o extraño?",
          "¿Por qué lo conserva Barbazul?",
        ],
        resultado10: "",
        resultado79: "",
        resultado6: "",
        acciones: { pasarAnillo: false, marcarTrauma: false, curarTrauma: false, proponerVerdad: false, renunciarAnillo: false },
      },
    },
    {
      name: "Desvelar el Peligro",
      type: "movimiento",
      img: "systems/barbazul/assets/medallions/doncella.webp",
      system: {
        categoria: "doncella",
        tirada: "ninguna",
        activador: "Cuando desveles el peligro de una situación tensa, haz una pregunta:",
        descripcion: "<p>Evalúa de nuevo el lugar donde te encuentras y tu seguridad cuando la Novia se sienta vulnerable o amenazada.</p>",
        opciones: [
          "¿Qué acecha a la Novia en la oscuridad?",
          "¿Qué trampas le han puesto a la Novia?",
          "¿Qué exige este lugar de la Novia?",
          "¿Qué horror se oculta aquí de la Novia?",
        ],
        resultado10: "",
        resultado79: "",
        resultado6: "",
        acciones: { pasarAnillo: false, marcarTrauma: false, curarTrauma: false, proponerVerdad: false, renunciarAnillo: false },
      },
    },
    {
      name: "Temblar de Miedo",
      type: "movimiento",
      img: "systems/barbazul/assets/medallions/anillo.webp",
      system: {
        categoria: "anillo",
        tirada: "ninguna",
        activador: "Cuando tiembles de miedo, nombra aquello que más temes que suceda; la Guardesa te dirá por qué es aún peor de lo que temías. Conserva el anillo y elige dos de estas opciones, o pásalo y elige una:",
        descripcion: "<p>Se activa cuando tú (el jugador de la Hermana con el anillo) te estremeces, te retuerces o expresas descontento ante las palabras de la Guardesa.</p>",
        opciones: [
          "Infecta a la Novia con su perversión.",
          "Atrapa a la Novia entre sus garras.",
          "Te habla. Márcate un trauma… Solo tú, Hermana.",
        ],
        resultado10: "",
        resultado79: "",
        resultado6: "",
        acciones: { pasarAnillo: true, marcarTrauma: true, curarTrauma: false, proponerVerdad: false, renunciarAnillo: false },
      },
    },
    {
      name: "Acariciar un Horror",
      type: "movimiento",
      img: "systems/barbazul/assets/medallions/anillo.webp",
      system: {
        categoria: "anillo",
        tirada: "sangre",
        activador: "Cuando acaricies un horror, tira +Sangre.",
        descripcion: "<p>Toca con suavidad, sensualidad o vulnerabilidad a un horror o sirviente. Tras hacer un movimiento de anillo, pásaselo a otra Hermana.</p>",
        opciones: [],
        resultado10: "<p><strong>10+:</strong> El horror es dominado por tu caricia y se busca otra víctima.</p>",
        resultado79: "<p><strong>7–9:</strong> El horror es dominado por tu caricia, pero solo se busca otra víctima si colaboras de alguna manera.</p>",
        resultado6: "<p><strong>6−:</strong> La Guardesa asume el control y dicta lo que sucede.</p>",
        acciones: { pasarAnillo: true, marcarTrauma: false, curarTrauma: false, proponerVerdad: false, renunciarAnillo: false },
      },
    },
    {
      name: "Sucumbir a la Violencia",
      type: "movimiento",
      img: "systems/barbazul/assets/medallions/anillo.webp",
      system: {
        categoria: "anillo",
        tirada: "carne",
        activador: "Cuando sucumbas a la violencia, tira +Carne.",
        descripcion: "<p>Actúa con deseo concreto de hacer daño a otro ser vivo. Tras hacer un movimiento de anillo, pásaselo a otra Hermana.</p>",
        opciones: [
          "Incapacitarla",
          "Silenciarla",
          "Mutilarla",
        ],
        resultado10: "<p><strong>10+:</strong> Infliges trauma y eliges una opción para tu víctima (<em>Incapacitarla</em>, <em>Silenciarla</em> o <em>Mutilarla</em>).</p>",
        resultado79: "<p><strong>7–9:</strong> Infliges trauma y eliges una opción para tu víctima, pero elige también una consecuencia: <em>Tu vulnerabilidad te expone al trauma</em> o <em>Tu descuido te deja en una situación delicada</em>.</p>",
        resultado6: "<p><strong>6−:</strong> La Guardesa asume el control y dicta lo que sucede.</p>",
        acciones: { pasarAnillo: true, marcarTrauma: true, curarTrauma: false, proponerVerdad: false, renunciarAnillo: false },
      },
    },
    {
      name: "Pedir Auxilio",
      type: "movimiento",
      img: "systems/barbazul/assets/medallions/anillo.webp",
      system: {
        categoria: "anillo",
        tirada: "entereza",
        activador: "Cuando te derrumbes y pidas auxilio, tira +Entereza.",
        descripcion: "<p>Confiesa en voz alta tus limitaciones ante algo que supera a la Novia. Tras hacer un movimiento de anillo, pásaselo a otra Hermana.</p>",
        opciones: [],
        resultado10: "<p><strong>10+:</strong> Un sirviente de la casa viene a ofrecerte su ayuda y calmar tu histeria.</p>",
        resultado79: "<p><strong>7–9:</strong> Un sirviente te ayuda, pero antes necesita una prueba de tu lealtad a Barbazul.</p>",
        resultado6: "<p><strong>6−:</strong> La Guardesa asume el control y dicta lo que sucede.</p>",
        acciones: { pasarAnillo: true, marcarTrauma: false, curarTrauma: false, proponerVerdad: false, renunciarAnillo: false },
      },
    },
    {
      name: "Renunciar al Anillo",
      type: "movimiento",
      img: "systems/barbazul/assets/medallions/anillo.webp",
      system: {
        categoria: "anillo",
        tirada: "ninguna",
        activador: "Cuando renuncies al anillo voluntariamente, entrégaselo a la siguiente Hermana. Eres inmune al trauma hasta que esa Hermana pase de nuevo el anillo.",
        descripcion: "<p>Cede voluntariamente el control sobre el cuerpo de la Novia a otra Hermana para protegerte del sufrimiento hasta el siguiente relevo del anillo.</p>",
        opciones: [],
        resultado10: "",
        resultado79: "",
        resultado6: "",
        acciones: { pasarAnillo: false, marcarTrauma: false, curarTrauma: false, proponerVerdad: false, renunciarAnillo: true },
      },
    },
    {
      name: "Escapar",
      type: "movimiento",
      img: "systems/barbazul/assets/medallions/salida.webp",
      system: {
        categoria: "salida",
        tirada: "ninguna",
        activador: "Cuando intentes escapar sin proponer una verdad, la Guardesa te ofrecerá un trato difícil o una fea elección. Si pagas el precio, escapas.",
        descripcion: "<p>Abandona la habitación sin obtener ninguna prenda. Necesitas una oportunidad o circunstancia que te lo permita. Después, pasa el anillo a otra Hermana.</p>",
        opciones: [],
        resultado10: "",
        resultado79: "",
        resultado6: "",
        acciones: { pasarAnillo: true, marcarTrauma: false, curarTrauma: false, proponerVerdad: false, renunciarAnillo: false },
      },
    },
    {
      name: "Proponer una Verdad",
      type: "movimiento",
      img: "systems/barbazul/assets/medallions/salida.webp",
      system: {
        categoria: "salida",
        tirada: "ninguna",
        activador: "Cuando propongas una verdad sobre una habitación, explica qué crees que sucedió en la habitación, a quién y por qué. A continuación, describe la prenda que tomas para respaldar tu interpretación de lo allí sucedido y pon una cruz en el marcador correspondiente.",
        descripcion: "<p>Solo la Hermana con el anillo puede proponer una verdad para salir de la habitación. Tras hacerlo, pasa el anillo a otra Hermana.</p>",
        opciones: [
          "Prenda de Fidelidad: estás más cerca de demostrar que hiciste bien en depositar tu confianza en tu esposo; cúrate un trauma.",
          "Prenda de Deslealtad: estás más cerca de demostrar que tus terribles sospechas sobre tu esposo son ciertas; márcate un trauma.",
        ],
        resultado10: "",
        resultado79: "",
        resultado6: "",
        acciones: { pasarAnillo: true, marcarTrauma: false, curarTrauma: false, proponerVerdad: true, renunciarAnillo: false },
      },
    },
  ],
};
