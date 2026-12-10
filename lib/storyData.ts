export type ActId = "scene1" | "scene2" | "scene3" | "scene4";

export interface PassageExcerpt {
  id: string;
  book: string;
  chapter: string;
  text: string;
  ribbonLine: string;
  score: number;
  matchedTerms: string[];
}

export interface WorldPalette {
  skyHex: string;
  fogHex: string;
  fogDensity: number;
  inkLineHex: string;
  accentHex: string;
  windowGlowHex: string;
  lampHex: string;
  snowTintHex: string;
  streetTintHex: string;
  snowSpeed: number;
  snowSwirl: number;
  starOpacity: number;
  ambientIntensity: number;
  atmosphereLabel: string;
}

export interface CharacterNode {
  id: string; // Exact key in public/characterPrompts.json
  actId: ActId;
  displayName: string;
  cyrillicName: string;
  landmark: string;
  landmarkCyrillic: string;
  roleBadge: string;
  avatar: string;
  position: [number, number, number];
  facingYaw: number;
  haloQuoteEn: string;
  haloQuoteRu: string;
  suggestedQuestions: string[];
  preferredBooks: string[];
  searchKeywords: string[];
  fallbackVoice: {
    opening: string;
    cadence: string;
  };
}

export interface ActDefinition {
  id: ActId;
  roman: string;
  shortTitle: string;
  title: string;
  cyrillicTitle: string;
  timeAndPlace: string;
  synopsis: string;
  cameraStart: [number, number, number];
  cameraLookAt: [number, number, number];
  palette: WorldPalette;
  characters: CharacterNode[];
}

export const BILINGUAL_SNOW_WORDS: Array<{ en: string; ru: string }> = [
  { en: "God", ru: "Бог" },
  { en: "doubt", ru: "сомнение" },
  { en: "freedom", ru: "свобода" },
  { en: "guilt", ru: "вина" },
  { en: "faith", ru: "вера" },
  { en: "love", ru: "любовь" },
  { en: "suffering", ru: "страдание" },
  { en: "soul", ru: "душа" },
  { en: "truth", ru: "истина" },
  { en: "mercy", ru: "милость" },
  { en: "bread", ru: "хлеб" },
  { en: "earth", ru: "земля" },
  { en: "onion", ru: "луковка" },
  { en: "kiss", ru: "поцелуй" },
  { en: "verdict", ru: "приговор" },
  { en: "eternity", ru: "вечность" },
  { en: "conscience", ru: "совесть" },
  { en: "memory", ru: "память" },
];

export const FACADE_PROSE_BLOCKS: string[][] = [
  [
    "БРАТЬЯ КАРАМАЗОВЫ · СКОТОПРИГОНЬЕВСК",
    "Love in action is a harsh and dreadful thing compared with love in dreams.",
    "Деятельная любовь — вещь жестокая и устрашающая по сравнению с любовью мечтательною.",
    "Each of us is guilty before all and for all on earth, and I more than the others.",
    "Всякий пред всеми за всех виноват · вера · любовь · страдание · Бог",
  ],
  [
    "ТРАКТИРЪ «СТОЛИЧНЫЙ» · PRO AND CONTRA",
    "I accept God directly and simply. It is not God that I do not accept, Alyosha—",
    "only I most respectfully return Him the ticket. Я билет почтительнейше возвращаю.",
    "Nothing has ever been more insupportable for a man and a human society than freedom.",
    "Свобода · сомнение · чудо · тайна · авторитет · The Grand Inquisitor",
  ],
  [
    "КАНА ГАЛИЛЕЙСКАЯ · МОКРОЕ · CANA OF GALILEE",
    "The vault of heaven, full of soft, shining stars, stretched vast and fathomless above him.",
    "Он пал на землю слабым юношей, а встал твердым на всю жизнь бойцом.",
    "Give one little onion to a beggar, and the angel will draw you out of the burning lake.",
    "Душа · радость · земля · прощение · луковка · Skotoprigonyevsk",
  ],
  [
    "ЗИМНЯЯ ВЬЮГА · ЧЁРТ ИВАНА · NIGHTMARE",
    "If there is no immortality, there is no virtue, and therefore everything is permitted.",
    "Если нет бессмертия, то всё позволено · вина · совесть · сомнение",
    "I am a sort of phantom in life who has lost all beginning and end, and even forgotten his name.",
    "Ты — воплощение меня самого, только одной моей стороны · Skotoprigonyevsk",
  ],
  [
    "СУДЕБНАЯ ОШИБКА · A JUDICIAL ERROR",
    "Psychology is a stick with two ends, gentlemen of the jury.",
    "Палка о двух концах · истина · милость · страдание · приговор",
    "The awful thing is that beauty is mysterious as well as terrible.",
    "Здесь дьявол с Богом борется, а поле битвы — сердца людей.",
  ],
];

