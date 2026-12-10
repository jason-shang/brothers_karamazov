export type SceneId = "scene1" | "scene2" | "scene3" | "scene4";

export type BuildingStyle =
  | "monastery"
  | "carriage"
  | "tavern-west"
  | "tavern-east"
  | "courtyard"
  | "inn-hall"
  | "inn-side"
  | "lodging"
  | "lane"
  | "parlor"
  | "courthouse-witness"
  | "courthouse-bench"
  | "courthouse-dock";

export interface PassageResult {
  id: string;
  book: string;
  chapter: string;
  excerpt: string;
  ribbonLine: string;
  score: number;
}

export interface CharacterEncounter {
  id: string;
  scene: SceneId;
  character: string; // Exact key in public/characterPrompts.json
  displayName: string;
  russianName: string;
  landmark: string;
  shortLandmark: string;
  roleBadge: string;
  avatar: string;
  position: [number, number]; // [x, z] on the open book spread
  facingAngle: number; // Radians, rotation around Y
  buildingStyle: BuildingStyle;
  accentColor: string;
  interiorGlow: string;
  suggestedPrompts: string[];
  passageBooks: string[];
  passageKeywords: string[];
  openingLine: string;
  fallbackCadence: (query: string, passages: PassageResult[]) => string;
}

export interface ActDefinition {
  id: SceneId;
  roman: string;
  actLabel: string;
  title: string;
  russianTitle: string;
  timeAndPlace: string;
  runningHeaderLeft: string;
  runningHeaderRight: string;
  pageNumbers: [string, string];
  dropCapLeft: string;
  dropCapRight: string;
  leftPageProse: string[];
  rightPageProse: string[];
  leftEpigraphRu: string;
  rightEpigraphRu: string;
  atmosphere: "dusk" | "starlight" | "snowstorm" | "courtroom";
  skyTint: string;
  lampColor: string;
  ambientColor: string;
  foliageColor: string;
  groundInkTint: string;
  bilingualWords: Array<{ ru: string; en: string }>;
  characters: CharacterEncounter[];
}

