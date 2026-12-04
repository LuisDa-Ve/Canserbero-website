/* =============================================================
   MusicModel.js — MODELO (patrón MVC)
   ------------------------------------------------------------
   RESPONSABILIDAD ÚNICA: poseer el ESTADO de la aplicación y los
   DATOS estructurados, más las operaciones puras sobre ellos.

   · No conoce el DOM ni los eventos  → eso es de la Vista.
   · No decide qué hace el usuario   → eso es del Controlador.
   · Persiste los favoritos en localStorage.

   Los datos (discografía, frases, biografía) fueron verificados
   con fuentes públicas: Wikipedia ES/EN, Spotify, AllMusic y
   prensa especializada.
   ============================================================= */

/* ------------------------------------------------------------
   DATOS ESTÁTICOS — Discografía esencial
   ------------------------------------------------------------ */

/** Catálogo de álbumes/filtros disponibles. */
export const ALBUMS = {
  vida: {
    id: "vida",
    label: "Vida",
    year: 2010,
    released: "14 de julio de 2010",
    tracks: 17,
    tagline: "El retrato de una generación que confunde felicidad con posesión.",
    cover: "linear-gradient(140deg, #123524 0%, #0a1a12 55%, #c8a02e 175%)",
    image: "img/cover-vida.jpg",
    initials: "V",
  },
  muerte: {
    id: "muerte",
    label: "Muerte",
    year: 2012,
    released: "22 de marzo de 2012",
    tracks: 14,
    tagline: "La contraparte oscura: violencia, finitud y conciencia social.",
    cover: "linear-gradient(140deg, #2c0a10 0%, #140507 55%, #ff2d43 175%)",
    image: "img/cover-muerte.jpg",
    initials: "M",
  },
  guia: {
    id: "guia",
    label: "Guía para la Acción",
    year: 2007,
    released: "31 de diciembre de 2007",
    tracks: 16,
    tagline: "Su ópera prima: rima cruda, humor y denuncia desde el barrio.",
    cover: "linear-gradient(140deg, #2a1c05 0%, #120c03 55%, #e0a92c 175%)",
    image: "img/cover-guia.jpg",
    initials: "G",
  },
  colabs: {
    id: "colabs",
    label: "Colaboraciones / Sencillos",
    year: null,
    released: "2011 — 2022",
    tracks: null,
    tagline: "Dúos, EP, sencillos y remezclas que ampliaron su universo sonoro.",
    cover: "linear-gradient(140deg, #101a3a 0%, #08080f 55%, #4b5fd6 175%)",
    image: "img/Fondo_cancion_sin_album.webp",
    initials: "C",
  },
};

/**
 * Tracklist seleccionado.
 * `highlight` contiene SOLO fragmentos breves citados con fines de
 * análisis; `idea` y `context` son redacción propia de este sitio.
 */
