export type SceneId = "scene1" | "scene2" | "scene3" | "scene4";

export interface ActDefinition {
  id: SceneId;
  roman: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  leftHeading: string;
  leftCyrillic: string;
  leftExcerpt: string;
  leftPageNum: string;
  rightHeading: string;
  rightCyrillic: string;
  rightExcerpt: string;
  rightPageNum: string;
  defaultQuote: string;
  defaultAttribution: string;
  ambientTint: number;
  candleColor: number;
  accentColor: number;
}

export interface CharacterEncounter {
  id: string;
  scene: SceneId;
  character: string;
  displayName: string;
  pageLabel: string;
  tabLabel: string;
  roleHint?: string;
  speakerRole: string;
  location: string;
  roleBadge: string;
  avatar: string;
  setPiece:
    | "monastery-arch"
    | "carriage"
    | "tavern-left"
    | "tavern-right"
    | "garden-arch"
    | "mokroe-feast"
    | "mokroe-alcove"
    | "garret-arch"
    | "streetlamp"
    | "parlor-arch"
    | "court-left"
    | "court-center"
    | "court-right";
  // 3D world anchor on the open book (book spans X: [-4.4, 4.4], Z: [-2.6, 2.6], Y: ~0.18 at page)
  worldPos: [number, number, number];
  // Anchor for bookplate gallery plaque resting cleanly at the foot/plinth of the cameo
  labelPos: [number, number, number];
  // Retained anchor for framing reference
  ribbonPos: [number, number, number];
  // Camera framing when active (keeps arch + portrait cleanly in left stage, clear of chat drawer & sky epigraph)
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  passageKeywords: string[];
  starterQuestions: string[];
  fallbackQuote: string;
  fallbackReply: string;
}