export const ACTS: ActDefinition[] = [
  {
    id: "scene1",
    roman: "I",
    actLabel: "Act I",
    title: "The Monastery & The Tavern",
    russianTitle: "Монастырь и Трактир",
    timeAndPlace: "Late August · Dusk",
    runningHeaderLeft: "THE BROTHERS KARAMAZOV",
    runningHeaderRight: "BOOKS II, V & VI · MONASTERY & TAVERN",
    pageNumbers: ["xliv", "xlv"],
    dropCapLeft: "T",
    dropCapRight: "W",
    leftEpigraphRu: "«Всякий пред всеми за всех и за всё виноват.»",
    rightEpigraphRu: "«Не бога я не принимаю, Алёша, я только билет ему почтительнейше возвращаю.»",
    leftPageProse: [
      "The monastery stood upon the wooded rise above Skotoprigonyevsk, its golden cupolas catching the last amber light of late August. In the elder's quiet cell, icons glimmered behind beeswax tapers while visitors gathered upon the threshold.",
      "Active love is labour and fortitude, Father Zossima whispered; it is a harsh and dreadful thing compared with love in dreams. Yet even the shameless old buffoon Fyodor Pavlovitch fell to his knees before the elder's piercing gaze before storming into the carriage along the monastery road.",
    ],
    rightPageProse: [
      "We are still young, Alyosha, Ivan murmured across the stained wooden table of the Metropolis Tavern, where the green lamp swung softly over two glasses of tea and the evening streets hummed outside.",
      "Listen to my poem of Seville in the sixteenth century: He came softly, unobserved, and yet all recognized Him. The ninety-year-old Cardinal approaches in the dark prison cell—and asks whether mankind truly desires terrible freedom, or only miracle, mystery, and authority.",
    ],
    atmosphere: "dusk",
    skyTint: "#1a120d",
    lampColor: "#ffbe6b",
    ambientColor: "#634832",
    foliageColor: "#b88940",
    groundInkTint: "#d7c39e",
    bilingualWords: [
      { ru: "Бог", en: "God" },
      { ru: "вера", en: "faith" },
      { ru: "свобода", en: "freedom" },
      { ru: "сомнение", en: "doubt" },
      { ru: "любовь", en: "love" },
      { ru: "чудо", en: "miracle" },
      { ru: "вина", en: "guilt" },
      { ru: "бунт", en: "rebellion" },
    ],
    characters: [
      {
        id: "scene1:Father Zossima",
        scene: "scene1",
        character: "Father Zossima",
        displayName: "Father Zossima",
        russianName: "Старец Зосима",
        landmark: "The Monastery · Father Zossima's Cell",
        shortLandmark: "Zossima's Cell",
        roleBadge: "Monastery Visitor",
        avatar: "/static/avatars/zosima.png",
        position: [-3.9, -1.6],
        facingAngle: 0.35,
        buildingStyle: "monastery",
        accentColor: "#e6b85c",
        interiorGlow: "#ffb957",
        suggestedPrompts: [
          "Father, how can one learn to practice active love when the heart grows cold?",
          "Why did you tell Fyodor Pavlovich above all not to lie to himself?",
          "Tell me of your brother Markel and why each of us is responsible for all.",
        ],
        passageBooks: ["Book VI", "Book II"],
        passageKeywords: ["zossima", "active love", "responsible", "markel", "elder", "forgiveness", "duel", "monk"],
        openingLine:
          "Peace be with you, dear friend. Draw closer to the lamp—my body grows frail, yet my heart is full and glad to speak with you.",
        fallbackCadence: (query, passages) => {
          const quote = passages[0]?.ribbonLine;
          return `My dear visitor, do not fear the heaviness of your question${query ? ` concerning "${query.slice(0, 48)}"` : ""}. Remember what my brother Markel taught me before his passing: every one of us is truly responsible to all men for all men and everything. Active love is a harsh and patient labour, not a fleeting dream—begin by not lying to yourself, and forgive even the smallest slight.${quote ? ` As the open page recalls: "${quote}"` : ""}`;
        },
      },
      {
        id: "scene1:Fyodor",
        scene: "scene1",
        character: "Fyodor",
        displayName: "Fyodor Pavlovich",
        russianName: "Фёдор Павлович",
        landmark: "Monastery Road · Ivan's Carriage",
        shortLandmark: "Ivan's Carriage",
        roleBadge: "Carriage Companion",
        avatar: "/static/avatars/fyodor.png",
        position: [-2.15, 1.55],
        facingAngle: 0.2,
        buildingStyle: "carriage",
        accentColor: "#d97742",
        interiorGlow: "#ff9a52",
        suggestedPrompts: [
          "Why did you crash the Father Superior's dinner after bowing to Zossima?",
          "Did Father Zossima truly see through your buffoonery back in his cell?",
          "Are you really going to pull Alyosha out of the monastery tonight?",
        ],
        passageBooks: ["Book II", "Book I"],
        passageKeywords: ["fyodor", "buffoon", "carriage", "dinner", "superior", "diderot", "scandal", "shame"],
        openingLine:
          "Ha! Climb in, climb in before the monks curse the wheels! Did you see their faces at the Father Superior's table?",
        fallbackCadence: (query, passages) => {
          const quote = passages[0]?.ribbonLine;
          return `Heh-heh, you ask me about ${query ? `"${query.slice(0, 46)}"` : "my little scandal"}? They think old Fyodor Pavlovitch is merely a shameless jester—so why not play the part to perfection! Still, I confess to you in confidence: that elder Zossima looked straight through my bones. "Above all, don't lie to yourself," he said. Bah—drive on, coachman!${quote ? ` Even the chronicle remembers: "${quote}"` : ""}`;
        },
      },
      {
        id: "scene1:Ivan-roleplay",
        scene: "scene1",
        character: "Ivan-roleplay",
        displayName: "Ivan Karamazov",
        russianName: "Иван Карамазов",
        landmark: "The Metropolis Tavern",
        shortLandmark: "Metropolis · Ivan",
        roleBadge: "Roleplaying as Alyosha",
        avatar: "/static/avatars/ivan.png",
        position: [2.2, -0.85],
        facingAngle: -0.32,
        buildingStyle: "tavern-west",
        accentColor: "#d49b4b",
        interiorGlow: "#ffaa4c",
        suggestedPrompts: [
          "Ivan, why did the Grand Inquisitor believe humanity cannot bear Christ's gift of freedom?",
          "Your poem is a praise of Jesus, not a blame of Him—why did He only kiss the Inquisitor?",
          "If you return your ticket to God's harmony, how can you still love the sticky little leaves in spring?",
        ],
        passageBooks: ["Book V"],
        passageKeywords: ["inquisitor", "freedom", "bread", "rebellion", "harmony", "seville", "miracle", "kiss", "ticket"],
        openingLine:
          "Sit down, Alyosha. Let us order more tea—I have been waiting to tell you my poem of the Grand Inquisitor, and I want your honest answer.",
        fallbackCadence: (query, passages) => {
          const quote = passages[0]?.ribbonLine;
          return `Look at me, Alyosha. You press me on ${query ? `"${query.slice(0, 48)}"` : "freedom and suffering"}, yet think of the ninety-year-old Cardinal in Seville: mankind is weak and rebellious, terrified of the burden of free conscience. Feed them earthly bread, soothe them with miracle, mystery, and authority, and they will lay their freedom at your feet—or so my Inquisitor argues. Tell me, brother: why did the Prisoner answer him only with a silent kiss?${quote ? ` Look to the page itself: "${quote}"` : ""}`;
        },
      },
      {
        id: "scene1:Alyosha-roleplay",
        scene: "scene1",
        character: "Alyosha-roleplay",
        displayName: "Alyosha Karamazov",
        russianName: "Алёша Карамазов",
        landmark: "The Metropolis Tavern",
        shortLandmark: "Metropolis · Alyosha",
        roleBadge: "Roleplaying as Ivan",
        avatar: "/static/avatars/alyosha.png",
        position: [4.25, 1.35],
        facingAngle: -0.45,
        buildingStyle: "tavern-east",
        accentColor: "#c8a96e",
        interiorGlow: "#ffcb78",
        suggestedPrompts: [
          "Alyosha, would you consent to build human happiness upon the unavenged tears of one tortured child?",
          "Why do you call my Grand Inquisitor absurd—isn't bread surer than freedom?",
          "Do you think the kiss on the old man's bloodless lips actually changed anything?",
        ],
        passageBooks: ["Book V"],
        passageKeywords: ["alyosha", "inquisitor", "kiss", "freedom", "love", "brother", "poem", "christ"],
        openingLine:
          "Ivan, my heart is aching from your poem—yet even in your rebellion, I hear a longing for love that you cannot silence.",
        fallbackCadence: (query, passages) => {
          const quote = passages[0]?.ribbonLine;
          return `Brother Ivan, when you ask ${query ? `"${query.slice(0, 48)}"` : "whether men choose security over freedom"}, I feel how deeply your own heart is torn. Your Inquisitor does not believe in God—that is his whole secret! Without love, freedom looks like a curse; yet Christ's silent kiss burns in the old man's heart precisely because love cannot be conquered by coercion.${quote ? ` Remember what is written here: "${quote}"` : ""}`;
        },
      },
    ],
  },
  {
    id: "scene2",
    roman: "II",
    actLabel: "Act II",
    title: "Cana of Galilee & Mokroe",
    russianTitle: "Кана Галилейская и Мокрое",
    timeAndPlace: "Night After Zossima's Death",
    runningHeaderLeft: "THE BROTHERS KARAMAZOV",
    runningHeaderRight: "BOOKS VII, VIII & IX · CANA & MOKROE",
    pageNumbers: ["cxcviii", "cxcix"],
    dropCapLeft: "T",
    dropCapRight: "A",
    leftEpigraphRu: "«Он пал на землю слабым юношей, а встал твёрдым на всю жизнь бойцом.»",
    rightEpigraphRu: "«Митя, голубчик, я ведь и вправду тебя полюбила!»",
    leftPageProse: [
      "The vault of heaven, full of soft, shining stars, stretched vast and fathomless above the monastery courtyard. The silence of earth seemed to melt into the silence of the heavens, and the mystery of earth was one with the mystery of the stars.",
      "Alyosha stood, gazed, and suddenly threw himself down on the earth. He did not know why he embraced it, weeping rapturously and watering it with his tears—for the dream of Cana of Galilee and Grushenka's onion had renewed his soul forever.",
    ],
    rightPageProse: [
      "At Mokroe the tavern windows blazed crimson against the night mist. Gypsy chorus songs, champagne corks, and wild laughter shook the rafters of the inn while Dmitry stood trembling between terrible guilt and sudden, incandescent joy.",
      "Grushenka saw through the cold phantom of her former officer and turned to Mitya with fierce remorse and awakening love. In the side room, exhausted from questioning, Mitya dreamed of the weeping babe in the burnt-out steppe.",
    ],
    atmosphere: "starlight",
    skyTint: "#0c111d",
    lampColor: "#f0a958",
    ambientColor: "#334466",
    foliageColor: "#5c708a",
    groundInkTint: "#c6c8d2",
    bilingualWords: [
      { ru: "звёзды", en: "stars" },
      { ru: "земля", en: "earth" },
      { ru: "луковка", en: "onion" },
      { ru: "радость", en: "joy" },
      { ru: "любовь", en: "love" },
      { ru: "вина", en: "guilt" },
      { ru: "дитё", en: "the babe" },
      { ru: "прощение", en: "forgiveness" },
    ],
    characters: [
      {
        id: "scene2:Alyosha",
        scene: "scene2",
        character: "Alyosha",
        displayName: "Alyosha Karamazov",
        russianName: "Алёша Карамазов",
        landmark: "Monastery Courtyard · Beneath the Stars",
        shortLandmark: "Monastery Courtyard",
        roleBadge: "Town Acquaintance",
        avatar: "/static/avatars/alyosha.png",
        position: [-3.5, -0.35],
        facingAngle: 0.38,
        buildingStyle: "courtyard",
        accentColor: "#9ec5f0",
        interiorGlow: "#ffd38a",
        suggestedPrompts: [
          "Alyosha, why are you weeping and kissing the earth beneath the stars tonight?",
          "How did Grushenka's tale of the little onion restore your faith after the elder's decay?",
          "What did Father Zossima say to you in your dream of the wedding at Cana?",
        ],
        passageBooks: ["Book VII"],
        passageKeywords: ["cana", "galilee", "stars", "earth", "onion", "zossima", "kissed", "grushenka", "wept"],
        openingLine:
          "Look up at the Milky Way—do you feel it? It is as though threads from all those innumerable worlds of God met at once in my soul.",
        fallbackCadence: (query, passages) => {
          const quote = passages[0]?.ribbonLine;
          return `Forgive my tears—they are tears of rapture, not despair. Earlier I was bitter and rebellious when Father Zossima's body showed corruption, yet Grushenka gave me an onion of true compassion, and in my dream of Cana of Galilee the elder called me to gladness. About ${query ? `"${query.slice(0, 48)}"` : "this night"}: I only know I must go out into the world now, forgiving everyone and everything.${quote ? ` Listen to the open page: "${quote}"` : ""}`;
        },
      },
      {
        id: "scene2:Grushenka",
        scene: "scene2",
        character: "Grushenka",
        displayName: "Grushenka",
        russianName: "Грушенька",
        landmark: "The Inn at Mokroe · Feast Hall",
        shortLandmark: "Mokroe · Feast Hall",
        roleBadge: "Mokroe Guest",
        avatar: "/static/avatars/grushenka.png",
        position: [2.25, -1.2],
        facingAngle: -0.25,
        buildingStyle: "inn-hall",
        accentColor: "#d65a5a",
        interiorGlow: "#ff9b5e",
        suggestedPrompts: [
          "Grushenka, when did you realize the Polish officer was not the man you waited five years for?",
          "What changed in your heart after Alyosha visited you and heard your story of the onion?",
          "Why are you toasted in joy and yet weeping over your past sins tonight?",
        ],
        passageBooks: ["Book VIII", "Book VII"],
        passageKeywords: ["grushenka", "mokroe", "onion", "polish", "officer", "mitya", "falcon", "forgive", "champagne"],
        openingLine:
          "Come, sit beside me and raise a glass! I waited five bitter years for a phantom—and only tonight did my eyes truly open.",
        fallbackCadence: (query, passages) => {
          const quote = passages[0]?.ribbonLine;
          return `Ah, my dear guest, you ask me about ${query ? `"${query.slice(0, 48)}"` : "my wild heart tonight"}! All evening I thought I was wicked beyond redemption—only fit to give away a single little onion in my whole life. Then Alyosha looked at me as a sister, and here at Mokroe that cold Pole broke the spell in a single glance. It is Mitya—my reckless, noble falcon—whom I truly love, and I would work the fields with him to atone!${quote ? ` The page remembers: "${quote}"` : ""}`;
        },
      },
      {
        id: "scene2:Dmitry",
        scene: "scene2",
        character: "Dmitry",
        displayName: "Dmitri Karamazov",
        russianName: "Дмитрий Карамазов",
        landmark: "The Inn at Mokroe · Side Room",
        shortLandmark: "Mokroe · Side Room",
        roleBadge: "Town Acquaintance",
        avatar: "/static/avatars/dmitri.png",
        position: [4.05, 1.45],
        facingAngle: -0.45,
        buildingStyle: "inn-side",
        accentColor: "#d98b43",
        interiorGlow: "#ffaa5c",
        suggestedPrompts: [
          "Mitya, tell me about the dream of the starving babe that woke you during the questioning.",
          "The prosecutors swear you spent three thousand roubles stolen from your father—what is the truth?",
          "Even surrounded by accusations, why do you say a new man has risen within you?",
        ],
        passageBooks: ["Book IX", "Book VIII"],
        passageKeywords: ["babe", "dream", "mokroe", "three thousand", "prosecutor", "grigory", "grushenka", "blood", "innocent"],
        openingLine:
          "Brother—stay a moment! I have just woken from a dream so piercing my whole chest is burning, though they are ready to drag me off in chains.",
        fallbackCadence: (query, passages) => {
          const quote = passages[0]?.ribbonLine;
          return `Listen to me—I am no parricide, before God I swear my father's blood is not on my hands! You ask about ${query ? `"${query.slice(0, 46)}"` : "this nightmare at Mokroe"}, yet all I can see right now is that dream I just had: a burnt-out village, peasant women thin as shadows, and a shivering little babe crying in its mother's arms. Why is the babe crying? I want to suffer—I want to accept suffering so I may be purified for Grushenka and for all men!${quote ? ` Even here the text echoes: "${quote}"` : ""}`;
        },
      },
    ],
  },
  {
    id: "scene3",
    roman: "III",
    actLabel: "Act III",
    title: "The Winter Storm & The Nightmare",
    russianTitle: "Метель и Кошмар",
    timeAndPlace: "Snowy Eve Before the Trial",
    runningHeaderLeft: "THE BROTHERS KARAMAZOV",
    runningHeaderRight: "BOOK XI · BROTHER IVAN FYODOROVITCH",
    pageNumbers: ["ccclx", "ccclxi"],
    dropCapLeft: "T",
    dropCapRight: "H",
    leftEpigraphRu: "«Вы главный убивец и есть, а я только ваш приспешник... ведь всё позволено.»",
    rightEpigraphRu: "«Ты — ложь, ты — болезнь моя, ты — призрак... ты — я, сам я, только с другою рожею!»",
    leftPageProse: [
      "The snowstorm raged through the wooden lanes of Skotoprigonyevsk on the eve of Dmitri's trial. In Marya Kondratyevna's stifling cottage, Smerdyakov drew the three thousand roubles from his white stocking and fixed Ivan with cold, venomous triumph.",
      "You are the real murderer, Smerdyakov whispered; I was only your faithful servant who took your word that without God all is permitted. Staggering back into the blinding blizzard, Ivan wrestled with guilt, pride, and the rising fever in his brain.",
    ],
    rightPageProse: [
      "He was sitting on the opposite sofa in Ivan's candlelit parlor—a somewhat shabby Russian gentleman of a certain age, with a frayed check coat and an infuriatingly polite smile. You are my hallucination, Ivan hissed; you are the incarnation of my own stupidest thoughts.",
      "Je pense, donc je suis, the visitor chuckled softly, crossing his legs as the hearth crackled against the winter wind. I am a sort of phantom in life who has lost all beginning and end—doomed to play the indispensable negative in the universe.",
    ],
    atmosphere: "snowstorm",
    skyTint: "#0c121a",
    lampColor: "#e69f5c",
    ambientColor: "#465870",
    foliageColor: "#cbd6e2",
    groundInkTint: "#b8c3cf",
    bilingualWords: [
      { ru: "всё позволено", en: "all is permitted" },
      { ru: "совесть", en: "conscience" },
      { ru: "призрак", en: "phantom" },
      { ru: "вина", en: "guilt" },
      { ru: "сомнение", en: "doubt" },
      { ru: "безумие", en: "madness" },
      { ru: "гордость", en: "pride" },
      { ru: "метель", en: "snowstorm" },
    ],
    characters: [
      {
        id: "scene3:Smerdyakov",
        scene: "scene3",
        character: "Smerdyakov",
        displayName: "Pavel Smerdyakov",
        russianName: "Павел Смердяков",
        landmark: "Marya Kondratyevna's Lodging",
        shortLandmark: "Smerdyakov's Lodging",
        roleBadge: "Town Acquaintance",
        avatar: "/static/avatars/smerdyakov.png",
        position: [-4.05, -0.95],
        facingAngle: 0.42,
        buildingStyle: "lodging",
        accentColor: "#7ea88e",
        interiorGlow: "#b5d198",
        suggestedPrompts: [
          "Smerdyakov, why did you hand the three thousand roubles back to Ivan just now?",
          "Do you truly believe Ivan's phrase 'all is permitted' makes him the real murderer?",
          "Why have you tied that rope to the beam—what happened to your dream of Paris?",
        ],
        passageBooks: ["Book XI"],
        passageKeywords: ["smerdyakov", "permitted", "murderer", "stocking", "money", "three thousand", "paris", "servant"],
        openingLine:
          "You need not stare at the bench or the beam. Ivan Fyodorovitch has just left with the banknotes—he is too clever by half, and far too cowardly.",
        fallbackCadence: (query, passages) => {
          const quote = passages[0]?.ribbonLine;
          return `Hmph. You come in here asking about ${query ? `"${query.slice(0, 48)}"` : "what was done"} as though any of the Karamazovs were better than a lackey. Ivan Fyodorovitch taught me himself that if there is no infinite God, then there is no virtue, and everything is lawful. He wanted the old man dead and ran off to Chermashnya—I merely had the nerve to act. As for tomorrow's court, let him try confessing without a single witness left alive.${quote ? ` Read it on the page: "${quote}"` : ""}`;
        },
      },
      {
        id: "scene3:Ivan",
        scene: "scene3",
        character: "Ivan",
        displayName: "Ivan Karamazov",
        russianName: "Иван Карамазов",
        landmark: "Snowy Lane in Skotoprigonyevsk",
        shortLandmark: "Snowy Lane",
        roleBadge: "Town Acquaintance",
        avatar: "/static/avatars/ivan.png",
        position: [-1.75, 1.5],
        facingAngle: 0.15,
        buildingStyle: "lane",
        accentColor: "#8eb2d4",
        interiorGlow: "#d9c298",
        suggestedPrompts: [
          "Ivan, you are trembling in the blizzard—what did Smerdyakov just confess to you?",
          "Are you truly going to walk into the courtroom tomorrow and accuse yourself?",
          "Did you really believe 'all is permitted', or are you only discovering your conscience now?",
        ],
        passageBooks: ["Book XI"],
        passageKeywords: ["ivan", "snow", "smerdyakov", "guilt", "murderer", "madness", "conscience", "peasant", "trial"],
        openingLine:
          "The wind cuts like glass... Tell me plainly: if a man wishes for a death and walks away so it may happen, is he not the murderer?",
        fallbackCadence: (query, passages) => {
          const quote = passages[0]?.ribbonLine;
          return `Stop—let the snow hit my face so I know I am awake. You ask about ${query ? `"${query.slice(0, 48)}"` : "what Smerdyakov told me"}? He showed me the three thousand roubles and laughed in my teeth—told me I was the chief murderer because I taught him everything is permitted! Tomorrow I will go to the court, swallow my miserable pride, and tell the truth—even if my own mind splits in two before sunrise.${quote ? ` The page itself burns with it: "${quote}"` : ""}`;
        },
      },
      {
        id: "scene3:Ivan's Devil",
        scene: "scene3",
        character: "Ivan's Devil",
        displayName: "The Gentleman (Ivan's Devil)",
        russianName: "Чёрт Ивана",
        landmark: "Ivan's Parlor · Opposite the Couch",
        shortLandmark: "Ivan's Parlor",
        roleBadge: "Roleplaying as Ivan",
        avatar: "/static/avatars/devil.png",
        position: [3.35, -0.35],
        facingAngle: -0.38,
        buildingStyle: "parlor",
        accentColor: "#b84b44",
        interiorGlow: "#ff8c52",
        suggestedPrompts: [
          "You are nothing but a feverish hallucination—my own base thoughts wearing a shabby coat!",
          "Why do you keep bringing up my old essay on the Geological Cataclysm?",
          "Answer me directly: does God exist, or are you only mocking my desire to believe?",
        ],
        passageBooks: ["Book XI"],
        passageKeywords: ["devil", "nightmare", "hallucination", "cataclysm", "gentleman", "sofa", "existence", "hosanna"],
        openingLine:
          "Ah, mon cher Ivan, don't throw a glass at me—I caught a chill crossing interstellar space without an overcoat just to chat with you.",
        fallbackCadence: (query, passages) => {
          const quote = passages[0]?.ribbonLine;
          return `Mais voyons, Ivan, why such irritation over ${query ? `"${query.slice(0, 46)}"` : "a polite evening call"}? Call me your hallucination if it flatters your pride—yet you know very well you are half-hoping I am real, because if the devil exists, perhaps God does too! Remember your splendid little poem on the Geological Cataclysm: once mankind destroys the idea of God, the man-god may leap over every moral barrier. Only—what a pity your conscience still aches, n'est-ce pas?${quote ? ` Even your own page records it: "${quote}"` : ""}`;
        },
      },
    ],
  },
  {
    id: "scene4",
    roman: "IV",
    actLabel: "Act IV",
    title: "The Courtroom",
    russianTitle: "Судебная Ошибка",
    timeAndPlace: "The Trial of Dmitri Karamazov",
    runningHeaderLeft: "THE BROTHERS KARAMAZOV",
    runningHeaderRight: "BOOK XII · A JUDICIAL ERROR",
    pageNumbers: ["cdlxii", "cdlxiii"],
    dropCapLeft: "T",
    dropCapRight: "G",
    leftEpigraphRu: "«Да, виновен! — прозвучал приговор, и роковая ошибка совершилась.»",
    rightEpigraphRu: "«Лучше оправдать десять виновных, чем осудить одного невинного!»",
    leftPageProse: [
      "The district courthouse of Skotoprigonyevsk was packed to the galleries under tall mahogany arches and brass sconces. Ladies leaned forward with lorgnettes while the fate of Dmitri Karamazov balanced on a knife-edge.",
      "In a sudden catastrophic outburst after Ivan collapsed in delirium, Katerina Ivanovna produced Dmitri's drunken letter—offering 'mathematical proof' of his guilt to shield Ivan, and instantly shattering both her own honor and Mitya's last hope.",
    ],
    rightPageProse: [
      "Fetyukovich, the celebrated defense counsel from Petersburg, rose with dazzling eloquence to dismantle every circumstantial thread—warning the peasant jurors that an innocent man must never be crushed by a mere romance of suspicion.",
      "Yet the verdict fell like iron: Guilty, without mercy. At the prisoner's dock, Dmitri stood pale and strangely calm, dreaming of Siberia, of Russia his motherland, and of Grushenka's faithful heart.",
    ],
    atmosphere: "courtroom",
    skyTint: "#12100f",
    lampColor: "#f2c179",
    ambientColor: "#54483f",
    foliageColor: "#9c958b",
    groundInkTint: "#cfc5b4",
    bilingualWords: [
      { ru: "суд", en: "judgment" },
      { ru: "истина", en: "truth" },
      { ru: "вина", en: "guilt" },
      { ru: "милосердие", en: "mercy" },
      { ru: "честь", en: "honor" },
      { ru: "Сибирь", en: "Siberia" },
      { ru: "жертва", en: "sacrifice" },
      { ru: "свобода", en: "freedom" },
    ],
    characters: [
      {
        id: "scene4:Katerina",
        scene: "scene4",
        character: "Katerina",
        displayName: "Katerina Ivanovna",
        russianName: "Катерина Ивановна",
        landmark: "Courthouse · Outside the Witness Stand",
        shortLandmark: "Witness Stand",
        roleBadge: "Courthouse Observer",
        avatar: "/static/avatars/katerina.png",
        position: [-3.55, 0.55],
        facingAngle: 0.4,
        buildingStyle: "courthouse-witness",
        accentColor: "#c95b68",
        interiorGlow: "#f5b882",
        suggestedPrompts: [
          "Katerina Ivanovna, why did you hand the court Dmitri's letter after defending him so fiercely?",
          "Was it pride toward Dmitri—or love for Ivan—that drove you to ruin yourself before the gallery?",
          "Can you ever forgive yourself now that your 'mathematical proof' sealed his conviction?",
        ],
        passageBooks: ["Book XII"],
        passageKeywords: ["katerina", "letter", "mathematical", "witness", "catastrophe", "ivan", "five thousand", "hysterical"],
        openingLine:
          "Do not look at me with pity—I have destroyed him, and I have destroyed myself before the whole town, only to save Ivan...",
        fallbackCadence: (query, passages) => {
          const quote = passages[0]?.ribbonLine;
          return `Please—my hands are still shaking. You ask me about ${query ? `"${query.slice(0, 48)}"` : "what I did at the witness stand"}! First I laid down my own reputation to prove Dmitri's nobility; then I saw Ivan breaking before the judges to save his brother, and madness seized me. I threw that fatal drunken letter onto the table as "mathematical proof"—knowing in my own tortured heart who I truly love, and now an innocent man is condemned by my hand!${quote ? ` The court record cuts like a blade: "${quote}"` : ""}`;
        },
      },
      {
        id: "scene4:Fetyukovich",
        scene: "scene4",
        character: "Fetyukovich",
        displayName: "Fetyukovich",
        russianName: "Фетюкович",
        landmark: "Courthouse · Defense Bench",
        shortLandmark: "Defense Bench",
        roleBadge: "Courthouse Observer",
        avatar: "/static/avatars/fetyukovich.png",
        position: [0.1, -2.05],
        facingAngle: 0,
        buildingStyle: "courthouse-bench",
        accentColor: "#d4af5f",
        interiorGlow: "#ffcb78",
        suggestedPrompts: [
          "Counselor, how could the peasant jury ignore every hole you tore in the prosecution's case?",
          "Do you believe your argument about Fyodor's failure as a father backfired with the jurors?",
          "What does this verdict say about justice and mercy in Russia today?",
        ],
        passageBooks: ["Book XII"],
        passageKeywords: ["fetyukovich", "defense", "jury", "verdict", "murder", "father", "innocent", "troika", "circumstantial"],
        openingLine:
          "A judicial error—plain, unadorned, and catastrophic. Twelve men looked past reason, past doubt, and even past mercy.",
        fallbackCadence: (query, passages) => {
          const quote = passages[0]?.ribbonLine;
          return `My dear observer, consider ${query ? `"${query.slice(0, 48)}"` : "this astonishing verdict"} with a cool head. There was no proven robbery, no verified sum, no eyewitness to the blow—only a theatrical romance constructed by the prosecutor! I reminded those jurors that it is better to acquit ten guilty men than to crush one innocent soul, yet prejudice outweighed evidence. Our peasants stood firm—and sealed a tragic miscarriage of justice.${quote ? ` Even the chronicle notes: "${quote}"` : ""}`;
        },
      },
      {
        id: "scene4:Dmitry",
        scene: "scene4",
        character: "Dmitry",
        displayName: "Dmitri Karamazov",
        russianName: "Дмитрий Карамазов",
        landmark: "Courthouse · Prisoner's Dock",
        shortLandmark: "Prisoner's Dock",
        roleBadge: "Town Acquaintance",
        avatar: "/static/avatars/dmitri.png",
        position: [3.55, 0.55],
        facingAngle: -0.4,
        buildingStyle: "courthouse-dock",
        accentColor: "#c9854c",
        interiorGlow: "#f2a663",
        suggestedPrompts: [
          "Mitya, how are you bearing the jury's verdict—are you truly prepared for Siberia?",
          "Would you really take Ivan's escape plan to flee with Grushenka to America?",
          "Do you still hold anger toward Katerina for producing your letter in court?",
        ],
        passageBooks: ["Book XII", "Epilogue"],
        passageKeywords: ["siberia", "america", "verdict", "guilty", "escape", "grushenka", "katerina", "innocent", "motherland"],
        openingLine:
          "The iron door has clanged shut, friend. Guilty, without mercy—and yet I feel a strange, quiet ache instead of rage.",
        fallbackCadence: (query, passages) => {
          const quote = passages[0]?.ribbonLine;
          return `Look at me—convicted of my father's blood when I am innocent of it! You ask about ${query ? `"${query.slice(0, 48)}"` : "what lies ahead"}: twenty years in the mines of Siberia? My proud heart could never survive the lash without striking back—yet for Grushenka I could endure anything, except losing her. Ivan whispers of fleeing to America, though how could a Russian bear to live forever away from his own soil?${quote ? ` Listen to how the page speaks of it: "${quote}"` : ""}`;
        },
      },
    ],
  },
];

export const ALL_ENCOUNTERS: CharacterEncounter[] = ACTS.flatMap((act) => act.characters);

export function getActById(sceneId: SceneId): ActDefinition {
  return ACTS.find((a) => a.id === sceneId) ?? ACTS[0];
}

export function getEncounter(scene: SceneId, character: string): CharacterEncounter | undefined {
  return ALL_ENCOUNTERS.find((e) => e.scene === scene && e.character === character);
}