const TRACKS = [
  /* ------------------------- VIDA (2010) ------------------------- */
  {
    id: "vida-y-la-felicidad-que",
    title: "¿Y la Felicidad Qué?",
    album: "vida",
    year: 2010,
    duration: 296,
    idea:
      "Desmonta la idea de que la felicidad se compra: la vida es un parpadeo y la meta es ser feliz.",
    context:
      "Es el corazón filosófico de 'Vida' y la fuente del famoso estribillo 'All we need is love, all we need is hope'. Canserbero enumera gestos cotidianos —pelear en una cola, ignorar a quien te aconseja, trabajar sin descanso— para mostrar cómo confundimos el bienestar con el estatus. Su conclusión es casi estoica: al morir solo llevamos lo que disfrutamos, así que el tiempo presente vale más que cualquier acumulación.",
    highlight: [
      "La vida es un parpadeo,",
      "donde la meta es ser feliz,",
      "al menos así yo lo veo.",
      "All we need is love. All we need is hope.",
    ],
    tags: ["felicidad", "carpe diem", "crítica social"],
  },
  {
    id: "vida-aceptas",
    title: "¿Aceptas?",
    album: "vida",
    year: 2010,
    duration: 234,
    idea:
      "Una convocatoria directa: ¿aceptas cambiar la sociedad o sigues mirando hacia otro lado?",
    context:
      "Funciona como manifiesto de acción dentro del disco. No se conforma con denunciar la desigualdad, sino que exige compromiso del oyente. Su verso más citado ataca una contradicción estructural: educar mal a los pobres no es una solución, es perpetuar el problema. Aquí se ve su lado activista, el mismo que lo llevaría a sumarse a la organización 24-0 por la no violencia.",
    highlight: [
      "No es una solución",
      "dar educación a los pobres",
      "si les das una pobre educación.",
    ],
    tags: ["educación", "activismo", "compromiso"],
  },
  {
    id: "vida-hace-falta-sonar",
    title: "Hace Falta Soñar",
    album: "vida",
    year: 2010,
    duration: 364,
    idea:
      "Defiende la imaginación como resistencia en un país que empuja al cinismo.",
    context:
      "Uno de los temas más largos y expansivos de 'Vida'. Frente a un entorno de violencia y precariedad, Canserbero sostiene que abandonar los sueños es la primera derrota. Musicalmente explora el lado más jazzero yorgánico de su rap, con Kpú construyendo instrumentales que respiran. Es el contrapunto optimista que evita que el disco caiga en la resignación.",
    highlight: [],
    tags: ["esperanza", "resistencia", "juventud"],
  },
  {
    id: "vida-pensando-en-ti",
    title: "Pensando en Ti",
    album: "vida",
    year: 2010,
    duration: 244,
    idea:
      "La carta de amor más honesta de su catálogo: deseo, ausencia y vulnerabilidad.",
    context:
      "Sencillo oficial de 'Vida' y su único videoclip del álbum. Aquí el 'poeta de la muerte' se muestra íntimo y frágil, lejos de la rabia social. Fue clave para que el público percibiera su versatilidad: podía hablar de la Venezuela en crisis y, al mismo tiempo, escribir sobre el deseo con delicadeza. La versión acústica posterior se volvió un clásico en vivo.",
    highlight: [],
    tags: ["amor", "intimidad", "sencillo"],
  },
  {
    id: "vida-perdiendo-la-fe",
    title: "Perdiendo la Fe",
    album: "vida",
    year: 2010,
    duration: 266,
    idea:
      "Retrata el desgaste espiritual de una generación que deja de creer en todo.",
    context:
      "Una de las piezas más melancólicas del disco. Canserbero observa cómo la desilusión se vuelve costumbre —en la política, en los afectos, en uno mismo— y advierte que perder la fe no es madurez, es amputación. El tema dialoga directamente con '¿Aceptas?': si éste convoca a la acción, éste describe el estado previo de quien ya no se atreve a intentar nada.",
    highlight: [],
    tags: ["desilusión", "fe", "melancolía"],
  },
  {
    id: "vida-ley-del-hielo",
    title: "Ley de Hielo",
    album: "vida",
    year: 2010,
    duration: 212,
    idea:
      "Sobre la frialdad emocional que nos imponemos para sobrevivir en la calle.",
    context:
      "El título resume la tesis: en el barrio, mostrar sensibilidad se percibe como debilidad, así que se instala una 'ley de hielo'. Es una crítica a la dureza aprendida, a cómo la supervivencia emocional termina anulando la ternura. Encaja con su recurrente obsesión por separar lo que parecemos de lo que realmente somos.",
    highlight: [],
    tags: ["emociones", "barrio", "desconexión"],
  },
  {
    id: "vida-vida",
    title: "Vida",
    album: "vida",
    year: 2010,
    duration: 176,
    idea: "La pieza homónima: un grito breve y contundente por seguir existiendo.",
    context:
      "Tema central y declaración de principios del álbum. En menos de tres minutos condensa la pregunta que recorre todo el disco: ¿qué justifica estar vivo? Sirve de puente entre la esperanza de 'Hace Falta Soñar' y la crudeza que llegará dos años después en 'Muerte'.",
    highlight: [],
    tags: ["existencia", "tema central", "declaración"],
  },

  /* ------------------------ MUERTE (2012) ------------------------ */
  {
    id: "muerte-cest-la-mort",
    title: "C'est La Mort",
    album: "muerte",
    year: 2012,
    duration: 459,
    idea:
      "Apertura homónima: la muerte como interlocutora que ya ganó la partida.",
    context:
      "Con más de siete minutos, es la puerta de entrada al álbum más oscuro de su carrera. El título en francés le da un tono teatral y europeo, alejado del rap convencional. Aquí establece la premisa del disco: la muerte no es un tema aterrador sino una certeza con la que hay que negociar. Fue publicado como sencillo en diciembre de 2012.",
    highlight: [],
    tags: ["muerte", "apertura", "filosofía"],
  },
  {
    id: "muerte-es-epico",
    title: "Es Épico",
    album: "muerte",
    year: 2012,
    duration: 362,
    idea:
      "Su himno internacional: la batalla interior convertida en espectáculo trágico.",
    context:
      "El tema que lo dio a conocer fuera de Venezuela y un referente del rap en español. Construye una escena donde la vida es una contienda que el oyente preside desde el palco. Su influencia rockera —Hendrix, Sabbath, Pink Floyd— se hace más evidente aquí que en cualquier otro corte. La revista Rolling Stone lo situó, años después, como el mejor rapero en español de todos los tiempos.",
    highlight: [],
    tags: ["himno", "rock", "reconocimiento"],
  },
  {
    id: "muerte-en-el-valle-de-las-sombras",
    title: "En el Valle de las Sombras",
    album: "muerte",
    year: 2012,
    duration: 340,
    idea:
      "Recorre el lugar donde la violencia y el miedo se vuelven paisaje cotidiano.",
    context:
      "Uno de los cortes más citados por la crítica. El 'valle' remite tanto a la geografía de los barrios venezolanos como a un estado del alma. Canserbero describe una sociedad donde el crimen dejó de ser noticia para convertirse en clima. Musicalmente es de los más tensos del álbum, con producción de Kpú que abusa de los graves y las pausas incómodas.",
    highlight: [],
    tags: ["violencia", "Venezuela", "paisaje urbano"],
  },
  {
    id: "muerte-mundo-de-piedra",
    title: "Mundo de Piedra",
    album: "muerte",
    year: 2012,
    duration: 284,
    idea:
      "Una ciudad hecha de hormigón donde la indiferencia es el material de construcción.",
    context:
      "Sencillo oficial de 'Muerte' (mayo de 2013) y pieza clave del ciclo promocional. El título evoca la rigidez de un entorno que no cede: calles duras, respuestas duras, afectos duros. Encaja con su tesis de que la sociedad fabrica su propia hostilidad y luego se asombra de ella.",
    highlight: [],
    tags: ["ciudad", "indiferencia", "sencillo"],
  },
  {
    id: "muerte-llovia",
    title: "Llovía",
    album: "muerte",
    year: 2012,
    duration: 292,
    idea:
      "La lluvia como metáfora de todo lo que cae sin que nadie lo evite.",
    context:
      "Producido junto a Primobeatz, destaca por su atmósfera melancólica y su ritmo pausado. El gerundio 'llovía' sitúa la acción en un pasado que se repite: no es un evento, es una condición. Suele leerse como una reflexión sobre la pérdida y sobre cómo aprendemos a mojarnos sin buscar refugio.",
    highlight: [],
    tags: ["melancolía", "pérdida", "Primobeatz"],
  },
  {
    id: "muerte-jeremias-17-5",
    title: "Jeremías 17-5",
    album: "muerte",
    year: 2012,
    duration: 318,
    idea:
      "Traición, fe y desconfianza: el versículo bíblico como sentencia moral.",
    context:
      "El título cita un pasaje sobre quien confía en el hombre y no en una fuerza superior. Canserbero lo usa para hablar del 'traidor de frente', esa persona cercana que te miente mientras te sirve la cena. Es uno de los temas más complejos del álbum y fue elegido para videoclip oficial. Su lenguaje religioso no es devoción, sino arsenal simbólico.",
    highlight: [
      "El más traidor puede que lo tengas de frente,",
      "bebiendo tus frías o compartiendo tu cena caliente.",
      "Ojalá se ahoguen los que siempre mienten.",
    ],
    tags: ["traición", "religión", "confianza"],
  },
  {
    id: "muerte-el-primer-trago",
    title: "El Primer Trago",
    album: "muerte",
    year: 2012,
    duration: 382,
    idea:
      "La muerte juega al ajedrez y da ventaja: una vida completa antes de la partida.",
    context:
      "Pieza central del disco y una de sus metáforas más brillantes. La muerte es tan segura de ganar que regala una partida de ventaja: la vida misma. El alcohol funciona como preludio de la rendición, ese instante en que aceptas el resultado antes de que termine. Es probablemente la mejor síntesis de su pensamiento sobre la finitud.",
    highlight: [
      "Al fin y al cabo,",
      "la muerte va tan segura de ganar",
      "que de ventaja te da una vida.",
    ],
    tags: ["muerte", "destino", "metáfora"],
  },
  {
    id: "muerte-de-mi-muerte",
    title: "De Mi Muerte",
    album: "muerte",
    year: 2012,
    duration: 221,
    idea:
      "Canta su propio final como si fuera una ceremonia de iniciación.",
    context:
      "El tema que más se cita al recordarlo, por lo profético que resultó ser. La letra convierte la muerte en un secreto de la vida que se transmite generación tras generación. Su estrofa final —cantar, bailar y amar sin miedo— se ha convertido en epitafio cultural de toda una generación de rap en español.",
    highlight: [
      "Debes cantar como si nadie te estuviese escuchando.",
      "Debes bailar como si nadie te estuviese observando.",
      "Debes amar sin miedo a ser traicionado.",
    ],
    tags: ["legado", "amor", "profecía"],
  },
  {
    id: "muerte-ser-vero",
    title: "Ser Vero",
    album: "muerte",
    year: 2012,
    duration: 218,
    idea:
      "La autenticidad como único código posible: ser verdadero o no ser nada.",
    context:
      "'Vero' es uno de sus apodos y aquí lo convierte en programa. Frente a un rap cada vez más calculado, reivindica la coherencia entre lo que se dice y lo que se vive. El tema funciona como respuesta anticipada a quienes lo acusarían de exagerar o de poseer una imagen.",
    highlight: [],
    tags: ["autenticidad", "coherencia", "apodo"],
  },

  /* --------------- GUÍA PARA LA ACCIÓN (2007) ------------------ */
  {
    id: "guia-guia-para-la-accion",
    title: "Guía para la Acción",
    album: "guia",
    year: 2007,
    duration: 243,
    idea:
      "El título convertido en método: no un dogma, sino una orden para dejar de mirar.",
    context:
      "Canción que da nombre al trabajo con el que circuló por internet a finales de 2007, cuando aún era material inédito para la escena. Aquí Canserbero se presenta sin aparatos: la 'guía' no enseña fórmulas, empuja a actuar. Es el punto de partida de su discurso posterior, donde la conciencia social y la responsabilidad individual aparecen por primera vez juntas.",
    highlight: [],
    tags: ["ópera prima", "manifiesto", "2007"],
  },
  {
    id: "guia-canbiate",
    title: "CANbiate",
    album: "guia",
    year: 2007,
    duration: 232,
    idea:
      "Un juego de palabras con 'cambiate': transformar el entorno empieza por transformarse a uno mismo.",
    context:
      "La grafía esconde el prefijo 'CAN' de su nombre artístico dentro de una orden directa. Sobre una base dura y un estribillo pegajoso, desarrolla una idea que volvería una y otra vez en su obra: la denuncia sin cambio personal es ruido. Fue una de las primeras canciones que la escena empezó a cantar en vivo con él.",
    highlight: [],
    tags: ["transformación", "identidad", "2007"],
  },
  {
    id: "guia-cancion-de-la-prision",
    title: "CANción de la Prisión",
    album: "guia",
    year: 2007,
    duration: 273,
    idea:
      "Crónica carcelaria venezolana: hacinamiento, abuso y una justicia que convierte la espera en castigo.",
    context:
      "Una de sus piezas denuncia más tempranas. Mira la prisión desde dentro de la sociedad que la sostiene y evita el morbo: describe el deterioro cotidiano y la indiferencia que lo normaliza. El tema anticipa la línea activista que recorrería todo su catálogo y explica por qué se le sigue leyendo como voz de denuncia.",
    highlight: [],
    tags: ["prisión", "denuncia", "justicia"],
  },

  /* --------------- COLABORACIONES / SENCILLOS ------------------- */
  {
    id: "colab-quererer-querernos",
    title: "Querer Querernos",
    album: "colabs",
    year: 2011,
    duration: 240,
    idea:
      "La sencillez como lujo: dos personas intentando quererse sin artificios.",
    context:
      "Sencillo de 2011 publicado entre 'Vida' y 'Muerte'. Su versión acústica se volvió un fenómeno de fandom y demostró que su voz sostenida, sin base pesada, era suficiente para sostener una canción. Marca el punto en que Canserbero entendió que la vulnerabilidad también era una forma de fuerza.",
    highlight: [],
    tags: ["amor", "acústico", "sencillo"],
  },
  {
    id: "colab-stop",
    title: "Stop",
    album: "colabs",
    year: 2013,
    duration: 252,
    idea:
      "Denuncia la extorsión policial sin adornos: el uniforme como disfraz del delincuente.",
    context:
      "Del álbum colaborativo 'Apa y Can' (2013) junto a Apache. Es su pieza activista más directa: describe la violencia institucional que cualquier venezolano reconoce al instante. Él mismo resumió la canción con una frase que se hizo célebre: basta con vivir en el país para entender el video.",
    highlight: [
      "Basta con vivir en el país",
      "para entender el video.",
    ],
    tags: ["activismo", "policía", "Apache"],
  },
  {
    id: "colab-give-me-5",
    title: "Buenas Noches",
    album: "colabs",
    year: 2014,
    duration: 225,
    idea:
      "Colaboración con Nico JP: química entre dos generaciones del rap venezolano.",
    context:
      "Del EP 'Give Me 5', grabado con Nico JP en 2014, un año de giras intensas por Latinoamérica y España. Muestra su capacidad de adaptarse a otras firmas sin perder su sello: rimas densas, referencias culturales y una entrega siempre en el filo. La pieza da título al trabajo conjunto.",
    highlight: [],
    tags: ["Nico JP", "EP", "colaboración"],
  },
  {
    id: "colab-stupid-love-story",
    title: "Stupid Love Story",
    album: "colabs",
    year: 2014,
    duration: 210,
    idea:
      "El amor como historia absurda: sabe que termina mal y aun así la escribe.",
    context:
      "Sencillo de 2014 que conecta con su vena más romántica en inglés. El título asume la ironía: llamar 'tonta' a la propia historia de amor es aceptar que la racionalidad nunca alcanza para explicar lo que sentimos. Cierra un ciclo donde el deseo y la lucidez conviven sin reconciliarse.",
    highlight: [],
    tags: ["amor", "sencillo", "inglés"],
  },
  {
    id: "colab-de-la-vida-como-pelicula",
    title: "De la Vida Como Película, Tragedia, Comedia y Ficción",
    album: "colabs",
    year: 2011,
    duration: 481,
    idea:
      "Ocho minutos que tratan la existencia como un género imposible: drama, risa y mentira a la vez.",
    context:
      "Sencillo publicado en 2011 entre 'Vida' y 'Muerte', en pleno ascenso de su fama. El título resume su visión del mundo: la vida se vive como relato y cada uno edita su propia versión. Es una de sus canciones más vistas en YouTube y la que más veces ha encontrado en versiones con letra hechas por fans.",
    highlight: [],
    tags: ["existencialismo", "sencillo", "cine"],
  },
  {
    id: "colab-real-slim-shady-remix",
    title: "Eminem (feat. Canserbero) — The Real Slim Shady (Remix)",
    album: "colabs",
    year: 2022,
    duration: 410,
    idea:
      "El montaje soñado por los fans: la técnica de Canserbero encajada en el clásico de Eminem.",
    context:
      "No es una colaboración oficial: es una mezcla hecha por aficionados y publicada en 2022 por el creador Leo_Frixi, que acumuló más de diez millones de reproducciones. Funciona porque ambos comparten velocidad de dicción y sentido del humor. Se incluye aquí como homenaje popular, no como parte de su discografía.",
    highlight: [],
    tags: ["remix", "fans", "Eminem"],
    image: "img/Fondo_cancion_xEminem.webp",
  },
  {
    id: "colab-improvisacion-vehiculo",
    title: "Can - Improvisando",
    album: "colabs",
    year: 2011,
    duration: 300,
    idea:
      "Tirone rapeando de forma improvisada en un vehículo con sus amigos cercanos.",
    context:
      "Registro casero de Canserbero improvisando sobre una base, rodeado de sus amigos más cercanos dentro de un vehículo. Muestra su faceta más espontánea y sin filtros, lejos de la estructura de estudio.",
    highlight: [],
    tags: ["improvisación", "freestyle", "sencillo"],
  },
];

