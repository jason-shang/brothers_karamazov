export type SceneId = "scene1" | "scene2" | "scene3" | "scene4";

export type PuppetSilhouette =
  | "cassock"
  | "coat"
  | "gown"
  | "vest"
  | "robe"
  | "tunic";

export type PuppetHeadgear =
  | "kamilavka"
  | "baldCrown"
  | "neatDark"
  | "noviceDark"
  | "shawlBraid"
  | "officerSwept"
  | "slickPart"
  | "bowlerHat"
  | "aristocratChignon"
  | "barristerSilver";

export interface PuppetCostume {
  silhouette: PuppetSilhouette;
  headgear: PuppetHeadgear;
  primaryColor: string;
  secondaryColor: string;
  trimColor: string;
  collarColor: string;
  stringColor: string;
  stringGlow?: boolean;
  hasCane?: boolean;
  hasStole?: boolean;
  hasShawl?: boolean;
  hasJabot?: boolean;
  heightScale?: number;
}

export interface CharacterEncounter {
  id: string;
  sceneId: SceneId;
  characterKey: string;
  displayName: string;
  placeCue: string;
  landmark: string;
  roleLabel: string;
  avatar: string;
  stagePos: [number, number, number];
  facingY: number;
  costume: PuppetCostume;
  openers: [string, string];
  fallbackReplies: string[];
}

export interface ActDefinition {
  id: SceneId;
  numeral: string;
  shortLabel: string;
  title: string;
  timeLabel: string;
  ambientHex: string;
  encounters: CharacterEncounter[];
}

