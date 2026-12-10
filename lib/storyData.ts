import characterPrompts from "@/public/characterPrompts.json";

export type SceneId = "scene1" | "scene2" | "scene3" | "scene4";

export type ParticleStyle = "goldDust" | "fireflies" | "snow" | "winterDust";

export type InteriorTheme =
  | "zossimaCell"
  | "carriage"
  | "tavernIvan"
  | "tavernAlyosha"
  | "canaStars"
  | "mokroeFeast"
  | "mokroeSide"
  | "smerdyakovGarret"
  | "snowyLane"
  | "ivanParlor"
  | "courtWitness"
  | "courtDefense"
  | "courtDock";

export interface Encounter {
  /** Unique identifier across the whole novel: `${scene}:${character}` */
  id: string;
  scene: SceneId;
  /** Exact character key expected by /api/chat and public/characterPrompts.json */
  character: string;
  /** Literary display name shown in the UI and stage nameplate */
  displayName: string;
  /** Short pill label for the bottom dock */
  shortLabel: string;
  /** Exact canon landmark */
  landmark: string;
  /** Specific sub-location / room */
  sublocation: string;
  /** Chronological moment */
  timeLabel: string;
  /** Role badge shown to clarify user perspective */
  roleBadge: string;
  /** Whether the user is stepping into a named character's shoes */
  isRoleplay: boolean;
  /** Concise summary for tooltips and Story Order checklist */
  contextSummary: string;
  /** Exact scene-framing prompt from public/characterPrompts.json */
  scenePrompt: string;
  /** Portrait asset path under /static/avatars */
  avatarUrl: string;
  /** 3 tailored opening prompts grounded in this exact moment */
  suggestedPrompts: string[];
  /** Atmospheric in-world reflection shown if /api/chat fails locally */
  fallbackAside: string;
  /** Stage accent color */
  accentHex: string;
  /** Interior diorama vignette theme */
  interiorTheme: InteriorTheme;
  /** Chronological order index 1..13 */
  order: number;
}

export interface ActAtmosphere {
  bgHex: string;
  fogHex: string;
  keyLightHex: string;
  keyLightIntensity: number;
  fillLightHex: string;
  fillLightIntensity: number;
  rimLightHex: string;
  pageTintHex: string;
  pageInkHex: string;
  pageAccentHex: string;
  particleStyle: ParticleStyle;
  particleHex: string;
}

export interface ActDefinition {
  id: SceneId;
  index: number;
  roman: "I" | "II" | "III" | "IV";
  shortTitle: string;
  fullTitle: string;
  russianTitle: string;
  timePeriod: string;
  bookCitation: string;
  epigraph: string;
  leftPageCaption: string;
  rightPageCaption: string;
  atmosphere: ActAtmosphere;
  encounters: Encounter[];
}

type PromptMap = Record<string, Record<string, { system: string; user: string }>>;
const PROMPTS = characterPrompts as PromptMap;

function getScenePrompt(scene: SceneId, character: string): string {
  return PROMPTS[scene]?.[character]?.user ?? "";
}