/* ------------------------------------------------------------
   IDs DE VÍDEO EN YOUTUBE
   ------------------------------------------------------------
   Casi todos provienen de los canales oficiales "CanserberoVEVO"
   y "El Canserbero"; la única excepción es la mezcla de fans
   The Real Slim Shady (Remix), publicada por Leo_Frixi.
   Cada ID fue contrastado uno a uno con la API oEmbed de YouTube,
   que devuelve título y autor del vídeo.

   Si un ID faltara o YouTube lo retirara, la reproducción cae de
   forma elegante a la simulación (ver MusicController._tick).
   ------------------------------------------------------------ */
const VIDEO_IDS = {
  /* Guía para la Acción (2007) */
  "guia-guia-para-la-accion": "wuIA90RoBjE",
  "guia-canbiate": "jFMLCkmydQs",
  "guia-cancion-de-la-prision": "PNmGNsKH1DA",

  /* Vida (2010) */
  "vida-y-la-felicidad-que": "FcBl--aRekw",
  "vida-aceptas": "mP7huH_oKpc",
  "vida-hace-falta-sonar": "m3iqJHi4Hr8",
  "vida-pensando-en-ti": "dwucZ5Kpuww",
  "vida-perdiendo-la-fe": "QJ4amXn6h78",
  "vida-ley-del-hielo": "edpjNyVFpu4",
  "vida-vida": "PQQoYzvPD_Q",

  /* Muerte (2012) */
  "muerte-cest-la-mort": "XjA7tvuqXG4",
  "muerte-es-epico": "sq6oc066w14",
  "muerte-en-el-valle-de-las-sombras": "A3n22AyIqTE",
  "muerte-mundo-de-piedra": "kLFYQaqk3L8",
  "muerte-llovia": "OhOXkBqCvY0",
  "muerte-jeremias-17-5": "a9jxNusr0tE",
  "muerte-el-primer-trago": "Dq_BCwAZSXM",
  "muerte-de-mi-muerte": "IizayAsA70Q",
  "muerte-ser-vero": "Ooo42H8Sh3E",

  /* Colaboraciones / Sencillos */
  "colab-quererer-querernos": "8cKvvmPwgP4",
  "colab-stop": "Y1A0DXACAfI",
  "colab-give-me-5": "e-5JAgSiko4",
  "colab-stupid-love-story": "wmef2TEPGgo",
  "colab-de-la-vida-como-pelicula": "QHYHeJHIRRc",
  "colab-real-slim-shady-remix": "dHhzYOwCILc",
  "colab-improvisacion-vehiculo": "VDBN0xHD1Uc",
};