export const STREET_PROSE_LINES: string[] = [
  "Скотопригоньевск · The Brothers Karamazov · Братья Карамазовы · Fyodor Dostoevsky",
  "Here the devil is struggling with God, and the battlefield is the heart of man. — Поле битвы — сердца людей.",
  "Love all God's creation, the whole and every grain of sand in it. — Любите всё создание Божие.",
  "It is not God that I do not accept, Alyosha, only I most respectfully return Him the ticket.",
  "The mystery of earth was one with the mystery of the stars... — Тайна земная соприкасалась со звездною.",
  "If there is no God, then everything is permitted. — Если Бога нет, то всё позволено.",
  "Give me an onion, a little onion from the garden! — Одна луковка из огорода.",
  "Above all, do not lie to yourself. — Главное, самому себе не лгите.",
];

export const ACTS: ActDefinition[] = [
  {
    id: "scene1",
    roman: "I",
    shortTitle: "I. The Monastery",
    title: "The Monastery & The Tavern",
    cyrillicTitle: "Монастырь и Трактиръ",
    timeAndPlace: "Late August · Dusk",
    synopsis:
      "At dusk in Skotoprigonyevsk, scandal erupts in Father Zossima's monastery cell while two brothers sit upstairs in the Metropolis Tavern debating rebellion, freedom, and the Grand Inquisitor.",
    cameraStart: [0.5, 3.0, -7.5],
    cameraLookAt: [-1.5, 3.1, -24.0],
    palette: {
      skyHex: "#0d0f1d",
      fogHex: "#121324",
      fogDensity: 0.017,
      inkLineHex: "#d1ae6f",
      accentHex: "#e8bd68",
      windowGlowHex: "#f5aa49",
      lampHex: "#ffbe63",
      snowTintHex: "#e8cfa0",
      streetTintHex: "#171726",
      snowSpeed: 0.45,
      snowSwirl: 0.45,
      starOpacity: 0.48,
      ambientIntensity: 0.52,
      atmosphereLabel: "Sepia-Indigo Dusk · Monastery Gold",
    },
    characters: [
      {
        id: "Father Zossima",
        actId: "scene1",
        displayName: "Father Zossima",
        cyrillicName: "Старец Зосима",
        landmark: "The Monastery · Father Zossima's Cell",
        landmarkCyrillic: "Келья старца Зосимы",
        roleBadge: "Monastery Visitor",
        avatar: "/static/avatars/zosima.png",
        position: [-4.0, 1.35, -35.8],
        facingYaw: 0.3,
        haloQuoteEn: "Active love is a harsh and dreadful thing compared with love in dreams.",
        haloQuoteRu: "Всякий пред всеми за всех виноват.",
        suggestedQuestions: [
          "Father, how can one love humanity when the world is so full of cruelty?",
          "Tell me of your brother Markel, and the duel that led you to this cell.",
          "What counsel do you leave for Alyosha before he goes out into the world?",
        ],
        preferredBooks: ["Book II", "Book VI"],
        searchKeywords: [
          "zossima",
          "elder",
          "love",
          "brother",
          "duel",
          "monk",
          "forgive",
          "responsible",
          "earth",
          "humility",
        ],
        fallbackVoice: {
          opening: "My dear child, draw nearer to the candle—my strength ebbs, yet my heart is clear.",
          cadence:
            "Do not despair over the darkness of men. Each of us is answerable for all, and even the smallest seed of active love outlives the proudest argument.",
        },
      },
      {
        id: "Fyodor",
        actId: "scene1",
        displayName: "Fyodor Karamazov",
        cyrillicName: "Фёдор Карамазов",
        landmark: "Monastery Road · Ivan's Carriage",
        landmarkCyrillic: "Дорога из монастыря",
        roleBadge: "Carriage Companion",
        avatar: "/static/avatars/fyodor.png",
        position: [5.0, 0.0, -21.2],
        facingYaw: -0.55,
        haloQuoteEn: "Above all, don't lie to yourself—the elder saw straight through my buffoonery.",
        haloQuoteRu: "Главное, самому себе не лгите!",
        suggestedQuestions: [
          "Why did you crash the Father Superior's dinner after kneeling before Zossima?",
          "Are you truly determined to drag Alyosha out of the monastery tonight?",
          "Why do you play the shameless buffoon whenever people look down on you?",
        ],
        preferredBooks: ["Book II", "Book I", "Book III"],
        searchKeywords: [
          "fyodor",
          "pavlovitch",
          "buffoon",
          "dinner",
          "monastery",
          "diderot",
          "shame",
          "carriage",
          "grushenka",
          "alyosha",
        ],
        fallbackVoice: {
          opening: "Hah! Climb into the carriage, my friend—let those pious hypocrites choke on their fish soup!",
          cadence:
            "They think old Fyodor Pavlovitch has no shame, so I gave them a show worthy of the name—yet between us, that old elder pierced me right to the bone.",
        },
      },
      {
        id: "Ivan-roleplay",
        actId: "scene1",
        displayName: "Ivan Karamazov",
        cyrillicName: "Иван Карамазов",
        landmark: "The Metropolis Tavern",
        landmarkCyrillic: "Трактиръ «Столичный»",
        roleBadge: "Roleplaying as Alyosha",
        avatar: "/static/avatars/ivan.png",
        position: [-7.2, 0.0, -4.4],
        facingYaw: 1.25,
        haloQuoteEn: "It is not God I reject, Alyosha—I most respectfully return Him the ticket.",
        haloQuoteRu: "Я билет почтительнейше возвращаю.",
        suggestedQuestions: [
          "Ivan, why did the Prisoner answer the Grand Inquisitor only with a silent kiss?",
          "Do you truly believe humanity would trade freedom for earthly bread and certainty?",
          "If you return the ticket to God's harmony, how can you go on living?",
        ],
        preferredBooks: ["Book V"],
        searchKeywords: [
          "inquisitor",
          "freedom",
          "bread",
          "miracle",
          "mystery",
          "authority",
          "ticket",
          "rebellion",
          "children",
          "kiss",
          "ivan",
        ],
        fallbackVoice: {
          opening: "Sit down, Alyosha—don't look at me with those reproachful eyes before I finish my poem.",
          cadence:
            "Ask yourself honestly: can feeble, rebellious mankind bear the terrible burden of free conscience, or did my ninety-year-old Cardinal see a truth you dare not face?",
        },
      },
      {
        id: "Alyosha-roleplay",
        actId: "scene1",
        displayName: "Alyosha Karamazov",
        cyrillicName: "Алёша Карамазов",
        landmark: "The Metropolis Tavern",
        landmarkCyrillic: "Трактиръ «Столичный»",
        roleBadge: "Roleplaying as Ivan",
        avatar: "/static/avatars/alyosha.png",
        position: [-7.2, 0.0, 1.4],
        facingYaw: 1.4,
        haloQuoteEn: "Your poem is in praise of Jesus, not in blame of Him—as you meant it to be.",
        haloQuoteRu: "Поэма твоя есть хвала Иисусу, а не хула.",
        suggestedQuestions: [
          "Tell me, Alyosha: would you build eternal harmony upon the tears of one tortured child?",
          "Why does your Prisoner say nothing against the Inquisitor's three temptations?",
          "How can your faith survive knowing the world is steeped in innocent suffering?",
        ],
        preferredBooks: ["Book V"],
        searchKeywords: [
          "alyosha",
          "inquisitor",
          "jesus",
          "kiss",
          "rebellion",
          "harmony",
          "freedom",
          "love",
          "tavern",
          "ivan",
        ],
        fallbackVoice: {
          opening: "Ivan, I have been listening with all my soul—and my heart aches for you.",
          cadence:
            "You think your Inquisitor has unmasked humanity, yet even in your own tale the silent kiss burns in the old man's heart. That is not despair, brother—that is longing.",
        },
      },
    ],
  },
  {
    id: "scene2",
    roman: "II",
    shortTitle: "II. Cana & Mokroe",
    title: "Cana of Galilee & Mokroe",
    cyrillicTitle: "Кана Галилейская и Мокрое",
    timeAndPlace: "Night After Zossima's Death",
    synopsis:
      "Beneath a fathomless sapphire sky, Alyosha weeps and kisses the earth in the monastery courtyard, while down the lantern-lit road at Mokroe, Grushenka and Dmitri stand on the threshold of love and arrest.",
    cameraStart: [5.5, 3.2, -13.5],
    cameraLookAt: [8.5, 2.8, -26.0],
    palette: {
      skyHex: "#060b1d",
      fogHex: "#0a1128",
      fogDensity: 0.0155,
      inkLineHex: "#9cb9e3",
      accentHex: "#f4bc68",
      windowGlowHex: "#ffb657",
      lampHex: "#ffc570",
      snowTintHex: "#cfe0ff",
      streetTintHex: "#0e1529",
      snowSpeed: 0.35,
      snowSwirl: 0.55,
      starOpacity: 0.96,
      ambientIntensity: 0.46,
      atmosphereLabel: "Midnight Sapphire · Champagne Sparks",
    },
    characters: [
      {
        id: "Alyosha",
        actId: "scene2",
        displayName: "Alyosha Karamazov",
        cyrillicName: "Алёша Карамазов",
        landmark: "Monastery Courtyard · Beneath the Stars",
        landmarkCyrillic: "Двор монастыря под звёздами",
        roleBadge: "Town Acquaintance",
        avatar: "/static/avatars/alyosha.png",
        position: [2.5, 1.35, -34.2],
        facingYaw: -0.25,
        haloQuoteEn: "The mystery of earth was one with the mystery of the stars.",
        haloQuoteRu: "Тайна земная соприкасалась со звёздною.",
        suggestedQuestions: [
          "Alyosha, why are you weeping and kissing the damp earth tonight?",
          "What happened when you visited Grushenka after Father Zossima's disgrace?",
          "What did you see in your dream of the wedding feast at Cana of Galilee?",
        ],
        preferredBooks: ["Book VII"],
        searchKeywords: [
          "cana",
          "galilee",
          "stars",
          "earth",
          "kissed",
          "onion",
          "zossima",
          "rakitin",
          "grushenka",
          "alyosha",
        ],
        fallbackVoice: {
          opening: "Look up at the Milky Way—do you feel how close the heavens have drawn to this quiet earth?",
          cadence:
            "Only hours ago my faith was shattered, yet Grushenka gave me an onion, and Father Zossima called me to the feast. I wept because I wanted to forgive everyone and ask forgiveness of all.",
        },
      },
      {
        id: "Grushenka",
        actId: "scene2",
        displayName: "Grushenka Svetlova",
        cyrillicName: "Грушенька Светлова",
        landmark: "The Inn at Mokroe · Feast Hall",
        landmarkCyrillic: "Постоялый двор в Мокром",
        roleBadge: "Mokroe Guest",
        avatar: "/static/avatars/grushenka.png",
        position: [16.8, 0.0, -18.5],
        facingYaw: -1.45,
        haloQuoteEn: "I gave away one little onion—and tonight I found my falcon.",
        haloQuoteRu: "Я одну только луковку подала.",
        suggestedQuestions: [
          "What changed in your heart when you finally saw your former officer again?",
          "Why did your conversation with Alyosha stay with you all the way to Mokroe?",
          "Are you truly ready to bind your fate to Dmitri tonight?",
        ],
        preferredBooks: ["Book VIII", "Book VII"],
        searchKeywords: [
          "grushenka",
          "mokroe",
          "onion",
          "mitya",
          "falcon",
          "poles",
          "champagne",
          "forgive",
          "love",
        ],
        fallbackVoice: {
          opening: "Drink with us, friend—let the choir sing, though my eyes are full of foolish tears!",
          cadence:
            "Five bitter years vanished in a single glance at that cold stranger. Mitya is my true falcon, and wicked as I have been, I swear I will wash my soul clean beside him.",
        },
      },
      {
        id: "Dmitry",
        actId: "scene2",
        displayName: "Dmitri Karamazov",
        cyrillicName: "Дмитрий Карамазов",
        landmark: "The Inn at Mokroe · Side Room",
        landmarkCyrillic: "Мокрое · Боковая комната",
        roleBadge: "Town Acquaintance",
        avatar: "/static/avatars/dmitri.png",
        position: [16.8, 0.0, -11.2],
        facingYaw: -1.6,
        haloQuoteEn: "Why is the babe crying? I saw the burnt-out steppe in my dream.",
        haloQuoteRu: "Отчего дитё плачет?",
        suggestedQuestions: [
          "Mitya, tell me of the dream of the crying babe that shook you so deeply.",
          "The prosecutors press you about the three thousand roubles—what is the truth?",
          "Even surrounded by accusations, why does your face look strangely illuminated?",
        ],
        preferredBooks: ["Book IX", "Book VIII"],
        searchKeywords: [
          "mitya",
          "babe",
          "dream",
          "mokroe",
          "three thousand",
          "prosecutor",
          "grushenka",
          "grigory",
          "roubles",
          "steppe",
        ],
        fallbackVoice: {
          opening: "Brother, sit by me—my hands are trembling, not from wine, but from what I just saw in sleep.",
          cadence:
            "I dreamt of blackened huts and a freezing mother holding a starving babe. I am a reckless, guilty fool—not of my father's blood, no!—yet I want to suffer so that the babe cries no more.",
        },
      },
    ],
  },
  {
    id: "scene3",
    roman: "III",
    shortTitle: "III. The Winter Storm",
    title: "The Winter Storm & The Nightmare",
    cyrillicTitle: "Метель и Кошмар Ивана",
    timeAndPlace: "Snowy Eve Before the Trial",
    synopsis:
      "A Prussian-blue blizzard sweeps the timber lanes of Skotoprigonyevsk on the eve of the trial. Smerdyakov confesses, Ivan staggers into the wind, and an uninvited gentleman waits on the parlor couch.",
    cameraStart: [0.0, 3.1, 20.5],
    cameraLookAt: [-0.8, 2.7, 4.0],
    palette: {
      skyHex: "#060e1c",
      fogHex: "#0a172b",
      fogDensity: 0.021,
      inkLineHex: "#89b7db",
      accentHex: "#7ec4f2",
      windowGlowHex: "#eea144",
      lampHex: "#f4aa4c",
      snowTintHex: "#d8eeff",
      streetTintHex: "#0b1626",
      snowSpeed: 1.55,
      snowSwirl: 1.8,
      starOpacity: 0.16,
      ambientIntensity: 0.44,
      atmosphereLabel: "Prussian-Blue Blizzard · Lantern Pools",
    },
    characters: [
      {
        id: "Smerdyakov",
        actId: "scene3",
        displayName: "Pavel Smerdyakov",
        cyrillicName: "Павел Смердяков",
        landmark: "Marya Kondratyevna's Lodging",
        landmarkCyrillic: "Домик Марьи Кондратьевны",
        roleBadge: "Town Acquaintance",
        avatar: "/static/avatars/smerdyakov.png",
        position: [-9.2, 0.0, 12.2],
        facingYaw: 1.45,
        haloQuoteEn: "You murdered him; I was only your minion, your faithful Licharda.",
        haloQuoteRu: "Вы убили, вы главный убивец и есть.",
        suggestedQuestions: [
          "Why did you return the three thousand roubles to Ivan only to prepare that rope?",
          "Do you truly blame Ivan's philosophy for the crime you committed with your own hands?",
          "Why did you despise the Karamazovs so bitterly all these years?",
        ],
        preferredBooks: ["Book XI"],
        searchKeywords: [
          "smerdyakov",
          "murder",
          "permitted",
          "ivan",
          "three thousand",
          "stocking",
          "paperweight",
          "france",
          "servant",
        ],
        fallbackVoice: {
          opening: "Step softly, sir—the room is close, and I have already settled my accounts with Ivan Fyodorovitch.",
          cadence:
            "He taught that without God all things are permitted, yet when the deed is actually done he trembles like a coward. Let him carry the verdict tomorrow alone.",
        },
      },
      {
        id: "Ivan",
        actId: "scene3",
        displayName: "Ivan Karamazov",
        cyrillicName: "Иван Карамазов",
        landmark: "Snowy Lane in Skotoprigonyevsk",
        landmarkCyrillic: "Заснеженная улица",
        roleBadge: "Town Acquaintance",
        avatar: "/static/avatars/ivan.png",
        position: [0.4, 0.0, 6.4],
        facingYaw: 0.1,
        haloQuoteEn: "If I go to court tomorrow, will anyone believe a man who wished his father dead?",
        haloQuoteRu: "Кто не желает смерти отца?",
        suggestedQuestions: [
          "Ivan, you are shivering in the blizzard—what did Smerdyakov just confess to you?",
          "Do you still stand by 'everything is permitted' now that your father is dead?",
          "Will you truly walk into the courtroom tomorrow and tell the whole truth?",
        ],
        preferredBooks: ["Book XI"],
        searchKeywords: [
          "ivan",
          "snow",
          "smerdyakov",
          "guilt",
          "murderer",
          "permitted",
          "peasant",
          "fever",
          "court",
          "conscience",
        ],
        fallbackVoice: {
          opening: "Keep your distance—the snow burns like iron, and I have just come from a dead man's room.",
          cadence:
            "Smerdyakov handed me the blood-stained notes and called me the real parricide. Tomorrow I will stand before the court, even if my mind breaks in half before dawn.",
        },
      },
      {
        id: "Ivan's Devil",
        actId: "scene3",
        displayName: "Ivan's Devil",
        cyrillicName: "Чёрт Ивана",
        landmark: "Ivan's Parlor · Opposite the Couch",
        landmarkCyrillic: "Гостиная Ивана · Напротив дивана",
        roleBadge: "Roleplaying as Ivan",
        avatar: "/static/avatars/devil.png",
        position: [9.0, 0.0, 12.6],
        facingYaw: -1.45,
        haloQuoteEn: "Je pense, donc je suis—without negation, there would be no events at all.",
        haloQuoteRu: "Я всего лишь твой кошмар, mon ami.",
        suggestedQuestions: [
          "You are nothing but my own brain fever—why do you mimic my worst thoughts?",
          "Why do you keep bringing up my old article on the Geological Cataclysm?",
          "Are you mocking my disbelief, or mocking my hidden wish to believe?",
        ],
        preferredBooks: ["Book XI"],
        searchKeywords: [
          "devil",
          "nightmare",
          "gentleman",
          "couch",
          "geological",
          "cataclysm",
          "hallucination",
          "quadrillion",
          "hosanna",
          "towel",
        ],
        fallbackVoice: {
          opening: "Ah, mon ami, don't throw another glass at me—we both know I caught a chill crossing space just to keep you company.",
          cadence:
            "Call me a hallucination if it comforts your pride, Ivan Fyodorovitch, yet how strangely you long for me to be real—for if the devil exists, then perhaps God exists too!",
        },
      },
    ],
  },
  {
    id: "scene4",
    roman: "IV",
    shortTitle: "IV. The Courtroom",
    title: "The Courtroom",
    cyrillicTitle: "Судебная Ошибка",
    timeAndPlace: "The Trial of Dmitri Karamazov",
    synopsis:
      "Inside the stark slate-and-oak hall of the provincial Courthouse, Katerina's fateful letter turns the tide, Fetyukovich's rhetoric collides with prejudice, and Dmitri faces the verdict of Siberia.",
    cameraStart: [0.0, 3.4, 17.5],
    cameraLookAt: [0.0, 3.6, 36.0],
    palette: {
      skyHex: "#0c1018",
      fogHex: "#121721",
      fogDensity: 0.016,
      inkLineHex: "#d3b584",
      accentHex: "#e6aa54",
      windowGlowHex: "#e4a24a",
      lampHex: "#f0b762",
      snowTintHex: "#c9d4e4",
      streetTintHex: "#131722",
      snowSpeed: 0.55,
      snowSwirl: 0.4,
      starOpacity: 0.34,
      ambientIntensity: 0.5,
      atmosphereLabel: "Slate-Blue & Courtroom Oak",
    },
    characters: [
      {
        id: "Katerina",
        actId: "scene4",
        displayName: "Katerina Ivanovna",
        cyrillicName: "Катерина Ивановна",
        landmark: "Courthouse · Outside the Witness Stand",
        landmarkCyrillic: "У свидетельской трибуны",
        roleBadge: "Courthouse Observer",
        avatar: "/static/avatars/katerina.png",
        position: [-5.8, 0.55, 29.8],
        facingYaw: 2.75,
        haloQuoteEn: "It was a mathematical proof—and I destroyed him to save Ivan!",
        haloQuoteRu: "Математическое доказательство... что я наделала!",
        suggestedQuestions: [
          "Katerina Ivanovna, why did you produce Dmitri's drunken letter after first defending him?",
          "Was it justice that drove your testimony, or terror for Ivan's sanity?",
          "Now that the verdict is sealed, how do you reconcile your pride and your remorse?",
        ],
        preferredBooks: ["Book XII"],
        searchKeywords: [
          "katerina",
          "letter",
          "witness",
          "mathematical",
          "ivan",
          "dmitri",
          "trial",
          "five thousand",
          "hysterical",
          "catastrophe",
        ],
        fallbackVoice: {
          opening: "Do not look at me—everyone in that gallery heard me condemn a man I knew was innocent!",
          cadence:
            "When Ivan stood there trembling and mad, I lost all reason and flung Mitya's letter at the court. My pride has ruined us all, and it was Ivan I loved from the very first.",
        },
      },
      {
        id: "Fetyukovich",
        actId: "scene4",
        displayName: "Fetyukovich",
        cyrillicName: "Фетюкович",
        landmark: "Courthouse · Defense Bench",
        landmarkCyrillic: "Скамья защиты",
        roleBadge: "Courthouse Observer",
        avatar: "/static/avatars/fetyukovich.png",
        position: [5.8, 0.55, 29.8],
        facingYaw: -2.75,
        haloQuoteEn: "Better to acquit ten guilty men than to condemn one innocent soul.",
        haloQuoteRu: "Лучше оправдать десять виновных, чем осудить одного невинного.",
        suggestedQuestions: [
          "Your closing speech moved the gallery to tears—why did the peasant jury still convict him?",
          "Do you believe your argument about Fyodor's failures as a father alienated the jurors?",
          "What does this verdict say about Russian justice and circumstantial proof?",
        ],
        preferredBooks: ["Book XII"],
        searchKeywords: [
          "fetyukovitch",
          "fetyukovich",
          "counsel",
          "jury",
          "verdict",
          "defense",
          "guilty",
          "evidence",
          "father",
          "psychology",
          "court",
        ],
        fallbackVoice: {
          opening: "A judicial tragedy! Not a single decisive proof, yet the peasants stood up and struck him down.",
          cadence:
            "We laid bare every contradiction in the prosecution's romance, yet prejudice proved louder than reason. When a courtroom punishes a man's temperament instead of proven fact, justice itself sits in the dock.",
        },
      },
      {
        id: "Dmitry",
        actId: "scene4",
        displayName: "Dmitri Karamazov",
        cyrillicName: "Дмитрий Карамазов",
        landmark: "Courthouse · Prisoner's Dock",
        landmarkCyrillic: "Скамья подсудимых",
        roleBadge: "Town Acquaintance",
        avatar: "/static/avatars/dmitri.png",
        position: [0.0, 0.7, 33.8],
        facingYaw: Math.PI,
        haloQuoteEn: "I swear by God and the dreadful Day of Judgment I am not guilty of my father's blood!",
        haloQuoteRu: "Клянусь Богом, в крови отца моего не виновен!",
        suggestedQuestions: [
          "Mitya, now that the jury has spoken, how can you bear the thought of Siberia?",
          "Will you accept Ivan's plan to escape with Grushenka to America?",
          "Do you hold any hatred left in your heart for Katerina after her testimony?",
        ],
        preferredBooks: ["Book XII", "Epilogue"],
        searchKeywords: [
          "mitya",
          "guilty",
          "siberia",
          "america",
          "grushenka",
          "verdict",
          "prison",
          "escape",
          "blood",
          "innocent",
        ],
        fallbackVoice: {
          opening: "Twenty years in the mines of Siberia... and my heart feels both hollow and strangely calm.",
          cadence:
            "I could bear chains if Grushenka stood beside me, yet how can a Karamazov endure being struck by a guard without losing his soul? Even if I fled to America, my heart would ache every hour for Russia.",
        },
      },
    ],
  },
];

export const ACT_MAP: Record<ActId, ActDefinition> = {
  scene1: ACTS[0],
  scene2: ACTS[1],
  scene3: ACTS[2],
  scene4: ACTS[3],
};

export function getCharacterNode(
  actId: ActId,
  characterId: string
): CharacterNode | undefined {
  return ACT_MAP[actId]?.characters.find((c) => c.id === characterId);
}

export function getAllEncounters(): Array<{
  key: string;
  act: ActDefinition;
  character: CharacterNode;
}> {
  const list: Array<{
    key: string;
    act: ActDefinition;
    character: CharacterNode;
  }> = [];
  for (const act of ACTS) {
    for (const character of act.characters) {
      list.push({
        key: `${act.id}:${character.id}`,
        act,
        character,
      });
    }
  }
  return list;
}