export const ACTS: ActDefinition[] = [
  {
    id: "scene1",
    roman: "I",
    shortLabel: "I · The Monastery",
    title: "The Monastery & The Metropolis Tavern",
    subtitle: "Skotoprigonyevsk, Late August",
    leftHeading: "THE BROTHERS KARAMAZOV",
    leftCyrillic: "КНИГА II · НЕУМЕСТНОЕ СОБРАНИЕ",
    leftExcerpt:
      "Alexey Fyodorovich Karamazov was the third son of Fyodor Pavlovich Karamazov, a landowner of our district, well known in his own day—and still remembered among us—owing to his gloomy and tragic death.",
    leftPageNum: "XLII",
    rightHeading: "PRO AND CONTRA",
    rightCyrillic: "КНИГА V · ВЕЛИКИЙ ИНКВИЗИТОР",
    rightExcerpt:
      "Ivan listened to him with a strange, uneasy smile. “You are a monk,” he said, “and so, of course, you see things differently. But I cannot accept your world. I want truth, and I do not find it there.” Alyosha looked at him with warm earnestness.",
    rightPageNum: "XLIII",
    defaultQuote:
      "There is no creature so vile and abject, brother, but that it, too, may be redeemed and made holy.",
    defaultAttribution: "— Dostoevsky",
    ambientTint: 0x3b281c,
    candleColor: 0xffb65c,
    accentColor: 0xe6b865,
  },
  {
    id: "scene2",
    roman: "II",
    shortLabel: "II · Cana & Mokroe",
    title: "Cana of Galilee & The Feast at Mokroe",
    subtitle: "The Night of Reckoning",
    leftHeading: "CANA OF GALILEE",
    leftCyrillic: "КНИГА VII · КАНА ГАЛИЛЕЙСКАЯ",
    leftExcerpt:
      "The vault of heaven, full of soft, shining stars, stretched vast and fathomless above him. The silence of earth seemed to melt into the silence of the heavens. Suddenly, he threw himself on the earth and kissed it weeping.",
    leftPageNum: "CCXVIII",
    rightHeading: "DELIRIUM AT MOKROE",
    rightCyrillic: "КНИГА VIII · В МОКРОМ",
    rightExcerpt:
      "Lanterns blazed across the wooden gallery while the chorus swelled into wild, plaintive song. Grushenka laughed through sudden tears, and Mitya stood beside the doorway—torn between dread and an overwhelming, reckless joy.",
    rightPageNum: "CCXIX",
    defaultQuote:
      "The silence of earth seemed to melt into the silence of the heavens; he kissed the earth and vowed to love it for ever.",
    defaultAttribution: "— Book VII, Cana of Galilee",
    ambientTint: 0x252436,
    candleColor: 0xffb357,
    accentColor: 0xd9b978,
  },
  {
    id: "scene3",
    roman: "III",
    shortLabel: "III · The Winter Storm",
    title: "The Garret, The Snow & Ivan's Nightmare",
    subtitle: "The Eve of the Trial",
    leftHeading: "THE THIRD INTERVIEW",
    leftCyrillic: "КНИГА XI · ТРЕТЬЕ СВИДАНИЕ",
    leftExcerpt:
      "Snow lashed against the shuttered garret window. A single tallow candle guttered beside the green-covered ledger, and Smerdyakov sat motionless in the cold hush, his pale gaze fixed upon the door.",
    leftPageNum: "CDXII",
    rightHeading: "IVAN'S NIGHTMARE",
    rightCyrillic: "КНИГА XI · ЧЕРТ. КОШМАР ИВАНА",
    rightExcerpt:
      "A cold gust whirled beneath the lone streetlamp. Inside the parlor, the mirror caught the amber gleam of the hearth—and seated calmly upon the velvet divan opposite Ivan was an uninvited gentleman in worn tweed.",
    rightPageNum: "CDXIII",
    defaultQuote:
      "If there is no immortality, then everything is permitted—and yet conscience refuses to fall silent in the snow.",
    defaultAttribution: "— Book XI, Ivan",
    ambientTint: 0x212938,
    candleColor: 0xffa654,
    accentColor: 0xc9a36a,
  },
  {
    id: "scene4",
    roman: "IV",
    shortLabel: "IV · The Courtroom",
    title: "A Judicial Error",
    subtitle: "The District Court of Skotoprigonyevsk",
    leftHeading: "A JUDICIAL ERROR",
    leftCyrillic: "КНИГА XII · СУДЕБНАЯ ОШИБКА",
    leftExcerpt:
      "From the tall classical colonnade fell long shafts of wintry light across the crowded gallery. Witnesses rose and trembled beneath the gilded scales, while every word echoed through the breathless hall.",
    leftPageNum: "DXCVI",
    rightHeading: "THE VERDICT",
    rightCyrillic: "КНИГА XII · РЕЧЬ ЗАЩИТНИКА",
    rightExcerpt:
      "Fetyukovich leaned over the carved lectern, his voice ringing with measured eloquence, while behind the rail Mitya gripped the timber dock—waiting for twelve peasant jurors to weigh a human soul.",
    rightPageNum: "DXCVII",
    defaultQuote:
      "Remember that you hold a human soul in your hands; let mercy temper the stern letter of judgment.",
    defaultAttribution: "— Book XII, A Judicial Error",
    ambientTint: 0x33261d,
    candleColor: 0xffbc6b,
    accentColor: 0xe3ba6d,
  },
];