/* ------------------------------------------------------------
   ARCHIVOS DE AUDIO LOCALES (carpeta /covers)
   ------------------------------------------------------------ */
const AUDIO_URLS = {
  "vida-y-la-felicidad-que": "covers/Y La Felicidad Qué   Cancerbero.m4a",
  "vida-aceptas": "covers/Aceptas.m4a",
  "vida-hace-falta-sonar": "covers/Hace Falta Soñar   Canserbero.m4a",
  "vida-pensando-en-ti": "covers/Pensando en Ti   Canserbero.m4a",
  "vida-perdiendo-la-fe": "covers/Perdiendo la Fe   Canserbero.m4a",
  "vida-ley-del-hielo": "covers/Ley del Hielo   Canserbero.m4a",
  "vida-vida": "covers/Vida   Canserbero.m4a",
  "muerte-cest-la-mort": "covers/C est La Mort   Canserbero.m4a",
  "muerte-es-epico": "covers/Es Épico   El Canserbero.m4a",
  "muerte-en-el-valle-de-las-sombras": "covers/En El Valle De Las Sombras   Cancerbero.m4a",
  "muerte-mundo-de-piedra": "covers/Mundo de Piedra   Canserbero.m4a",
  "muerte-llovia": "covers/Llovía   Canserbero.m4a",
  "muerte-jeremias-17-5": "covers/Jeremias 17-5   Canserbero.m4a",
  "muerte-el-primer-trago": "covers/El Primer Trago   Canserbero.m4a",
  "muerte-de-mi-muerte": "covers/De Mi Muerte   Canserbero.m4a",
  "muerte-ser-vero": "covers/Ser Vero   Canserbero.m4a",
  "guia-guia-para-la-accion": "covers/Guía Para la Acción   Canserbero.m4a",
  "guia-canbiate": "covers/Canbiate.m4a",
  "guia-cancion-de-la-prision": "covers/Canción de la Prisión.m4a",
  "colab-quererer-querernos": "covers/Querer Querernos.m4a",
  "colab-stop": "covers/Stop [Apa y Can]   Canserbero.m4a",
  "colab-give-me-5": "covers/Buenas Noches.m4a",
  "colab-stupid-love-story": "covers/Stupid Love Story   Canserbero   Apache.m4a",
  "colab-de-la-vida-como-pelicula":
    "covers/De_la_Vida_Como_Pelicula,_Tragedia,_Comedia_y_Ficcion_Canserbe.m4a",
  "colab-real-slim-shady-remix": "covers/The Real Slim Shady (Remix).m4a",
  "colab-improvisacion-vehiculo": "covers/Canserbero-Improvisando.m4a",
};