export const ACTS: ActDefinition[] = [
  {
    id: "scene1",
    numeral: "Act I",
    shortLabel: "Act I · The Monastery",
    title: "The Monastery & The Metropolis Tavern",
    timeLabel: "Late August · Dusk",
    ambientHex: "#2d1d17",
    encounters: [
      {
        id: "scene1-zossima",
        sceneId: "scene1",
        characterKey: "Father Zossima",
        displayName: "Father Zossima",
        placeCue: "Monastery Cell",
        landmark: "Monastery Cell",
        roleLabel: "Monastery Visitor",
        avatar: "/static/avatars/zosima.png",
        stagePos: [-3.55, 0, -0.1],
        facingY: 0.24,
        costume: {
          silhouette: "cassock",
          headgear: "kamilavka",
          primaryColor: "#1d1a1f",
          secondaryColor: "#2d252b",
          trimColor: "#d4a64a",
          collarColor: "#e6d8bd",
          stringColor: "#e4be72",
          hasStole: true,
          heightScale: 0.98,
        },
        openers: [
          "Father, how can one love humanity when the world feels so cruel?",
          "Tell me of the duel that turned your heart toward the monastery.",
        ],
        fallbackReplies: [
          "My dear friend, do not be frightened by the darkness you see around you. Each of us is responsible for all, and even one quiet act of active love outweighs a mountain of pride.",
          "Sit closer, while my breath is still steady. My brother Markel taught me before he died that life is paradise, if only we consent to see it and forgive one another from the heart.",
        ],
      },
      {
        id: "scene1-fyodor",
        sceneId: "scene1",
        characterKey: "Fyodor",
        displayName: "Fyodor",
        placeCue: "Monastery Road Carriage",
        landmark: "Monastery Road Carriage",
        roleLabel: "Carriage Companion",
        avatar: "/static/avatars/fyodor.png",
        stagePos: [-1.25, 0, 0.12],
        facingY: 0.1,
        costume: {
          silhouette: "coat",
          headgear: "baldCrown",
          primaryColor: "#5e1c24",
          secondaryColor: "#3a1418",
          trimColor: "#c89d4c",
          collarColor: "#f0e4cc",
          stringColor: "#e2bc6d",
          heightScale: 0.96,
        },
        openers: [
          "Why did you storm into the Father Superior's dinner like that?",
          "Did Father Zossima's words truly touch you back in his cell?",
        ],
        fallbackReplies: [
          "Ha! Look at their pious faces—they think old Fyodor Pavlovich is only a shameless buffoon! Well, if they want a spectacle, I give them one worth remembering, eh? Though... the old elder saw right through me, the devil take it.",
          "To hell with their fasting soup! I am taking my Alyosha home—and as for Dmitri shouting about Grushenka and money, let him try to rob his own father while I still breathe!",
        ],
      },
      {
        id: "scene1-ivan",
        sceneId: "scene1",
        characterKey: "Ivan-roleplay",
        displayName: "Ivan",
        placeCue: "Tavern · Roleplay as Alyosha",
        landmark: "Metropolis Tavern",
        roleLabel: "Roleplaying as Alyosha",
        avatar: "/static/avatars/ivan.png",
        stagePos: [1.35, 0, 0.04],
        facingY: -0.22,
        costume: {
          silhouette: "coat",
          headgear: "neatDark",
          primaryColor: "#252931",
          secondaryColor: "#171a20",
          trimColor: "#9c8559",
          collarColor: "#e8dfd0",
          stringColor: "#dfc07c",
          heightScale: 1.03,
        },
        openers: [
          "Why does your Grand Inquisitor believe humanity cannot bear freedom?",
          "Your poem is a praise of Christ, Ivan—not a refutation of Him.",
        ],
        fallbackReplies: [
          "Listen carefully, Alyosha. Imagine sixteenth-century Seville, the fires of the auto-da-fe still smoking, and He walks quietly among the people. The old Cardinal arrests Him—not out of hatred, he says, but out of pity for weak, rebellious mankind who only crave bread and certainty.",
          "Freedom of conscience is the heaviest burden ever laid on human shoulders, brother. Tell me honestly: if you were the architect of human destiny, would you build eternal harmony on the unavenged tears of even one tortured child?",
        ],
      },
      {
        id: "scene1-alyosha-rp",
        sceneId: "scene1",
        characterKey: "Alyosha-roleplay",
        displayName: "Alyosha",
        placeCue: "Tavern · Roleplay as Ivan",
        landmark: "Metropolis Tavern",
        roleLabel: "Roleplaying as Ivan",
        avatar: "/static/avatars/alyosha.png",
        stagePos: [3.6, 0, 0.04],
        facingY: -0.32,
        costume: {
          silhouette: "cassock",
          headgear: "noviceDark",
          primaryColor: "#1a1c22",
          secondaryColor: "#292730",
          trimColor: "#a88d58",
          collarColor: "#e6dcc8",
          stringColor: "#e2be74",
          heightScale: 0.99,
        },
        openers: [
          "How can you still believe in harmony after what the Inquisitor says?",
          "Why did the Prisoner answer the Cardinal only with a silent kiss?",
        ],
        fallbackReplies: [
          "Ivan, your Inquisitor suffers because he has no faith left—he thinks people are too small for love, so he offers them captivity instead. Yet you yourself could not make Christ argue back; you gave Him only that quiet kiss on the old man's bloodless lips.",
          "I do not know how to solve your Euclidean riddles, brother. Only that the kiss burns in the Inquisitor's heart—and I believe there is still sticky green spring-leaf life in you, Ivan, no matter how fiercely you rebel.",
        ],
      },
    ],
  },
  {
    id: "scene2",
    numeral: "Act II",
    shortLabel: "Act II · Cana & Mokroe",
    title: "Cana of Galilee & Mokroe",
    timeLabel: "Night After Zossima's Death",
    ambientHex: "#151a2b",
    encounters: [
      {
        id: "scene2-alyosha",
        sceneId: "scene2",
        characterKey: "Alyosha",
        displayName: "Alyosha",
        placeCue: "Monastery Courtyard",
        landmark: "Monastery Courtyard",
        roleLabel: "Town Acquaintance",
        avatar: "/static/avatars/alyosha.png",
        stagePos: [-3.35, 0, 0.04],
        facingY: 0.24,
        costume: {
          silhouette: "cassock",
          headgear: "noviceDark",
          primaryColor: "#1b1d26",
          secondaryColor: "#292b3a",
          trimColor: "#c8a35a",
          collarColor: "#ebe2cf",
          stringColor: "#e5c57e",
          heightScale: 1.0,
        },
        openers: [
          "Alyosha, why are you kneeling on the earth beneath the stars in tears?",
          "What happened when you visited Grushenka earlier today?",
        ],
        fallbackReplies: [
          "Look up at the vault of heaven—so still, so radiant! I was crushed by doubt when Father Zossima's body decayed, until Grushenka showed me an onion of true compassion, and in my dream of Cana the elder called me to gladness.",
          "My heart is overflowing, and I wanted to forgive everyone and ask forgiveness of the whole earth. Tomorrow I leave these monastery walls to live in the world, just as he commanded me.",
        ],
      },
      {
        id: "scene2-grushenka",
        sceneId: "scene2",
        characterKey: "Grushenka",
        displayName: "Grushenka",
        placeCue: "Mokroe Feast Hall",
        landmark: "Inn at Mokroe Feast Hall",
        roleLabel: "Mokroe Guest",
        avatar: "/static/avatars/grushenka.png",
        stagePos: [0.35, 0, 0.14],
        facingY: -0.04,
        costume: {
          silhouette: "gown",
          headgear: "shawlBraid",
          primaryColor: "#8c1d28",
          secondaryColor: "#5c1119",
          trimColor: "#e2b254",
          collarColor: "#f3e5cc",
          stringColor: "#e8c26d",
          hasShawl: true,
          heightScale: 0.98,
        },
        openers: [
          "Was your former officer not the man you waited five years for?",
          "What made you turn back to Mitya tonight at Mokroe?",
        ],
        fallbackReplies: [
          "Five whole years I nursed a phantom, and the moment he sat across from me—cold, puffed up, counting coins—the spell broke like thin ice! Meanwhile my fierce falcon Mitya stood ready to give his whole soul away for one kind word.",
          "Pour a glass and laugh with us, though my heart aches with shame for all the torment I caused. Alyosha saw a spark of good in wicked Grushenka today—God willing, I will earn Mitya's love through honest work and prayer!",
        ],
      },
      {
        id: "scene2-dmitry",
        sceneId: "scene2",
        characterKey: "Dmitry",
        displayName: "Dmitry",
        placeCue: "Mokroe Side Room",
        landmark: "Inn at Mokroe Side Room",
        roleLabel: "Town Acquaintance",
        avatar: "/static/avatars/dmitri.png",
        stagePos: [3.35, 0, 0.0],
        facingY: -0.26,
        costume: {
          silhouette: "tunic",
          headgear: "officerSwept",
          primaryColor: "#2c3a2f",
          secondaryColor: "#1d2720",
          trimColor: "#d3a44a",
          collarColor: "#e7dcc5",
          stringColor: "#e4be71",
          heightScale: 1.04,
        },
        openers: [
          "Mitya, the prosecutors suspect you—what was the dream you just woke from?",
          "Why did you spend so recklessly tonight if your conscience was burning?",
        ],
        fallbackReplies: [
          "Listen—I fell asleep right in the middle of their interrogation, and I dreamed of burnt huts in the steppe and a starving babe crying in its mother's arms! Why is the babe crying, why are people poor? I swear I am guilty of folly and pride, not of my father's blood!",
          "My soul is torn open tonight. Grushenka loves me—can you believe it?—and yet I stole Katerina's money and fear for old Grigory. If I must accept suffering to become a new man, then let me bear it with honor!",
        ],
      },
    ],
  },
  {
    id: "scene3",
    numeral: "Act III",
    shortLabel: "Act III · The Winter Storm",
    title: "The Winter Storm & The Nightmare",
    timeLabel: "Snowy Eve Before the Trial",
    ambientHex: "#121c2c",
    encounters: [
      {
        id: "scene3-smerdyakov",
        sceneId: "scene3",
        characterKey: "Smerdyakov",
        displayName: "Smerdyakov",
        placeCue: "Marya Kondratyevna's Lodging",
        landmark: "Marya Kondratyevna's Lodging",
        roleLabel: "Town Acquaintance",
        avatar: "/static/avatars/smerdyakov.png",
        stagePos: [-3.4, 0, 0.0],
        facingY: 0.25,
        costume: {
          silhouette: "vest",
          headgear: "slickPart",
          primaryColor: "#26282a",
          secondaryColor: "#151618",
          trimColor: "#8f8572",
          collarColor: "#d8d1c2",
          stringColor: "#c8b288",
          heightScale: 0.97,
        },
        openers: [
          "Why did you hand the three thousand roubles back to Ivan Fyodorovich?",
          "Do you truly claim Ivan wanted Fyodor Pavlovich dead?",
        ],
        fallbackReplies: [
          "You seem surprised to find the room so quiet. Ivan Fyodorovich preached that if there is no infinite God, then all is permitted—yet when I acted on his clever lesson, he trembled like a schoolboy. Who, then, is the real murderer?",
          "My illness has ruined any thought of opening a café in Paris, and I have no wish to live as a Karamazov lackey. Let Ivan stand in court tomorrow and see whether he has the courage of his own philosophy.",
        ],
      },
      {
        id: "scene3-ivan",
        sceneId: "scene3",
        characterKey: "Ivan",
        displayName: "Ivan",
        placeCue: "Snowy Lane",
        landmark: "Snowy Lane",
        roleLabel: "Town Acquaintance",
        avatar: "/static/avatars/ivan.png",
        stagePos: [-0.05, 0, 0.14],
        facingY: 0.0,
        costume: {
          silhouette: "coat",
          headgear: "neatDark",
          primaryColor: "#202632",
          secondaryColor: "#141821",
          trimColor: "#a28c62",
          collarColor: "#e4dccb",
          stringColor: "#dcc082",
          heightScale: 1.03,
        },
        openers: [
          "Ivan, you are shivering in the blizzard—will you confess at the trial tomorrow?",
          "Did Smerdyakov twist your words, or did you secretly wish for this?",
        ],
        fallbackReplies: [
          "The snow cuts like needles, and still my head is burning. Smerdyakov looked straight into my eyes and handed me the money—he called me his accomplice! Did I leave for Chermashnya hoping he would do what I dared not name?",
          "All my grand treatises about 'all is permitted' feel like ash tonight. Tomorrow I must walk into that courtroom, lay down my pride, and speak the truth—even if they take me for a madman.",
        ],
      },
      {
        id: "scene3-devil",
        sceneId: "scene3",
        characterKey: "Ivan's Devil",
        displayName: "Ivan's Devil",
        placeCue: "Parlor Divan · Roleplay as Ivan",
        landmark: "Ivan's Parlor Divan",
        roleLabel: "Roleplaying as Ivan",
        avatar: "/static/avatars/devil.png",
        stagePos: [3.35, 0, 0.0],
        facingY: -0.28,
        costume: {
          silhouette: "coat",
          headgear: "bowlerHat",
          primaryColor: "#4f3229",
          secondaryColor: "#2c1b18",
          trimColor: "#d95b43",
          collarColor: "#dfd0b6",
          stringColor: "#e86442",
          stringGlow: true,
          hasCane: true,
          heightScale: 1.01,
        },
        openers: [
          "You are nothing but a feverish hallucination of my own worst thoughts!",
          "Why do you dress like a shabby gentleman instead of a grand fallen angel?",
        ],
        fallbackReplies: [
          "Ah, mon cher, how unflattering—calling your own guest a feverish symptom! If I am merely your mind talking to itself, then admire how charmingly I wear a checked coat and catch a head cold flying through cosmic space.",
          "Come now, Ivan, admit the delicious irony: you rage against me precisely because you want me to be real, for if the Devil exists, then perhaps God exists too! Remember your Geological Cataclysm—without negation, the whole universe would collapse into one endless, boring hosanna.",
        ],
      },
    ],
  },
  {
    id: "scene4",
    numeral: "Act IV",
    shortLabel: "Act IV · The Courtroom",
    title: "The Courtroom",
    timeLabel: "The Trial of Dmitri Karamazov",
    ambientHex: "#241914",
    encounters: [
      {
        id: "scene4-katerina",
        sceneId: "scene4",
        characterKey: "Katerina",
        displayName: "Katerina",
        placeCue: "Witness Stand",
        landmark: "Witness Stand",
        roleLabel: "Courthouse Observer",
        avatar: "/static/avatars/katerina.png",
        stagePos: [-3.35, 0, 0.04],
        facingY: 0.24,
        costume: {
          silhouette: "gown",
          headgear: "aristocratChignon",
          primaryColor: "#1d2c42",
          secondaryColor: "#121d2e",
          trimColor: "#d4b06a",
          collarColor: "#f2e9d8",
          stringColor: "#e5c37a",
          heightScale: 1.0,
        },
        openers: [
          "Why did you produce Dmitry's letter right after defending his honor?",
          "Do you truly believe Dmitry killed his father, or were you protecting Ivan?",
        ],
        fallbackReplies: [
          "Do not look at me with pity—I have destroyed myself before the whole town, and worse, I handed them the letter that sealed Dmitry's fate! When I saw Ivan breaking down in front of the court, my terror for him swept away every shred of composure I had.",
          "I loved Ivan all along, and my devotion to Dmitry was a proud, wounded fever. Now my 'mathematical proof' has condemned a man I know in my bones is innocent—how does one ever wash away such shame?",
        ],
      },
      {
        id: "scene4-fetyukovich",
        sceneId: "scene4",
        characterKey: "Fetyukovich",
        displayName: "Fetyukovich",
        placeCue: "Defense Lectern",
        landmark: "Defense Lectern",
        roleLabel: "Courthouse Observer",
        avatar: "/static/avatars/fetyukovich.png",
        stagePos: [0.0, 0, 0.16],
        facingY: 0.0,
        costume: {
          silhouette: "robe",
          headgear: "barristerSilver",
          primaryColor: "#19191f",
          secondaryColor: "#282834",
          trimColor: "#c8a35a",
          collarColor: "#f5f0e4",
          stringColor: "#e3c178",
          hasJabot: true,
          heightScale: 1.03,
        },
        openers: [
          "How could the jury convict after your closing speech moved the entire hall?",
          "What does this verdict say about Russian justice and prejudice?",
        ],
        fallbackReplies: [
          "A catastrophic miscarriage of justice! Every link in the prosecution's chain was conjecture—a psychological romance dressed up as evidence—yet twelve peasants chose fear and prejudice over the sacred principle that ten guilty men should go free before one innocent man suffers.",
          "They applauded my rhetoric and then struck Dmitri down anyway. When a courtroom refuses to look into the tormented complexity of a human soul and demands only a scapegoat, it is justice itself that stands convicted.",
        ],
      },
      {
        id: "scene4-dmitry",
        sceneId: "scene4",
        characterKey: "Dmitry",
        displayName: "Dmitry",
        placeCue: "Prisoner's Dock",
        landmark: "Prisoner's Dock",
        roleLabel: "Town Acquaintance",
        avatar: "/static/avatars/dmitri.png",
        stagePos: [3.35, 0, 0.04],
        facingY: -0.24,
        costume: {
          silhouette: "tunic",
          headgear: "officerSwept",
          primaryColor: "#2d3830",
          secondaryColor: "#1d241f",
          trimColor: "#c69948",
          collarColor: "#e5dac3",
          stringColor: "#e2bc71",
          heightScale: 1.04,
        },
        openers: [
          "Mitya, the verdict is guilty—are you thinking of Siberia or of escape?",
          "What keeps your spirit alive now that the court has condemned you?",
        ],
        fallbackReplies: [
          "Guilty on all counts... my head feels hollow and cold. I swear before God my hands are clean of my father's blood, yet I dread the mines of Siberia—not the chains, but that some guard will strike me and my Karamazov temper will ruin me forever.",
          "Only Grushenka holds my heart together. Ivan speaks of a plan to flee to America with her—I could never forget Russia, our motherland, yet to live beside Grushenka and return one day as an honest man... that thought gives me breath.",
        ],
      },
    ],
  },
];

export function getActById(sceneId: SceneId): ActDefinition {
  return ACTS.find((act) => act.id === sceneId) ?? ACTS[0];
}

export function findEncounter(
  sceneId: SceneId,
  characterKey: string
): CharacterEncounter | undefined {
  const act = getActById(sceneId);
  return act.encounters.find((e) => e.characterKey === characterKey);
}
