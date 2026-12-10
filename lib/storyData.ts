export type SceneId = "scene1" | "scene2" | "scene3" | "scene4";

export interface ActDefinition {
  id: SceneId;
  roman: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  leftChapterRef: string;
  leftHeading: string;
  leftCyrillic: string;
  leftExcerpt: string;
  leftPageNum: string;
  rightChapterRef: string;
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
  preferredBooks: string[];
  passageKeywords: string[];
  starterQuestions: string[];
  fallbackQuote: string;
  fallbackAttribution: string;
  fallbackReply: string;
}

// All chapter headings, page excerpts, default quotes, and character quotes below
// are 100% verbatim from Constance Garnett's translation in public/texts/the_brothers_karamazov.txt.
export const ACTS: ActDefinition[] = [
  {
    id: "scene1",
    roman: "I",
    shortLabel: "I · The Monastery",
    title: "The Monastery & The Metropolis Tavern",
    subtitle: "Skotoprigonyevsk, Late August",
    leftChapterRef: "BOOK II · CHAPTER II",
    leftHeading: "THE OLD BUFFOON",
    leftCyrillic: "КНИГА II · СТАРЫЙ ШУТ",
    leftExcerpt:
      "Father Zossima was accompanied by a novice, and by Alyosha. The two monks rose and greeted him with a very deep bow, touching the ground with their fingers; then kissed his hand.",
    leftPageNum: "XLII",
    rightChapterRef: "BOOK V · CHAPTER V",
    rightHeading: "THE GRAND INQUISITOR",
    rightCyrillic: "КНИГА V · ВЕЛИКИЙ ИНКВИЗИТОР",
    rightExcerpt:
      "When the Inquisitor ceased speaking he waited some time for his Prisoner to answer him. His silence weighed down upon him. He saw that the Prisoner had listened intently all the time, looking gently in his face and evidently not wishing to reply.",
    rightPageNum: "XLIII",
    defaultQuote:
      "Above all, don’t lie to yourself. The man who lies to himself and listens to his own lie comes to such a pass that he cannot distinguish the truth within him, or around him, and so loses all respect for himself and for others.",
    defaultAttribution: "— Book II, Chapter II · The Old Buffoon",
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
    leftChapterRef: "BOOK VII · CHAPTER IV",
    leftHeading: "CANA OF GALILEE",
    leftCyrillic: "КНИГА VII · КАНА ГАЛИЛЕЙСКАЯ",
    leftExcerpt:
      "The vault of heaven, full of soft, shining stars, stretched vast and fathomless above him. The Milky Way ran in two pale streams from the zenith to the horizon. The fresh, motionless, still night enfolded the earth.",
    leftPageNum: "CCXVIII",
    rightChapterRef: "BOOK VIII · CHAPTER VIII",
    rightHeading: "DELIRIUM",
    rightCyrillic: "КНИГА VIII · БРЕД",
    rightExcerpt:
      "Mitya bustled about. All sorts of people began coming into the room to look on, peasants and their women, who had been roused from sleep and attracted by the hopes of another marvelous entertainment such as they had enjoyed a month before.",
    rightPageNum: "CCXIX",
    defaultQuote:
      "The silence of earth seemed to melt into the silence of the heavens. The mystery of earth was one with the mystery of the stars....",
    defaultAttribution: "— Book VII, Chapter IV · Cana Of Galilee",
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
    leftChapterRef: "BOOK XI · CHAPTER VIII",
    leftHeading: "THE THIRD AND LAST INTERVIEW WITH SMERDYAKOV",
    leftCyrillic: "КНИГА XI · ТРЕТЬЕ И ПОСЛЕДНЕЕ СВИДАНИЕ",
    leftExcerpt:
      "Ivan strode alone in the darkness, unconscious of the storm, instinctively picking out his way. His head ached and there was a painful throbbing in his temples. He felt that his hands were twitching convulsively.",
    leftPageNum: "CDXII",
    rightChapterRef: "BOOK XI · CHAPTER IX",
    rightHeading: "THE DEVIL. IVAN’S NIGHTMARE",
    rightCyrillic: "КНИГА XI · ЧЕРТ. КОШМАР ИВАНА ФЕДОРОВИЧА",
    rightExcerpt:
      "You are a lie, you are my illness, you are a phantom. It’s only that I don’t know how to destroy you and I see I must suffer for a time. You are my hallucination.",
    rightPageNum: "CDXIII",
    defaultQuote:
      "For if there’s no everlasting God, there’s no such thing as virtue, and there’s no need of it.",
    defaultAttribution:
      "— Book XI, Chapter VIII · The Third And Last Interview With Smerdyakov",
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
    leftChapterRef: "BOOK XII · CHAPTER I",
    leftHeading: "THE FATAL DAY",
    leftCyrillic: "КНИГА XII · РОКОВОЙ ДЕНЬ",
    leftExcerpt:
      "Visitors had arrived not only from the chief town of our province, but from several other Russian towns, as well as from Moscow and Petersburg. Among them were lawyers, ladies, and even several distinguished personages.",
    leftPageNum: "DXCVI",
    rightChapterRef: "BOOK XII · CHAPTER XIV",
    rightHeading: "THE PEASANTS STAND FIRM",
    rightCyrillic: "КНИГА XII · МУЖИЧКИ ЗА СЕБЯ ПОСТОЯЛИ",
    rightExcerpt:
      "And the same answer was repeated to every question: “Yes, guilty!” and without the slightest extenuating comment. This no one had expected; almost every one had reckoned upon a recommendation to mercy, at least.",
    rightPageNum: "DXCVII",
    defaultQuote:
      "Better acquit ten guilty men than punish one innocent man!",
    defaultAttribution: "— Book XII, Chapter XIII · A Corrupter Of Thought",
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
    preferredBooks: ["Book II.", "Book VI."],
    passageKeywords: ["zossima", "active love", "responsible", "brother", "monk", "forgiveness"],
    starterQuestions: [
      "What does it mean that each of us is responsible for all?",
      "How can active love endure when doubt grows heavy?",
      "What counsel do you leave for young Alyosha?",
    ],
    fallbackQuote:
      "I am sorry I can say nothing more consoling to you, for love in action is a harsh and dreadful thing compared with love in dreams.",
    fallbackAttribution: "Book II, Chapter IV · A Lady Of Little Faith",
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
    preferredBooks: ["Book I.", "Book II."],
    passageKeywords: ["fyodor", "buffoon", "carriage", "monastery", "shame", "diderot"],
    starterQuestions: [
      "Why did you turn dinner with the monks into a scandal?",
      "Did Father Zossima truly see through your buffoonery?",
      "Why are you insisting on taking Alyosha away?",
    ],
    fallbackQuote:
      "Indeed, I always feel when I meet people that I am lower than all, and that they all take me for a buffoon.",
    fallbackAttribution: "Book II, Chapter II · The Old Buffoon",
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
    preferredBooks: ["Book V."],
    passageKeywords: ["inquisitor", "rebellion", "harmony", "children", "freedom", "ticket"],
    starterQuestions: [
      "On faith and doubt — why return your ticket to God's harmony?",
      "On suffering and innocence — why does the Inquisitor fear freedom?",
      "On the meaning of good — what did Christ's silent kiss mean?",
    ],
    fallbackQuote:
      "It’s not God that I don’t accept, Alyosha, only I most respectfully return Him the ticket.",
    fallbackAttribution: "Book V, Chapter IV · Rebellion",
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
    preferredBooks: ["Book V."],
    passageKeywords: ["alyosha", "inquisitor", "kiss", "christ", "tavern", "brother"],
    starterQuestions: [
      "Doesn't the Inquisitor prove humanity wants bread more than freedom?",
      "How can you still believe after hearing my poem?",
      "What answer can love possibly give to the Inquisitor's logic?",
    ],
    fallbackQuote:
      "Your poem is in praise of Jesus, not in blame of Him—as you meant it to be.",
    fallbackAttribution: "Book V, Chapter V · The Grand Inquisitor",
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
    preferredBooks: ["Book VII."],
    passageKeywords: ["cana", "galilee", "earth", "stars", "onion", "zossima"],
    starterQuestions: [
      "Why are you weeping and kissing the earth beneath the stars?",
      "What happened when you visited Grushenka tonight?",
      "How did your dream of Cana of Galilee restore your faith?",
    ],
    fallbackQuote:
      "But he kissed it weeping, sobbing and watering it with his tears, and vowed passionately to love it, to love it for ever and ever.",
    fallbackAttribution: "Book VII, Chapter IV · Cana Of Galilee",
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
    preferredBooks: ["Book VII.", "Book VIII."],
    passageKeywords: ["grushenka", "mokroe", "onion", "falcon", "mitya", "forgive"],
    starterQuestions: [
      "What changed in your heart when you met your former officer?",
      "Do you truly love Dmitry now—after all the torment?",
      "Why did Alyosha's visit move you so deeply?",
    ],
    fallbackQuote:
      "I gave a little onion. Wicked as I’ve been, I want to pray. Mitya, let them dance, don’t stop them. Every one in the world is good.",
    fallbackAttribution: "Book VIII, Chapter VIII · Delirium",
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
    preferredBooks: ["Book VIII.", "Book IX."],
    passageKeywords: ["mitya", "babe", "mokroe", "three thousand", "dream", "grigory"],
    starterQuestions: [
      "What troubles you tonight even with Grushenka by your side?",
      "Tell me about the dream of the weeping babe.",
      "Do you swear you had no part in your father's death?",
    ],
    fallbackQuote:
      "Tell me why it is those poor mothers stand there? Why are people poor? Why is the babe poor? Why is the steppe barren?",
    fallbackAttribution:
      "Book IX, Chapter VIII · The Evidence Of The Witnesses. The Babe",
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
    preferredBooks: ["Book XI."],
    passageKeywords: ["smerdyakov", "lawful", "murder", "ivan", "three thousand", "murderer"],
    starterQuestions: [
      "Why do you claim Ivan is the real murderer?",
      "Do you feel no remorse for what happened to Fyodor Pavlovich?",
      "Why did you return the money instead of fleeing to France?",
    ],
    fallbackQuote:
      "And so I want to prove to your face this evening that you are the only real murderer in the whole affair, and I am not the real murderer, though I did kill him.",
    fallbackAttribution:
      "Book XI, Chapter VIII · The Third And Last Interview With Smerdyakov",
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
    preferredBooks: ["Book XI."],
    passageKeywords: ["ivan", "snowstorm", "smerdyakov", "guilt", "murderer", "court"],
    starterQuestions: [
      "What did Smerdyakov just confess to you in the garret?",
      "Will you testify tomorrow to save Dmitry?",
      "Do you still believe that everything is permitted?",
    ],
    fallbackQuote:
      "If it’s not Dmitri, but Smerdyakov who’s the murderer, I share his guilt, for I put him up to it.",
    fallbackAttribution: "Book XI, Chapter VII · The Second Visit To Smerdyakov",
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
    preferredBooks: ["Book XI."],
    passageKeywords: ["devil", "nightmare", "hallucination", "sofa", "phantom", "gentleman"],
    starterQuestions: [
      "You are only my own fevered hallucination—why won't you vanish?",
      "Why do you mock my Geological Cataclysm and Grand Inquisitor?",
      "Do you exist at all, or do you merely echo my worst thoughts?",
    ],
    fallbackQuote:
      "I am x in an indeterminate equation. I am a sort of phantom in life who has lost all beginning and end, and who has even forgotten his own name.",
    fallbackAttribution: "Book XI, Chapter IX · The Devil. Ivan’s Nightmare",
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
    preferredBooks: ["Book XII."],
    passageKeywords: ["katerina", "letter", "mathematical", "witness", "document", "katya"],
    starterQuestions: [
      "Why did you produce Dmitry's letter right after defending him?",
      "Were you trying to ruin Dmitry, or to protect Ivan?",
      "Do you regret your testimony now?",
    ],
    fallbackQuote:
      "Here is a document, a letter ... take it, read it quickly, quickly! It’s a letter from that monster ... that man there, there!",
    fallbackAttribution: "Book XII, Chapter V · A Sudden Catastrophe",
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
    preferredBooks: ["Book XII."],
    passageKeywords: ["fetyukovitch", "jury", "guilty", "acquit", "mercy", "justice"],
    starterQuestions: [
      "How could the jury convict Dmitry with no direct proof?",
      "Did your closing speech about fatherhood alienate the jurors?",
      "What does this verdict say about Russian justice?",
    ],
    fallbackQuote:
      "Better acquit ten guilty men than punish one innocent man!",
    fallbackAttribution: "Book XII, Chapter XIII · A Corrupter Of Thought",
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
    preferredBooks: ["Book XII.", "EPILOGUE"],
    passageKeywords: ["siberia", "guilty", "america", "russia", "innocent", "jury"],
    starterQuestions: [
      "How will you endure the sentence to Siberia?",
      "Are you considering Ivan's plan to escape to America?",
      "What keeps your spirit alive after the guilty verdict?",
    ],
    fallbackQuote:
      "But, before God, I repeat to you, I am innocent of my father’s blood! For the last time I repeat, it wasn’t I killed him!",
    fallbackAttribution: "Book XII, Chapter XIV · The Peasants Stand Firm",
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