// Enlaza cada pista con sus recursos locales y metadatos de vídeo.
TRACKS.forEach((track) => {
  track.videoId = VIDEO_IDS[track.id] ?? null;
  track.audioUrl = AUDIO_URLS[track.id] ?? null;
});

/* ------------------------------------------------------------
   DATOS ESTÁTICOS — Oráculo Lírico
   Cada entrada declara su procedencia: letra, epitafio o
   declaraciones públicas verificadas.
   ------------------------------------------------------------ */
const QUOTES = [
  {
    text: "All we need is love. All we need is hope.",
    source: "Estribillo · «¿Y la Felicidad Qué?» (Vida, 2010)",
  },
  {
    text: "All we need is love.",
    source: "Tatuaje en su brazo izquierdo",
  },
  {
    text: "Ni más ni menos.",
    source: "Epitafio en su tumba · Cementerio Metropolitano de Maracay",
  },
  {
    text: "Debes cantar como si nadie te estuviese escuchando.",
    source: "Letra · «De Mi Muerte» (Muerte, 2012)",
  },
  {
    text: "Debes amar sin miedo a ser traicionado.",
    source: "Letra · «De Mi Muerte» (Muerte, 2012)",
  },
  {
    text: "La vida es un parpadeo donde la meta es ser feliz.",
    source: "Letra · «¿Y la Felicidad Qué?» (Vida, 2010)",
  },
  {
    text: "Esta vida es un ratico, sí… ¡aprovéchala, vívela!",
    source: "Letra · «¿Y la Felicidad Qué?» (Vida, 2010)",
  },
  {
    text: "Al fin y al cabo, la muerte va tan segura de ganar que de ventaja te da una vida.",
    source: "Letra · «El Primer Trago» (Muerte, 2012)",
  },
  {
    text: "El más traidor puede que lo tengas de frente.",
    source: "Letra · «Jeremías 17-5» (Muerte, 2012)",
  },
  {
    text: "Basta con vivir en el país para entender el video.",
    source: "Declaración sobre «Stop» (Apa y Can, 2013)",
  },
  {
    text: "Aunque pienses diferente, nunca se mata a la gente.",
    source: "Declaración por el Día Internacional de la No Violencia (2013)",
  },
  {
    text: "No es una solución dar educación a los pobres si les das una pobre educación.",
    source: "Letra · «¿Aceptas?» (Vida, 2010)",
  },
];

