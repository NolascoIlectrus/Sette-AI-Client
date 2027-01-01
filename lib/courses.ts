export type CourseCategory = "Languages";

export interface CourseModule {
  title: string;
  desc: string;
  /** Grammar objectives taught in this module (rendered as chips). */
  grammar?: string[];
  /** AI roleplay / output task that closes the module. */
  roleplay?: string;
}

export interface Course {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  category: CourseCategory;
  level: string;
  lessons: number;
  minutes: number;
  tags: string[];
  overview: string;
  outcomes: string[];
  modules: CourseModule[];
  gradient: "art-de" | "art-en" | "art-ai" | "art-eng";
  /** True when the live voice tutor can teach it today. */
  live: boolean;
  mentor: string;
}

/** A course generated from the user's own roadmap (see RoadmapChat). */
export interface GeneratedCourse extends Course {
  roadmapKey: string;
  createdAt: number;
}

export type View =
  | { k: "home" }
  | { k: "course"; id: string }
  | { k: "lesson"; courseId: string; index: number }
  | { k: "studio" }
  | { k: "vocab" }
  | { k: "plan" }
  | { k: "roadmap" }
  | { k: "progress" }
  | { k: "help" }
  | { k: "soon"; label: string };

export const COURSES: Course[] = [
  {
    id: "de-a1-cafe",
    title: "Deutsch A1: Café in Berlin",
    subtitle: "Speak real German from your first conversation — slowly, kindly, and out loud.",
    badge: "Course",
    category: "Languages",
    level: "A1 · Beginner",
    lessons: 24,
    minutes: 480,
    tags: ["#Speaking", "#A1", "#Café"],
    overview:
      "Learn the German you actually need at a Berlin café — greeting, ordering, sizes and milk, prices, paying, and small talk — by talking, not by memorising word lists. Mia, your barista-tutor, speaks slow A1 German, drops in a short English gloss the moment you are stuck, corrects at most one mistake per turn, and silently saves every new word as a flashcard while you practise. It is bilingual scaffolding designed so a beginner never has to break the conversation to look something up.",
    outcomes: [
      "Greet someone and introduce yourself in simple German",
      "Order a coffee or tea exactly the way you want it",
      "Understand prices, sizes, and simple questions at the counter",
      "Say “Ich verstehe nicht” and recover gracefully in English",
      "Keep a tiny conversation going without freezing",
    ],
    modules: [
      { title: "Hallo! Greeting Mia", desc: "Say hello, introduce yourself, and survive your first German sentence." },
      { title: "Im Café bestellen", desc: "Order der Kaffee and der Tee — with milk, with sugar, to stay or to go." },
      { title: "Zahlen und Preise", desc: "Numbers, sizes, and what things cost. Listening for “noch etwas?”." },
      { title: "Bezahlen, bitte", desc: "Ask for die Rechnung, pay, and say auf Wiedersehen like a regular." },
      { title: "Kleine Gespräche", desc: "Weather, weekend plans, and other brave small talk — slowly." },
    ],
    gradient: "art-de",
    live: true,
    mentor: "Mia · Live voice tutor",
  },
  {
    id: "de-a2",
    title: "Deutsch A2: Everyday Life",
    subtitle: "Weekends, people, home, health, and plans — real A2 grammar, step by step.",
    badge: "Course",
    category: "Languages",
    level: "A2 · Elementary",
    lessons: 16,
    minutes: 720,
    tags: ["#A2", "#Grammar", "#Everyday"],
    overview:
      "The next step after the café: talk about your weekend and childhood, describe people and give gifts, hunt for an apartment and explain symptoms at the doctor's, and argue your plans with reasons and polite wishes. Each module pairs a communicative goal with its grammar — Perfekt, dative, two-way prepositions, subordinate clauses, and polite Konjunktiv II — and closes with an AI roleplay where you actually use it.",
    outcomes: [
      "Narrate past events in Perfekt (haben/sein + Partizip II)",
      "Give, help, and thank with confident dative case",
      "Describe where things are and explain symptoms at the doctor's",
      "Give reasons with weil/dass and make polite requests with könnte/würde",
    ],
    modules: [
      {
        title: "A2.1 · Looking Back",
        desc: "Talking about weekends, vacations, and childhood memories.",
        grammar: [
          "Perfekt: haben vs. sein + Partizip II",
          "Präteritum: sein, haben & modals",
        ],
        roleplay:
          "Recounting a memorable trip or disaster weekend to a friend; answering follow-up questions.",
      },
      {
        title: "A2.2 · People, Gifts & Relations",
        desc: "Describing personalities, giving gifts, expressing likes and dislikes.",
        grammar: [
          "Dativ: helfen, danken, gefallen",
          "Pronouns: accusative & dative",
          "Comparison: -er / -st, als vs. wie",
        ],
        roleplay:
          "Buying a birthday gift with an AI shop assistant based on a friend's preferences.",
      },
      {
        title: "A2.3 · Living, Work & Health",
        desc: "Apartment hunting, doctor visits, explaining symptoms.",
        grammar: [
          "Wechselpräpositionen: in, an, auf …",
          "Dative prepositions: mit, bei, nach, zu, seit, vor",
          "Reflexive verbs: sich fühlen, sich duschen",
        ],
        roleplay:
          "Calling a doctor's office to describe symptoms; inquiring about a rental listing.",
      },
      {
        title: "A2.4 · Plans, Reasons & Opinions",
        desc: "Expressing wishes, giving simple reasons, making comparisons.",
        grammar: [
          "Subordinate clauses: weil, dass, wenn",
          "als vs. wenn vs. wann",
          "Verb + preposition foundations",
          "Konjunktiv II politeness: könnte, würde, hätte gern",
        ],
        roleplay:
          "Negotiating weekend plans with a roommate when you disagree on what to do.",
      },
    ],
    gradient: "art-de",
    live: true,
    mentor: "Mia · Live voice tutor",
  },
  {
    id: "en-a1-everyday",
    title: "English A1: Everyday Speaking",
    subtitle: "The same gentle, bilingual way in — for the English you need every day.",
    badge: "Course",
    category: "Languages",
    level: "A1 · Beginner",
    lessons: 24,
    minutes: 480,
    tags: ["#Speaking", "#A1", "#Everyday"],
    overview:
      "Everyday English for beginners, taught the same way as the café course: short sentences, one new phrase at a time, and help in your own language the moment you get stuck. Built around real situations — shops, appointments, travel, and meeting people — with a patient voice tutor who never lectures about grammar.",
    outcomes: [
      "Introduce yourself and talk about where you live and work",
      "Handle shops, prices, and appointments in English",
      "Ask for help politely when you do not understand",
      "Build everyday sentences without translating word by word",
    ],
    modules: [
      { title: "Hello! Meeting people", desc: "Names, where you are from, and friendly first questions." },
      { title: "In the shop", desc: "Asking for things, prices, and saying what you want." },
      { title: "Appointments and plans", desc: "Days, times, and making simple plans out loud." },
      { title: "Out and about", desc: "Directions, transport, and asking for help kindly." },
    ],
    gradient: "art-en",
    live: true,
    mentor: "Sarah · Live voice tutor",
  },
  {
    id: "es-a1-everyday",
    title: "Español A1: Everyday Speaking",
    subtitle: "¡Hola! Learn everyday Spanish for travel, food, and meeting people.",
    badge: "Course",
    category: "Languages",
    level: "A1 · Beginner",
    lessons: 24,
    minutes: 480,
    tags: ["#Speaking", "#A1", "#Everyday"],
    overview:
      "Everyday Spanish for beginners, taught the Sette way: short sentences, one new phrase at a time, and help in your own language the moment you get stuck. Built around real situations — restaurants, shops, travel, and meeting people — with a patient voice tutor who never lectures about grammar.",
    outcomes: [
      "Introduce yourself and talk about where you live and work",
      "Order food and drinks and handle prices in Spanish",
      "Ask for help politely when you don't understand",
      "Build everyday sentences without translating word by word",
    ],
    modules: [
      { title: "¡Hola! Meeting people", desc: "Names, where you are from, and friendly first questions." },
      { title: "En el restaurante", desc: "Ordering food and drinks, asking for the bill." },
      { title: "De compras", desc: "Asking for things, prices, and sizes in the shop." },
      { title: "De viaje", desc: "Directions, transport, and asking for help kindly." },
    ],
    gradient: "art-en",
    live: true,
    mentor: "Lucía · Live voice tutor",
  },
  {
    id: "fr-a1-everyday",
    title: "Français A1: Everyday Speaking",
    subtitle: "Bonjour ! Learn everyday French for cafés, travel, and first conversations.",
    badge: "Course",
    category: "Languages",
    level: "A1 · Beginner",
    lessons: 24,
    minutes: 480,
    tags: ["#Speaking", "#A1", "#Everyday"],
    overview:
      "Everyday French for beginners, taught the Sette way: short sentences, one new phrase at a time, and help in your own language the moment you get stuck. Built around real situations — cafés, shops, travel, and meeting people — with a patient voice tutor who never lectures about grammar.",
    outcomes: [
      "Introduce yourself and talk about where you live and work",
      "Order in a café and handle prices in French",
      "Ask for help politely when you don't understand",
      "Build everyday sentences without translating word by word",
    ],
    modules: [
      { title: "Bonjour ! Meeting people", desc: "Names, where you are from, and friendly first questions." },
      { title: "Au café", desc: "Ordering a coffee or tea, asking for the bill." },
      { title: "Faire des achats", desc: "Asking for things, prices, and sizes while shopping." },
      { title: "En voyage", desc: "Directions, transport, and asking for help kindly." },
    ],
    gradient: "art-ai",
    live: true,
    mentor: "Camille · Live voice tutor",
  },
];