export const CHARACTER_ENCOUNTERS: CharacterEncounter[] = [
  // ── ACT I (scene1) ─────────────────────────────────────────────────────
  {
    id: "scene1:Father Zossima",
    scene: "scene1",
    character: "Father Zossima",
    displayName: "Father Zossima",
    pageLabel: "Father Zossima",
    tabLabel: "Zossima",
    speakerRole: "Visitor",
    location: "The Monastery Arch",
    roleBadge: "Monastery Visitor",
    avatar: "/static/avatars/zosima.png",
    setPiece: "monastery-arch",
    worldPos: [-2.18, 1.38, -0.35],
    labelPos: [-2.18, 0.42, -0.14],
    ribbonPos: [-1.85, 3.05, -0.35],
    cameraPos: [-1.15, 2.55, 4.15],
    cameraTarget: [-1.25, 1.38, -0.35],
    passageKeywords: ["zossima", "active love", "responsible", "brother", "monk", "forgiveness"],
    starterQuestions: [
      "What does it mean that each of us is responsible for all?",
      "How can active love endure when doubt grows heavy?",
      "What counsel do you leave for young Alyosha?",
    ],
    fallbackQuote:
      "Love in action is a harsh and dreadful thing compared with love in dreams.",
    fallbackReply:
      "Sit near the candle, dear friend. My strength wanes, yet my heart is full of quiet joy. Do not fear the turmoil of the world—love one another humbly, for every small mercy plants a seed of eternity.",
  },
  {
    id: "scene1:Fyodor",
    scene: "scene1",
    character: "Fyodor",
    displayName: "Fyodor Pavlovich",
    pageLabel: "Fyodor",
    tabLabel: "Fyodor",
    speakerRole: "Companion",
    location: "The Monastery Road Carriage",
    roleBadge: "Carriage Companion",
    avatar: "/static/avatars/fyodor.png",
    setPiece: "carriage",
    worldPos: [-1.18, 0.88, 1.22],
    labelPos: [-1.18, 0.36, 1.38],
    ribbonPos: [-1.25, 2.82, 0.45],
    cameraPos: [-0.45, 2.22, 4.65],
    cameraTarget: [-0.72, 0.96, 0.95],
    passageKeywords: ["fyodor", "buffoon", "carriage", "monastery", "shame", "diderot"],
    starterQuestions: [
      "Why did you turn dinner with the monks into a scandal?",
      "Did Father Zossima truly see through your buffoonery?",
      "Why are you insisting on taking Alyosha away?",
    ],
    fallbackQuote:
      "Above all, do not lie to yourself. The man who lies to himself comes to a point where he cannot distinguish the truth.",
    fallbackReply:
      "Ha! Climb into the carriage before the holy fathers slam the gates behind us! You think I play the buffoon for nothing? Old Zossima looked straight into my soul—and that is precisely why a man must laugh before he weeps!",
  },
  {
    id: "scene1:Ivan-roleplay",
    scene: "scene1",
    character: "Ivan-roleplay",
    displayName: "Ivan Karamazov",
    pageLabel: "Ivan",
    tabLabel: "Ivan",
    roleHint: "as Alyosha",
    speakerRole: "Alyosha",
    location: "The Metropolis Tavern",
    roleBadge: "Speaking as Alyosha",
    avatar: "/static/avatars/ivan.png",
    setPiece: "tavern-left",
    worldPos: [1.45, 1.18, 0.35],
    labelPos: [1.45, 0.39, 0.54],
    ribbonPos: [1.85, 3.05, 0.1],
    cameraPos: [2.15, 2.38, 4.35],
    cameraTarget: [2.18, 1.25, 0.25],
    passageKeywords: ["inquisitor", "rebellion", "harmony", "children", "freedom", "ticket"],
    starterQuestions: [
      "On faith and doubt — why return your ticket to God's harmony?",
      "On suffering and innocence — why does the Inquisitor fear freedom?",
      "On the meaning of good — what did Christ's silent kiss mean?",
    ],
    fallbackQuote:
      "It's not God that I don't accept, Alyosha, only I most respectfully return Him the ticket.",
    fallbackReply:
      "I want truth, Alyosha, and I cannot live on mere harmony. If the suffering of even one innocent child is the price of eternal concord, tell me—would you consent to be the architect of such a world?",
  },
  {
    id: "scene1:Alyosha-roleplay",
    scene: "scene1",
    character: "Alyosha-roleplay",
    displayName: "Alyosha Karamazov",
    pageLabel: "Alyosha",
    tabLabel: "Alyosha",
    roleHint: "as Ivan",
    speakerRole: "Ivan",
    location: "The Metropolis Tavern",
    roleBadge: "Speaking as Ivan",
    avatar: "/static/avatars/alyosha.png",
    setPiece: "tavern-right",
    worldPos: [2.68, 1.18, 0.35],
    labelPos: [2.68, 0.4, 0.54],
    ribbonPos: [2.05, 3.05, 0.1],
    cameraPos: [3.35, 2.38, 4.35],
    cameraTarget: [3.28, 1.25, 0.25],
    passageKeywords: ["alyosha", "inquisitor", "kiss", "christ", "tavern", "brother"],
    starterQuestions: [
      "Doesn't the Inquisitor prove humanity wants bread more than freedom?",
      "How can you still believe after hearing my poem?",
      "What answer can love possibly give to the Inquisitor's logic?",
    ],
    fallbackQuote:
      "Your poem is in praise of Jesus, not in blame of Him—as you meant it to be.",
    fallbackReply:
      "Ivan, your own poem betrays the longing in your heart! The Inquisitor speaks for hours with cold brilliance, yet Christ answers only with a quiet kiss on his bloodless lips—and that flame never goes out.",
  },

  // ── ACT II (scene2) ────────────────────────────────────────────────────
  {
    id: "scene2:Alyosha",
    scene: "scene2",
    character: "Alyosha",
    displayName: "Alyosha Karamazov",
    pageLabel: "Alyosha",
    tabLabel: "Alyosha",
    speakerRole: "Visitor",
    location: "The Monastery Garden",
    roleBadge: "Town Acquaintance",
    avatar: "/static/avatars/alyosha.png",
    setPiece: "garden-arch",
    worldPos: [-2.1, 1.16, 0.25],
    labelPos: [-2.1, 0.42, 0.44],
    ribbonPos: [-1.85, 3.02, -0.15],
    cameraPos: [-1.1, 2.45, 4.35],
    cameraTarget: [-1.2, 1.22, 0.15],
    passageKeywords: ["cana", "galilee", "earth", "stars", "onion", "zossima"],
    starterQuestions: [
      "Why are you weeping and kissing the earth beneath the stars?",
      "What happened when you visited Grushenka tonight?",
      "How did your dream of Cana of Galilee restore your faith?",
    ],
    fallbackQuote:
      "He did not know why he embraced the earth, only that he longed to forgive all and for all, and beg forgiveness.",
    fallbackReply:
      "Look up at the stars—it feels as though threads from every distant world meet in my soul tonight. After all my bitterness today, Grushenka showed me an onion of true mercy, and Father Zossima called me back to joy.",
  },
  {
    id: "scene2:Grushenka",
    scene: "scene2",
    character: "Grushenka",
    displayName: "Grushenka Svetlova",
    pageLabel: "Grushenka",
    tabLabel: "Grushenka",
    speakerRole: "Guest",
    location: "The Mokroe Pavilion",
    roleBadge: "Mokroe Guest",
    avatar: "/static/avatars/grushenka.png",
    setPiece: "mokroe-feast",
    worldPos: [1.48, 1.22, 0.22],
    labelPos: [1.48, 0.39, 0.42],
    ribbonPos: [1.95, 3.06, -0.05],
    cameraPos: [2.2, 2.42, 4.35],
    cameraTarget: [2.2, 1.28, 0.15],
    passageKeywords: ["grushenka", "mokroe", "onion", "falcon", "mitya", "forgive"],
    starterQuestions: [
      "What changed in your heart when you met your former officer?",
      "Do you truly love Dmitry now—after all the torment?",
      "Why did Alyosha's visit move you so deeply?",
    ],
    fallbackQuote:
      "I am a wicked woman, yet maybe I too gave an onion once—and now I want to live honestly and love my falcon!",
    fallbackReply:
      "Come, share a glass under the lanterns! Five years I nursed a bitter phantom, and tonight it vanished like smoke. Look at Mitya—my wild, generous falcon. Pray for me that I may become worthy of a new life beside him.",
  },
  {
    id: "scene2:Dmitry",
    scene: "scene2",
    character: "Dmitry",
    displayName: "Dmitry Karamazov",
    pageLabel: "Dmitry",
    tabLabel: "Dmitry",
    speakerRole: "Visitor",
    location: "The Mokroe Side Alcove",
    roleBadge: "Town Acquaintance",
    avatar: "/static/avatars/dmitri.png",
    setPiece: "mokroe-alcove",
    worldPos: [2.75, 1.22, 0.28],
    labelPos: [2.75, 0.4, 0.48],
    ribbonPos: [2.15, 3.06, -0.05],
    cameraPos: [3.4, 2.42, 4.35],
    cameraTarget: [3.35, 1.28, 0.18],
    passageKeywords: ["mitya", "babe", "mokroe", "three thousand", "dream", "grigory"],
    starterQuestions: [
      "What troubles you tonight even with Grushenka by your side?",
      "Tell me about the dream of the weeping babe.",
      "Do you swear you had no part in your father's death?",
    ],
    fallbackQuote:
      "Why is the babe crying? Why are people poor? I feel a new man rising inside me, brother!",
    fallbackReply:
      "My hands are stained with folly and stolen pride, yes—not my father's blood! Look at the lanterns spinning at Mokroe... I am ashamed of the money I squandered, yet tonight my heart aches for every suffering soul on earth.",
  },

  // ── ACT III (scene3) ───────────────────────────────────────────────────
  {
    id: "scene3:Smerdyakov",
    scene: "scene3",
    character: "Smerdyakov",
    displayName: "Pavel Smerdyakov",
    pageLabel: "Smerdyakov",
    tabLabel: "Smerdyakov",
    speakerRole: "Visitor",
    location: "Marya Kondratyevna's Garret",
    roleBadge: "Town Acquaintance",
    avatar: "/static/avatars/smerdyakov.png",
    setPiece: "garret-arch",
    worldPos: [-2.42, 1.22, -0.05],
    labelPos: [-2.42, 0.42, 0.16],
    ribbonPos: [-2.05, 3.05, -0.15],
    cameraPos: [-1.45, 2.42, 4.35],
    cameraTarget: [-1.52, 1.28, -0.05],
    passageKeywords: ["smerdyakov", "permitted", "murder", "ivan", "three thousand", "confess"],
    starterQuestions: [
      "Why do you claim Ivan is the real murderer?",
      "Do you feel no remorse for what happened to Fyodor Pavlovich?",
      "Why did you return the money instead of fleeing to France?",
    ],
    fallbackQuote:
      "You murdered him; you are the real murderer, I was only your instrument, your faithful servant.",
    fallbackReply:
      "Mind the draft from the shutter, sir. Ivan Fyodorovich taught me that if there is no God, then everything is lawful—only he lacked the nerve to live by his own cleverness. Let him try explaining that to the court tomorrow.",
  },
  {
    id: "scene3:Ivan",
    scene: "scene3",
    character: "Ivan",
    displayName: "Ivan Karamazov",
    pageLabel: "Ivan",
    tabLabel: "Ivan",
    speakerRole: "Visitor",
    location: "The Snowy Streetlamp Lane",
    roleBadge: "Town Acquaintance",
    avatar: "/static/avatars/ivan.png",
    setPiece: "streetlamp",
    worldPos: [0.06, 1.15, 0.65],
    labelPos: [0.06, 0.2, 0.86],
    ribbonPos: [0.18, 3.06, 0.25],
    cameraPos: [0.88, 2.38, 4.55],
    cameraTarget: [0.85, 1.25, 0.45],
    passageKeywords: ["ivan", "snow", "smerdyakov", "guilt", "madness", "trial"],
    starterQuestions: [
      "What did Smerdyakov just confess to you in the garret?",
      "Will you testify tomorrow to save Dmitry?",
      "Do you still believe that everything is permitted?",
    ],
    fallbackQuote:
      "If it wasn't Dmitry, then it was Smerdyakov—and if it was Smerdyakov, then I am his accomplice.",
    fallbackReply:
      "The snow burns my temples, yet I cannot shake his voice. All my grand rebellion against the cosmos—and when it came to my own father's house, I left the door unlatched. Tomorrow I must go to the court, even if my mind shatters.",
  },
  {
    id: "scene3:Ivan's Devil",
    scene: "scene3",
    character: "Ivan's Devil",
    displayName: "Ivan's Devil",
    pageLabel: "Ivan's Devil",
    tabLabel: "Devil",
    roleHint: "as Ivan",
    speakerRole: "Ivan",
    location: "Ivan's Parlor Mirror Arch",
    roleBadge: "Speaking as Ivan",
    avatar: "/static/avatars/devil.png",
    setPiece: "parlor-arch",
    worldPos: [2.42, 1.22, -0.02],
    labelPos: [2.42, 0.42, 0.18],
    ribbonPos: [2.02, 3.05, -0.15],
    cameraPos: [3.15, 2.42, 4.35],
    cameraTarget: [3.12, 1.28, -0.05],
    passageKeywords: ["devil", "nightmare", "geological", "hallucination", "couch", "gentleman"],
    starterQuestions: [
      "You are only my own fevered hallucination—why won't you vanish?",
      "Why do you mock my Geological Cataclysm and Grand Inquisitor?",
      "Do you exist at all, or do you merely echo my worst thoughts?",
    ],
    fallbackQuote:
      "Je pense, donc je suis—I know that for a fact; all the rest is a matter of philosophical politeness.",
    fallbackReply:
      "Come now, mon cher, why such indignation toward a shabby houseguest? You despise me precisely because I wear your own smartest thoughts in slightly worn tweed. Without a little negation, my friend, the whole universe would turn into an endless church service!",
  },

  // ── ACT IV (scene4) ────────────────────────────────────────────────────
  {
    id: "scene4:Katerina",
    scene: "scene4",
    character: "Katerina",
    displayName: "Katerina Ivanovna",
    pageLabel: "Katerina",
    tabLabel: "Katerina",
    speakerRole: "Observer",
    location: "The Witness Stand",
    roleBadge: "Courthouse Observer",
    avatar: "/static/avatars/katerina.png",
    setPiece: "court-left",
    worldPos: [-2.25, 1.24, 0.18],
    labelPos: [-2.25, 0.42, 0.4],
    ribbonPos: [-1.75, 3.12, -0.1],
    cameraPos: [-1.25, 2.48, 4.45],
    cameraTarget: [-1.32, 1.32, 0.1],
    passageKeywords: ["katerina", "letter", "proof", "witness", "ivan", "trial"],
    starterQuestions: [
      "Why did you produce Dmitry's letter right after defending him?",
      "Were you trying to ruin Dmitry, or to protect Ivan?",
      "Do you regret your testimony now?",
    ],
    fallbackQuote:
      "I have ruined him—I held out that fatal letter like a mathematical proof, and my own pride blinded me.",
    fallbackReply:
      "Do not look at me with pity—I deserve none. When I saw Ivan breaking before the entire court, terror seized me and I threw Mitya's drunken letter onto the table. I thought my devotion was noble, and it was only pride and fear.",
  },
  {
    id: "scene4:Fetyukovich",
    scene: "scene4",
    character: "Fetyukovich",
    displayName: "Fetyukovich",
    pageLabel: "Fetyukovich",
    tabLabel: "Fetyukovich",
    speakerRole: "Observer",
    location: "The Defense Lectern",
    roleBadge: "Courthouse Observer",
    avatar: "/static/avatars/fetyukovich.png",
    setPiece: "court-center",
    worldPos: [0.0, 1.28, 0.08],
    labelPos: [0.0, 0.2, 0.34],
    ribbonPos: [0.0, 3.22, -0.15],
    cameraPos: [0.85, 2.52, 4.55],
    cameraTarget: [0.85, 1.36, 0.05],
    passageKeywords: ["fetyukovich", "jury", "guilty", "father", "verdict", "justice"],
    starterQuestions: [
      "How could the jury convict Dmitry with no direct proof?",
      "Did your closing speech about fatherhood alienate the jurors?",
      "What does this verdict say about Russian justice?",
    ],
    fallbackQuote:
      "Better to acquit ten guilty men than to condemn one innocent soul upon conjecture alone.",
    fallbackReply:
      "A grave judicial error has been committed beneath these very columns. We dismantled every circumstantial link, yet the jurors judged a passionate man by rumor and scandal rather than proof. Justice trembles when rhetoric yields to prejudice.",
  },
  {
    id: "scene4:Dmitry",
    scene: "scene4",
    character: "Dmitry",
    displayName: "Dmitry Karamazov",
    pageLabel: "Dmitry",
    tabLabel: "Dmitry",
    speakerRole: "Visitor",
    location: "The Prisoner's Dock",
    roleBadge: "Town Acquaintance",
    avatar: "/static/avatars/dmitri.png",
    setPiece: "court-right",
    worldPos: [2.25, 1.24, 0.18],
    labelPos: [2.25, 0.42, 0.4],
    ribbonPos: [1.75, 3.12, -0.1],
    cameraPos: [3.05, 2.48, 4.45],
    cameraTarget: [3.02, 1.32, 0.1],
    passageKeywords: ["siberia", "convicted", "guilty", "america", "grushenka", "innocent"],
    starterQuestions: [
      "How will you endure the sentence to Siberia?",
      "Are you considering Ivan's plan to escape to America?",
      "What keeps your spirit alive after the guilty verdict?",
    ],
    fallbackQuote:
      "I accept the torment not because I killed him, but because I meant to—and yet how could I ever leave Russia behind?",
    fallbackReply:
      "Guilty on every count... My legs feel like lead, friend. I fear the lash and the mines less than losing Grushenka—and even if I fled to America, my heart would ache every hour for this cruel, beloved Russian earth.",
  },
];

export function getActById(scene: SceneId): ActDefinition {
  return ACTS.find((act) => act.id === scene) ?? ACTS[0];
}

export function getCharactersForScene(scene: SceneId): CharacterEncounter[] {
  return CHARACTER_ENCOUNTERS.filter((c) => c.scene === scene);
}

export function getCharacterEncounter(
  scene: SceneId,
  character: string
): CharacterEncounter | undefined {
  return CHARACTER_ENCOUNTERS.find(
    (c) => c.scene === scene && c.character === character
  );
}