/* ------------------------------------------------------------
   DATOS ESTÁTICOS — Línea de tiempo / Legado
   ------------------------------------------------------------ */
const TIMELINE = [
  {
    year: "1988",
    title: "Nace Tirone José González Orama",
    text: "El 11 de marzo nace en Caracas. A los cuatro años su familia se traslada al barrio Las Ánimas de La Pica, en Aragua, donde crecería.",
    badge: "Origen",
  },
  {
    year: "1997",
    title: "La pérdida que define su voz",
    text: "Muere su madre de un ataque al corazón cuando él tiene nueve años. Poco después, el asesinato de su hermano mayor lo inclina hacia un rap más consciente y oscuro.",
    badge: "Infancia",
  },
  {
    year: "1999",
    title: "Primeros pasos en el freestyle",
    text: "A los 11 años empieza a improvisar sobre bases de reggaetón y hip hop. Conoce a Black Kamikaze y Afromak, con quienes forma Códigos de Barrio.",
    badge: "Inicio",
  },
  {
    year: "2004",
    title: "El Techo y Lil Supa",
    text: "Conoce a Lil Supa en los estudios El Techo de Gbec. Se forma el colectivo Bas.y.Co, semilla de lo que años después sería la escena de Maracay.",
    badge: "Colectivo",
  },
  {
    year: "2008",
    title: "Can+Zoo Índigos",
    text: "Debuta junto a Lil Supa con este álbum que alcanzaría estatus de culto en el underground. Ese mismo año publica «Guía para la Acción».",
    badge: "Debut",
  },
  {
    year: "2010",
    title: "Vida: el álbum que lo consagra",
    text: "El 14 de julio publica su primer álbum de solista con VinilH Records, producido por Kpú. Obtiene certificación de oro y el Premio Dixtorxión al mejor artista hip hop.",
    badge: "Álbum",
  },
  {
    year: "2012",
    title: "Muerte: la obra maestra",
    text: "El 22 de marzo sale su segundo álbum: 14 temas sobre muerte, violencia y desamor. Distribuido gratis en su web, superó las 300.000 descargas.",
    badge: "Álbum",
  },
  {
    year: "2013",
    title: "Apa y Can y su activismo",
    text: "Edita el disco junto a Apache, gira por España y colabora con Mala Rodríguez, Rapsusklei y Aniki. Se suma a la ONG 24-0 por el respeto a la vida.",
    badge: "Colaboración",
  },
  {
    year: "2014",
    title: "Give Me 5 y giras continentales",
    text: "Publica el EP con Nico JP y recorre Latinoamérica y España. En diciembre visita Argentina, una de sus últimas apariciones públicas.",
    badge: "EP",
  },
  {
    year: "2015",
    title: "Fallece en Maracay",
    text: "El 19 de enero es hallado junto al bajista Carlos Molnar. Tenía 26 años. Queda sepultado con el epitafio «Ni más ni menos».",
    badge: "Legado",
  },
  {
    year: "2023",
    title: "Se reabre el caso",
    text: "La Fiscalía, liderada por Tarek William Saab, descarta la hipótesis de suicidio. Natalia Améstica confiesa los hechos; Rolling Stone lo sitúa como el mejor rapero en español de todos los tiempos.",
    badge: "Reivindicación",
  },
  {
    year: "2026",
    title: "Día Nacional del Rap",
    text: "El 11 de marzo, fecha de su nacimiento, es declarado Día Nacional del Rap en Venezuela en su honor.",
    badge: "Homenaje",
  },
];