export interface LessonContent {
  /** Short skill pill shown on the player, e.g. "Clarify concepts". */
  skill: string;
  /** Simulated playback length in seconds (real videos report their own). */
  durationSec: number;
  /** Caption lines, revealed in order while the lesson "plays". */
  captions: string[];
  /** Optional real video file (e.g. "/lessons/ai-1.mp4"). When set, the
   *  player swaps the simulated stage for a native <video> element. */
  videoSrc?: string;
}

/** Lesson content aligned by index with each course's `modules` array. */
export const LESSON_CONTENT: Record<string, LessonContent[]> = {
  "de-a1-cafe": [
    {
      skill: "Greet someone",
      durationSec: 12,
      videoSrc: "/lessons/de-a1-lesson1.mp4",
      captions: [
        "Hallo! Willkommen in meinem Café.",
        "Ich bin Mia. Und du — wie heißt du?",
        "Schön! Freut mich. Möchtest du einen Kaffee oder einen Tee?",
      ],
    },
    {
      skill: "Order a drink",
      durationSec: 30,
      captions: [
        "“Ich möchte einen Kaffee, bitte.” — so sagt man das.",
        "Mit Milch oder ohne Milch?",
        "Sehr gut! Ein Kaffee mit Milch, bitte.",
      ],
    },
    {
      skill: "Understand prices",
      durationSec: 30,
      captions: [
        "Eins, zwei, drei …",
        "Das kostet drei Euro fünfzig.",
        "Groß oder klein? Der große Kaffee kostet vier Euro.",
      ],
    },
    {
      skill: "Pay and say goodbye",
      durationSec: 30,
      captions: [
        "Die Rechnung, bitte.",
        "Stimmt so — vielen Dank!",
        "Auf Wiedersehen! Bis morgen.",
      ],
    },
    {
      skill: "Small talk",
      durationSec: 30,
      captions: [
        "Schönes Wetter heute, oder?",
        "Was machst du am Wochenende?",
        "Langsam, bitte — ich lerne noch Deutsch.",
      ],
    },
  ],
  "de-a2": [
    {
      skill: "Talk about your weekend",
      durationSec: 36,
      captions: [
        "Letztes Wochenende bin ich ans Meer gefahren.",
        "Das Wetter war schön, aber der Zug war zu spät.",
        "Als Kind habe ich jeden Sommer im Garten gespielt.",
      ],
    },
    {
      skill: "Give gifts and describe people",
      durationSec: 36,
      captions: [
        "Ich habe meiner Schwester ein Buch geschenkt.",
        "Mein Bruder ist größer als ich, aber ich bin schneller.",
        "Das Geschenk gefällt meiner Mutter sehr.",
      ],
    },
    {
      skill: "Home and health",
      durationSec: 36,
      captions: [
        "Die Wohnung ist ruhig und liegt in der Nähe vom Park.",
        "Ich fühle mich nicht gut — ich habe Halsschmerzen.",
        "Seit einer Woche tut mir der Rücken weh.",
      ],
    },
    {
      skill: "Reasons and polite wishes",
      durationSec: 36,
      captions: [
        "Ich bleibe zu Hause, weil ich lernen muss.",
        "Ich denke, dass der Film heute Abend gut ist.",
        "Ich hätte gern ein Ticket. Könnten wir morgen fahren?",
      ],
    },
  ],
  "en-a1-everyday": [
    {
      skill: "Introduce yourself",
      durationSec: 11,
      videoSrc: "/lessons/en-a1-lesson1.mp4",
      captions: [
        "Hello! Welcome in. My name is Sarah. And you?",
        "Where are you from?",
        "Nice to meet you — lovely to meet you too.",
      ],
    },
    {
      skill: "Ask for things",
      durationSec: 30,
      captions: [
        "Hello, can I have a coffee, please?",
        "With milk or without milk?",
        "That's three euros fifty, please.",
      ],
    },
    {
      skill: "Make simple plans",
      durationSec: 30,
      captions: [
        "Shall we meet tomorrow at ten?",
        "Tomorrow at ten — perfect.",
        "See you then. Bye for now!",
      ],
    },
    {
      skill: "Ask for help",
      durationSec: 30,
      captions: [
        "Excuse me, where is the station?",
        "Go straight on, then turn left.",
        "Thank you very much!",
      ],
    },
  ],
  "es-a1-everyday": [
    {
      skill: "Introduce yourself",
      durationSec: 12,
      videoSrc: "/lessons/es-a1-lesson1.mp4",
      captions: [
        "¡Hola! Bienvenido. Me llamo Lucía. ¿Y tú?",
        "¿De dónde eres?",
        "Mucho gusto.",
      ],
    },
    {
      skill: "Ask for things",
      durationSec: 30,
      captions: [
        "Hola, ¿me das un café, por favor?",
        "¿Con leche o sin leche?",
        "Son tres euros cincuenta, por favor.",
      ],
    },
    {
      skill: "Make simple plans",
      durationSec: 30,
      captions: [
        "¿Nos vemos mañana a las diez?",
        "Mañana a las diez, perfecto.",
        "Hasta mañana. ¡Adiós!",
      ],
    },
    {
      skill: "Ask for help",
      durationSec: 30,
      captions: [
        "Perdone, ¿dónde está la estación?",
        "Siga recto y gire a la izquierda.",
        "¡Muchas gracias!",
      ],
    },
  ],
  "fr-a1-everyday": [
    {
      skill: "Introduce yourself",
      durationSec: 12,
      videoSrc: "/lessons/fr-a1-lesson1.mp4",
      captions: [
        "Bonjour ! Bienvenue. Je m'appelle Camille. Et toi ?",
        "Tu es d'où ?",
        "Enchantée de te rencontrer.",
      ],
    },
    {
      skill: "Ask for things",
      durationSec: 30,
      captions: [
        "Bonjour, un café, s'il vous plaît.",
        "Avec du lait ou sans lait ?",
        "Ça fera trois euros cinquante.",
      ],
    },
    {
      skill: "Make simple plans",
      durationSec: 30,
      captions: [
        "On se voit demain à dix heures ?",
        "Demain à dix heures, parfait.",
        "À demain, au revoir !",
      ],
    },
    {
      skill: "Ask for help",
      durationSec: 30,
      captions: [
        "Excusez-moi, où est la gare ?",
        "Tout droit, puis à gauche.",
        "Merci beaucoup !",
      ],
    },
  ],
};