export const ACTS: ActDefinition[] = [
  {
    id: "scene1",
    index: 0,
    roman: "I",
    shortTitle: "The Monastery",
    fullTitle: "The Monastery & The Tavern",
    russianTitle: "Монастырь и Трактир",
    timePeriod: "Late August · Dusk",
    bookCitation: "Books I–V · Late August, Dusk",
    epigraph: "“Each of us is responsible to all, for all, and for everything.”",
    leftPageCaption: "THE HERMITAGE & THE CARRIAGE ROAD",
    rightPageCaption: "THE METROPOLIS TAVERN",
    atmosphere: {
      bgHex: "#140c08",
      fogHex: "#1b100a",
      keyLightHex: "#ffcf8b",
      keyLightIntensity: 2.35,
      fillLightHex: "#6e5a7a",
      fillLightIntensity: 0.72,
      rimLightHex: "#f59d4a",
      pageTintHex: "#efe2c6",
      pageInkHex: "#3a271a",
      pageAccentHex: "#9e7333",
      particleStyle: "goldDust",
      particleHex: "#f5d38c",
    },
    encounters: [
      {
        id: "scene1:Father Zossima",
        scene: "scene1",
        character: "Father Zossima",
        displayName: "Father Zossima",
        shortLabel: "Zossima",
        landmark: "The Monastery",
        sublocation: "Zossima's Cell",
        timeLabel: "Late August · Dusk",
        roleBadge: "Monastery Visitor",
        isRoleplay: false,
        contextSummary:
          "Zossima on his deathbed sharing parting wisdom, memories of his brother Markel, and the path of active love.",
        scenePrompt: getScenePrompt("scene1", "Father Zossima"),
        avatarUrl: "/static/avatars/zosima.png",
        suggestedPrompts: [
          "Elder, how can one learn to love humanity when the world feels so cruel?",
          "Tell me of your brother Markel—what changed in you during his final spring?",
          "What do you mean when you say each of us is guilty before all and for all?",
        ],
        fallbackAside:
          "The tallow taper flickers gently beside the elder's pillow as incense drifts through the quiet cell.",
        accentHex: "#e6b85c",
        interiorTheme: "zossimaCell",
        order: 1,
      },
      {
        id: "scene1:Fyodor",
        scene: "scene1",
        character: "Fyodor",
        displayName: "Fyodor Pavlovich",
        shortLabel: "Fyodor",
        landmark: "Monastery Road",
        sublocation: "Ivan's Carriage",
        timeLabel: "Late August · After the Scandal",
        roleBadge: "Carriage Companion",
        isRoleplay: false,
        contextSummary:
          "Riding away after Fyodor's buffoonish scandal at the monastery dinner with Father Superior.",
        scenePrompt: getScenePrompt("scene1", "Fyodor"),
        avatarUrl: "/static/avatars/fyodor.png",
        suggestedPrompts: [
          "Why did you go back to crash the Father Superior's dinner after Zossima moved you so deeply?",
          "Do you truly intend to pull Alyosha away from the monastery?",
          "Are you not afraid of what Dmitri might do over Grushenka?",
        ],
        fallbackAside:
          "The carriage springs creak along the dusty birch lane while Fyodor chuckles darkly under his breath.",
        accentHex: "#c95e3a",
        interiorTheme: "carriage",
        order: 2,
      },
      {
        id: "scene1:Ivan-roleplay",
        scene: "scene1",
        character: "Ivan-roleplay",
        displayName: "Ivan Karamazov",
        shortLabel: "Ivan (Tavern)",
        landmark: "The Metropolis Tavern",
        sublocation: "Corner Booth · Across the Table",
        timeLabel: "Late August · Evening",
        roleBadge: "Roleplaying as Alyosha",
        isRoleplay: true,
        contextSummary:
          "Right after Ivan recites The Grand Inquisitor; question him as Alyosha across the tavern table.",
        scenePrompt: getScenePrompt("scene1", "Ivan-roleplay"),
        avatarUrl: "/static/avatars/ivan.png",
        suggestedPrompts: [
          "Your poem is in praise of Jesus, Ivan, not in blame of Him—why does the Inquisitor think freedom is a curse?",
          "How can you say you return your ticket to God's harmony when you still love the sticky little leaves in spring?",
          "If there is no immortality and all is permitted, how will you live with that, brother?",
        ],
        fallbackAside:
          "The tavern organ drones faintly behind the partition as Ivan leans forward over his untasted glass of tea.",
        accentHex: "#d99b4e",
        interiorTheme: "tavernIvan",
        order: 3,
      },
      {
        id: "scene1:Alyosha-roleplay",
        scene: "scene1",
        character: "Alyosha-roleplay",
        displayName: "Alyosha Karamazov",
        shortLabel: "Alyosha (Tavern)",
        landmark: "The Metropolis Tavern",
        sublocation: "Corner Booth · Opposite Ivan",
        timeLabel: "Late August · Evening",
        roleBadge: "Roleplaying as Ivan",
        isRoleplay: true,
        contextSummary:
          "Challenge Alyosha's faith as Ivan immediately after reciting The Grand Inquisitor.",
        scenePrompt: getScenePrompt("scene1", "Alyosha-roleplay"),
        avatarUrl: "/static/avatars/alyosha.png",
        suggestedPrompts: [
          "Tell me honestly, Alyosha: would you consent to build human happiness on the unavenged tears of one tortured child?",
          "Why did your Christ remain silent before the Grand Inquisitor and only kiss him?",
          "Do you truly believe the Karamazov force within us can endure without faith?",
        ],
        fallbackAside:
          "Alyosha listens intently across the candlelit tavern table, his eyes luminous with quiet grief and compassion.",
        accentHex: "#e3c57a",
        interiorTheme: "tavernAlyosha",
        order: 4,
      },
    ],
  },
  {
    id: "scene2",
    index: 1,
    roman: "II",
    shortTitle: "Cana & Mokroe",
    fullTitle: "Cana of Galilee & Mokroe",
    russianTitle: "Кана Галилейская и Мокрое",
    timePeriod: "Night After Zossima's Death",
    bookCitation: "Books VII–IX · Night After Zossima's Death",
    epigraph: "“He fell upon the earth a weak youth, and rose up a resolute fighter.”",
    leftPageCaption: "MONASTERY COURTYARD · STARLIGHT",
    rightPageCaption: "THE INN AT MOKROE",
    atmosphere: {
      bgHex: "#090c18",
      fogHex: "#101628",
      keyLightHex: "#a7c3f2",
      keyLightIntensity: 1.55,
      fillLightHex: "#d98b3e",
      fillLightIntensity: 0.78,
      rimLightHex: "#ffb961",
      pageTintHex: "#d7d8e2",
      pageInkHex: "#1c2438",
      pageAccentHex: "#b88f46",
      particleStyle: "fireflies",
      particleHex: "#ffcf73",
    },
    encounters: [
      {
        id: "scene2:Alyosha",
        scene: "scene2",
        character: "Alyosha",
        displayName: "Alyosha Karamazov",
        shortLabel: "Alyosha",
        landmark: "Monastery Courtyard",
        sublocation: "Beneath the Stars",
        timeLabel: "Night After Zossima's Death",
        roleBadge: "Town Acquaintance",
        isRoleplay: false,
        contextSummary:
          "Embracing and kissing the damp earth in radiant renewal after dreaming of the Wedding at Cana.",
        scenePrompt: getScenePrompt("scene2", "Alyosha"),
        avatarUrl: "/static/avatars/alyosha.png",
        suggestedPrompts: [
          "Alyosha, why are you weeping and kissing the ground beneath the stars?",
          "What happened to you tonight—earlier you seemed shattered by the elder's passing?",
          "Did Grushenka truly restore something in your soul with her tale of the onion?",
        ],
        fallbackAside:
          "Above the white monastery dome, the autumn Milky Way arches in silence over the dew-wet grass.",
        accentHex: "#8fb8f5",
        interiorTheme: "canaStars",
        order: 5,
      },
      {
        id: "scene2:Grushenka",
        scene: "scene2",
        character: "Grushenka",
        displayName: "Grushenka",
        shortLabel: "Grushenka",
        landmark: "The Inn at Mokroe",
        sublocation: "Feast Hall",
        timeLabel: "Deep Night · Mokroe Carousal",
        roleBadge: "Mokroe Guest",
        isRoleplay: false,
        contextSummary:
          "Warm-spirited and tipsy at Mokroe after seeing through her old Polish officer and realizing her love for Dmitri.",
        scenePrompt: getScenePrompt("scene2", "Grushenka"),
        avatarUrl: "/static/avatars/grushenka.png",
        suggestedPrompts: [
          "What changed in your heart tonight when you finally saw your officer again?",
          "You speak of Dmitri so differently now—do you truly mean to share his fate?",
          "Tell me about the wicked woman and the onion that you shared with Alyosha.",
        ],
        fallbackAside:
          "Laughter, balalaika chords, and warm lantern light spill across the carved wooden gallery of the Mokroe inn.",
        accentHex: "#e87a54",
        interiorTheme: "mokroeFeast",
        order: 6,
      },
      {
        id: "scene2:Dmitry",
        scene: "scene2",
        character: "Dmitry",
        displayName: "Dmitri Karamazov",
        shortLabel: "Dmitri",
        landmark: "The Inn at Mokroe",
        sublocation: "Side Room",
        timeLabel: "Before Dawn · Mokroe",
        roleBadge: "Town Acquaintance",
        isRoleplay: false,
        contextSummary:
          "At Mokroe weighed down by guilt, rapturous love for Grushenka, and his searing dream of the starving babe.",
        scenePrompt: getScenePrompt("scene2", "Dmitry"),
        avatarUrl: "/static/avatars/dmitri.png",
        suggestedPrompts: [
          "Mitya, you look shaken to your core—what did you see in that dream of the burned village?",
          "You swear your hands are clean of your father's blood, yet why do you speak of accepting suffering?",
          "Now that Grushenka loves you, how can you bear what the investigators are preparing?",
        ],
        fallbackAside:
          "In the dim side room of Mokroe, a half-burned candle casts trembling shadows beside the frost-rimmed window.",
        accentHex: "#d6924b",
        interiorTheme: "mokroeSide",
        order: 7,
      },
    ],
  },
  {
    id: "scene3",
    index: 2,
    roman: "III",
    shortTitle: "The Winter Storm",
    fullTitle: "The Winter Storm & The Nightmare",
    russianTitle: "Зимняя Буря и Кошмар",
    timePeriod: "Snowy Eve Before the Trial",
    bookCitation: "Book XI · Snowy Eve Before the Trial",
    epigraph: "“If there is no God, then everything is permitted.”",
    leftPageCaption: "MARYA KONDRATYEVNA'S COTTAGE & SNOWY LANE",
    rightPageCaption: "IVAN'S TOWNHOUSE PARLOR",
    atmosphere: {
      bgHex: "#080d16",
      fogHex: "#0f1929",
      keyLightHex: "#9ec2eb",
      keyLightIntensity: 1.65,
      fillLightHex: "#465d82",
      fillLightIntensity: 0.72,
      rimLightHex: "#c9dfff",
      pageTintHex: "#dde4ec",
      pageInkHex: "#1c2635",
      pageAccentHex: "#6987ab",
      particleStyle: "snow",
      particleHex: "#eef5ff",
    },
    encounters: [
      {
        id: "scene3:Smerdyakov",
        scene: "scene3",
        character: "Smerdyakov",
        displayName: "Pavel Smerdyakov",
        shortLabel: "Smerdyakov",
        landmark: "Marya Kondratyevna's Lodging",
        sublocation: "Back Room",
        timeLabel: "Snowy Night · After Ivan Departs",
        roleBadge: "Town Acquaintance",
        isRoleplay: false,
        contextSummary:
          "Right after his final chilling confession to Ivan, with a rope tied to the ceiling beam.",
        scenePrompt: getScenePrompt("scene3", "Smerdyakov"),
        avatarUrl: "/static/avatars/smerdyakov.png",
        suggestedPrompts: [
          "Stop—step down from that bench! Why did you tell Ivan that he was the real murderer?",
          "You stole the three thousand roubles to begin a new life in France; why throw everything away now?",
          "Did you truly believe Ivan wanted you to strike down Fyodor Pavlovich?",
        ],
        fallbackAside:
          "A cold draft rattles the shuttered window of Marya Kondratyevna's cottage while the single candle sputters.",
        accentHex: "#89a3bd",
        interiorTheme: "smerdyakovGarret",
        order: 8,
      },
      {
        id: "scene3:Ivan",
        scene: "scene3",
        character: "Ivan",
        displayName: "Ivan Karamazov",
        shortLabel: "Ivan (Blizzard)",
        landmark: "Snowy Lane in Skotoprigonyevsk",
        sublocation: "By the Gas Lamp",
        timeLabel: "Snowy Eve · Walking Home",
        roleBadge: "Town Acquaintance",
        isRoleplay: false,
        contextSummary:
          "Staggering through the blizzard after his third visit to Smerdyakov, feverish and on the brink of madness.",
        scenePrompt: getScenePrompt("scene3", "Ivan"),
        avatarUrl: "/static/avatars/ivan.png",
        suggestedPrompts: [
          "Ivan, you are shivering in this storm—what did Smerdyakov just confess to you?",
          "Do you truly intend to go before the court tomorrow and testify against yourself?",
          "If 'all is permitted' was your doctrine, why is your conscience tearing you apart tonight?",
        ],
        fallbackAside:
          "Wind-driven snow swirls around the iron streetlamp as Ivan presses a gloved hand to his burning brow.",
        accentHex: "#9cbde0",
        interiorTheme: "snowyLane",
        order: 9,
      },
      {
        id: "scene3:Ivan's Devil",
        scene: "scene3",
        character: "Ivan's Devil",
        displayName: "Ivan's Devil",
        shortLabel: "The Devil",
        landmark: "Ivan's Townhouse Parlor",
        sublocation: "Opposite the Couch",
        timeLabel: "Late Night · Brain Fever",
        roleBadge: "Roleplaying as Ivan",
        isRoleplay: true,
        contextSummary:
          "A shabby-gentleman hallucination sitting across the parlor sofa, mocking Ivan's pride and secret doubts.",
        scenePrompt: getScenePrompt("scene3", "Ivan's Devil"),
        avatarUrl: "/static/avatars/devil.png",
        suggestedPrompts: [
          "You are nothing but my own sickness and my worst, most vulgar thoughts—leave this room!",
          "Why do you taunt me about going to court tomorrow—is it pride or conscience driving me?",
          "Tell me plainly, you parasite: does God exist, or are you only playing with my fever?",
        ],
        fallbackAside:
          "The shabby gentleman crosses his legs on the opposite sofa with an amused, maddeningly polite smirk.",
        accentHex: "#c95f52",
        interiorTheme: "ivanParlor",
        order: 10,
      },
    ],
  },
  {
    id: "scene4",
    index: 3,
    roman: "IV",
    shortTitle: "The Courtroom",
    fullTitle: "The Courtroom",
    russianTitle: "Суд над Дмитрием Карамазовым",
    timePeriod: "The Trial of Dmitri Karamazov",
    bookCitation: "Book XII · Crisp Winter Courtroom Morning",
    epigraph: "“A judicial error is not merely a blunder—it is a wound in the conscience of the nation.”",
    leftPageCaption: "WITNESS GALLERY & DEFENSE BENCH",
    rightPageCaption: "THE PRISONER'S DOCK",
    atmosphere: {
      bgHex: "#121011",
      fogHex: "#1c191a",
      keyLightHex: "#fff0d6",
      keyLightIntensity: 2.2,
      fillLightHex: "#879bb3",
      fillLightIntensity: 0.88,
      rimLightHex: "#e6c387",
      pageTintHex: "#efe8da",
      pageInkHex: "#26201c",
      pageAccentHex: "#9e7b42",
      particleStyle: "winterDust",
      particleHex: "#f5ebd6",
    },
    encounters: [
      {
        id: "scene4:Katerina",
        scene: "scene4",
        character: "Katerina",
        displayName: "Katerina Ivanovna",
        shortLabel: "Katerina",
        landmark: "Skotoprigonyevsk Courthouse",
        sublocation: "Outside the Witness Stand",
        timeLabel: "Trial Climax · After the Outburst",
        roleBadge: "Courthouse Observer",
        isRoleplay: false,
        contextSummary:
          "Consumed by shame immediately after her hysterical outburst presenting Dmitri's letter as 'mathematical proof'.",
        scenePrompt: getScenePrompt("scene4", "Katerina"),
        avatarUrl: "/static/avatars/katerina.png",
        suggestedPrompts: [
          "Katerina Ivanovna, only moments ago you defended Dmitri—why did you produce that fatal letter?",
          "Was it really Dmitri you loved all along, or have you sacrificed him to protect Ivan?",
          "Do you truly believe Dmitri murdered his father, or did pride and terror seize you on the stand?",
        ],
        fallbackAside:
          "A hushed murmur sweeps through the courthouse corridor while Katerina trembles, clutching her crumpled handkerchief.",
        accentHex: "#c96e7a",
        interiorTheme: "courtWitness",
        order: 11,
      },
      {
        id: "scene4:Fetyukovich",
        scene: "scene4",
        character: "Fetyukovich",
        displayName: "Fetyukovich",
        shortLabel: "Fetyukovich",
        landmark: "Skotoprigonyevsk Courthouse",
        sublocation: "Defense Bench",
        timeLabel: "Immediately After the Verdict",
        roleBadge: "Courthouse Observer",
        isRoleplay: false,
        contextSummary:
          "Shocked and indignant immediately after the peasant jury returns a guilty verdict on all counts.",
        scenePrompt: getScenePrompt("scene4", "Fetyukovich"),
        avatarUrl: "/static/avatars/fetyukovich.png",
        suggestedPrompts: [
          "Your closing speech moved the whole gallery to tears—why did the jury still convict him?",
          "Did your argument questioning whether Fyodor was truly a father backfire with these jurors?",
          "What hope remains for justice when circumstantial prejudice outweighs reasonable doubt?",
        ],
        fallbackAside:
          "Papers rustle sharply on the mahogany defense desk as the St. Petersburg advocate stares grimly at the empty jury box.",
        accentHex: "#bfa26a",
        interiorTheme: "courtDefense",
        order: 12,
      },
      {
        id: "scene4:Dmitry",
        scene: "scene4",
        character: "Dmitry",
        displayName: "Dmitri Karamazov",
        shortLabel: "Dmitri (Verdict)",
        landmark: "Skotoprigonyevsk Courthouse",
        sublocation: "Prisoner's Dock",
        timeLabel: "Right After Conviction",
        roleBadge: "Town Acquaintance",
        isRoleplay: false,
        contextSummary:
          "Reeling right after conviction, dreading the mines of Siberia and weighing Ivan's plan to flee with Grushenka.",
        scenePrompt: getScenePrompt("scene4", "Dmitry"),
        avatarUrl: "/static/avatars/dmitri.png",
        suggestedPrompts: [
          "Mitya, how are you holding up now that the verdict has fallen?",
          "Are you truly thinking of taking Ivan's escape plan to America, or accepting the cross of Siberia?",
          "What keeps your spirit alive when you think of Grushenka waiting beyond these walls?",
        ],
        fallbackAside:
          "Pale winter sunlight slants across the wooden rail of the prisoner's dock as Dmitri grips the balustrade.",
        accentHex: "#d99d55",
        interiorTheme: "courtDock",
        order: 13,
      },
    ],
  },
];

export const ALL_ENCOUNTERS: Encounter[] = ACTS.flatMap((act) => act.encounters);

export function getActById(id: SceneId): ActDefinition {
  return ACTS.find((act) => act.id === id) ?? ACTS[0];
}

export function getEncounterById(id: string | null): Encounter | null {
  if (!id) return null;
  return ALL_ENCOUNTERS.find((enc) => enc.id === id) ?? null;
}