/* ------------------------------------------------------------
   Clave de persistencia
   ------------------------------------------------------------ */
const FAVORITES_KEY = "canserbero:favoritos:v1";

/** Filtros disponibles (etiquetas exactas pedidas en el brief). */
export const FILTERS = [
  { id: "todos", label: "Todos" },
  { id: "vida", label: "Vida (2010)" },
  { id: "muerte", label: "Muerte (2012)" },
  { id: "guia", label: "Guía (2007)" },
  { id: "colabs", label: "Colaboraciones / Sencillos" },
  { id: "favoritos", label: "Favoritos" },
];

/* =============================================================
   CLASE MODELO
   ============================================================= */
export class MusicModel {
  constructor() {
    /** Estado reactivo de la aplicación (fuente única de verdad). */
    this.state = {
      query: "",
      filter: "todos",
      currentTrackId: null,
      isPlaying: false,
      progress: 0, // segundos transcurridos
      duration: 0, // duración real (la confirma el reproductor al cargar)
      volume: 0.8, // 0..1
      highlightIndex: -1, // índice de verso sincronizado en el modal
      modalOpen: false,
      modalTrackId: null, // canción mostrada en el modal (independiente del reproductor)
    };

    /** Favoritos persistidos en localStorage. */
    this.favorites = this._loadFavorites();

    /** Índice de la última frase mostrada (evita repetir). */
    this._lastQuoteIndex = -1;
  }

  /* ------------------- ACCESO A DATOS ------------------- */

  /** Devuelve todas las canciones crudas. */
  getAllTracks() {
    return TRACKS;
  }

  /** Devuelve los metadatos de un álbum. */
  getAlbum(albumId) {
    return ALBUMS[albumId] ?? null;
  }

  /** Devuelve TODO el catálogo de álbumes (para pintar portadas). */
  getAllAlbums() {
    return ALBUMS;
  }

  /** Devuelve el track completo a partir de su id. */
  getTrackById(id) {
    return TRACKS.find((t) => t.id === id) ?? null;
  }

  /** Devuelve las frases del oráculo. */
  getQuotes() {
    return QUOTES;
  }

  /** Devuelve la biografía cronológica. */
  getTimeline() {
    return TIMELINE;
  }

  /** Devuelve los filtros con su etiqueta. */
  getFilters() {
    return FILTERS;
  }

  /**
   * Número de canciones que cumple un filtro (para el chip "Todos" etc.).
   * Se usa sólo para pintar contadores en la Vista.
   */
  countByFilter(filterId) {
    switch (filterId) {
      case "todos":
        return TRACKS.length;
      case "favoritos":
        return this.favorites.size;
      default:
        return TRACKS.filter((t) => t.album === filterId).length;
    }
  }

  /* ---------------- FILTRO + BÚSQUEDA COMBINADOS --------------- */