export function getLessonContent(course: Course, index: number): LessonContent {
  const list = LESSON_CONTENT[course.id] ?? [];
  return (
    list[index] ?? {
      skill: course.modules[index]?.title ?? "Lesson",
      durationSec: 30,
      captions: [course.modules[index]?.desc ?? ""],
    }
  );
}

export function lessonId(courseId: string, index: number): string {
  return `${courseId}:${index}`;
}

export interface Story {
  quote: string;
  name: string;
  detail: string;
}

export const STORIES: Story[] = [
  {
    quote: "I froze in German for years. With Mia I ordered a coffee out loud — slowly, badly, bravely — and she just kept going.",
    name: "Renata",
    detail: "Deutsch A1 · Week 3",
  },
  {
    quote: "The flashcards appearing by themselves is the magic. I never stopped talking to go and look a word up.",
    name: "Tomás",
    detail: "Deutsch A1 · Week 6",
  },
  {
    quote: "Switching to English mid-sentence used to feel like failure. Here it is the fastest way to learn the German word.",
    name: "Aisha",
    detail: "Deutsch A1 · Week 2",
  },
];

export function getCourse(id: string): Course {
  return COURSES.find((c) => c.id === id) ?? COURSES[0];
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h}h ${m}min` : `${h} hours`;
}