  /**
   * Aplica el filtro activo Y la búsqueda en tiempo real.
   * Es una operación pura: recibe el estado y devuelve datos.
   *
   * @returns {Array} lista de tracks que cumplen ambos criterios
   */
  getVisibleTracks() {
    const { filter, query } = this.state;
    const q = query.trim().toLowerCase();

    return TRACKS.filter((track) => {
      // 1) Filtro por álbum / favoritos
      const passesFilter =
        filter === "todos" ||
        (filter === "favoritos" ? this.favorites.has(track.id) : track.album === filter);

      if (!passesFilter) return false;

      // 2) Búsqueda por título, álbum, idea, contexto o etiquetas
      if (!q) return true;

      const haystack = [
        track.title,
        ALBUMS[track.album]?.label ?? "",
        track.idea,
        track.context,
        ...track.tags,
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(q);
    });
  }

  /* ------------------------- ESTADO ------------------------- */

  /** Establece la búsqueda en tiempo real. */
  setQuery(query) {
    this.state.query = query ?? "";
    return this.getVisibleTracks();
  }

  /** Establece el filtro activo. */
  setFilter(filterId) {
    const valid = FILTERS.some((f) => f.id === filterId);
    this.state.filter = valid ? filterId : "todos";
    return this.getVisibleTracks();
  }

  /** Selecciona una canción como actual. */
  setCurrentTrack(trackId) {
    const track = this.getTrackById(trackId);
    if (!track) return null;

    this.state.currentTrackId = track.id;
    this.state.progress = 0;
    this.state.duration = track.duration; // valor provisional
    this.state.highlightIndex = -1;
    return track;
  }

  /** Canción actual (o null si aún no se ha elegido). */
  getCurrentTrack() {
    return this.state.currentTrackId
      ? this.getTrackById(this.state.currentTrackId)
      : null;
  }

  /**
   * Canción anterior/siguiente dentro de la lista visible.
   * Si la actual quedó fuera del filtro, se reinicia en el extremo.
   */
  getAdjacentTrack(direction) {
    const visible = this.getVisibleTracks();
    if (!visible.length) return null;

    const currentIndex = visible.findIndex((t) => t.id === this.state.currentTrackId);

    if (currentIndex === -1) {
      return direction > 0 ? visible[0] : visible[visible.length - 1];
    }

    const nextIndex =
      (currentIndex + direction + visible.length) % visible.length;

    return visible[nextIndex];
  }

  /* ---------------------- REPRODUCCIÓN ---------------------- */

  /** Alterna reproducción (play / pause). */
  togglePlay() {
    // No permite reproducir si aún no hay canción seleccionada
    if (!this.state.currentTrackId) return false;
    this.state.isPlaying = !this.state.isPlaying;
    return this.state.isPlaying;
  }

  /** Fuerza un estado de reproducción concreto. */
  setPlaying(isPlaying) {
    this.state.isPlaying = Boolean(isPlaying) && Boolean(this.state.currentTrackId);
    return this.state.isPlaying;
  }

  /**
   * Avanza el reloj de reproducción.
   * @param {number} deltaSeconds tiempo transcurrido
   * @returns {boolean} true si la canción llegó al final
   */
  tick(deltaSeconds) {
    const track = this.getCurrentTrack();
    if (!track || !this.state.isPlaying) return false;

    // Duración real (YouTube) con reserva al dato estático del Modelo
    const duration = this.state.duration || track.duration;

    this.state.progress = Math.min(
      this.state.progress + deltaSeconds,
      duration
    );

    return this.state.progress >= duration;
  }

  /**
   * Guarda la duración real que informa el reproductor (YouTube)
   * para que barra, reloj y resaltado de versos usen segundos verdaderos.
   * @param {number} seconds duración en segundos
   */
  setDuration(seconds) {
    const s = Number(seconds);
    if (Number.isFinite(s) && s > 0) {
      this.state.duration = s;
    }
    return this.state.duration;
  }

  /** Posiciona el progreso (clic en la barra). */
  setProgress(seconds) {
    const track = this.getCurrentTrack();
    if (!track) return;
    const duration = this.state.duration || track.duration;
    this.state.progress = Math.max(0, Math.min(seconds, duration));
  }

  /** Ajusta el volumen (0..1). */
  setVolume(value) {
    const v = Number(value);
    this.state.volume = Number.isFinite(v) ? Math.max(0, Math.min(v, 1)) : 0.8;
    return this.state.volume;
  }

  /** Reinicia el progreso al cambiar de canción. */
  resetProgress() {
    this.state.progress = 0;
    this.state.highlightIndex = -1;
  }

  /**
   * Calcula qué verso debe resaltar según el progreso actual.
   * Sincroniza la "letra destacada" del modal con el reproductor:
   * sólo tiene sentido si el modal muestra la canción que suena.
   * @returns {number} índice del verso (-1 si no aplica)
   */
  computeHighlightIndex() {
    const { modalOpen, modalTrackId, currentTrackId, progress } = this.state;

    if (!modalOpen || modalTrackId !== currentTrackId) return -1;

    const track = this.getTrackById(modalTrackId);
    if (!track || !track.highlight.length) return -1;

    // Si el modal muestra la canción que suena, usa la duración real;
    // si es otra distinta, recurre al dato estático de la pista.
    const duration =
      modalTrackId === currentTrackId && this.state.duration
        ? this.state.duration
        : track.duration;

    const perVerse = duration / track.highlight.length;
    return Math.min(
      track.highlight.length - 1,
      Math.floor(progress / perVerse)
    );
  }

  /* -------------------- MODAL (estado) --------------------- */

  /** Guarda qué canción está mostrando el modal. */
  setModalTrack(trackId) {
    this.state.modalTrackId = this.getTrackById(trackId) ? trackId : null;
    this.state.highlightIndex = -1;
    return this.state.modalTrackId;
  }

  /** Canción mostrada en el modal. */
  getModalTrack() {
    return this.state.modalTrackId
      ? this.getTrackById(this.state.modalTrackId)
      : null;
  }

  /** Abre/cierra el modal guardando la bandera en el estado. */
  setModalOpen(isOpen) {
    this.state.modalOpen = Boolean(isOpen);
    if (!isOpen) {
      this.state.highlightIndex = -1;
      this.state.modalTrackId = null;
    }
    return this.state.modalOpen;
  }

  /* --------------------- FAVORITOS ------------------------- */

  /** ¿Es favorita la canción indicada? */
  isFavorite(trackId) {
    return this.favorites.has(trackId);
  }

  /**
   * Alterna el favorito y lo persiste en localStorage.
   * @returns {boolean} nuevo estado del favorito
   */
  toggleFavorite(trackId) {
    if (this.favorites.has(trackId)) {
      this.favorites.delete(trackId);
    } else {
      this.favorites.add(trackId);
    }
    this._saveFavorites();
    return this.favorites.has(trackId);
  }

  /** Lista de ids favoritos. */
  getFavoriteIds() {
    return [...this.favorites];
  }
  /* ---------------------- ORÁCULO -------------------------- */

  /**
   * Devuelve una frase aleatoria sin repetir la inmediatamente anterior.
   * @returns {{text: string, source: string}}
   */
  getRandomQuote() {
    if (QUOTES.length <= 1) return QUOTES[0] ?? { text: "", source: "" };

    let index;
    do {
      index = Math.floor(Math.random() * QUOTES.length);
    } while (index === this._lastQuoteIndex);

    this._lastQuoteIndex = index;
    return QUOTES[index];
  }

  /* ------------------ PERSISTENCIA (localStorage) ----------- */

  _loadFavorites() {
    try {
      const raw = localStorage.getItem(FAVORITES_KEY);
      if (!raw) return new Set();
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? new Set(parsed) : new Set();
    } catch {
      // Si el almacenamiento falla (modo privado, cuota llena),
      // la app sigue funcionando sólo en memoria.
      return new Set();
    }
  }

  _saveFavorites() {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify([...this.favorites]));
    } catch {
      /* silencio: la app no debe romperse por storage */
    }
  }
}
