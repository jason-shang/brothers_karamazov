export type SceneId = "scene1" | "scene2" | "scene3" | "scene4";
export type LensId = "alyosha" | "ivan" | "dmitri";

export interface CharacterEncounter {
  /** Exact key in public/characterPrompts.json */
  id: string;
  /** Literary display name */
  displayName: string;
  /** Short name for compact HUD beacons */
  shortName: string;
  /** Exact canonical landmark in Skotoprigonyevsk */
  landmark: string;
  /** Role badge shown to the visitor */
  roleBadge: string;
  /** Avatar path under /static/avatars/ */
  avatar: string;
  /** World-space position of the character/window beacon */
  position: [number, number, number];
  /** Optimal camera vantage point when walking up to converse */
  vantage: [number, number, number];
  /** Warmth/tint color for this landmark's glowing window & acoustic rings */
  beaconColor: string;
  /** Base harmonic frequency (Hz) for spatial audio motif */
  acousticHz: number;
  /** Short poetic whisper shown when approaching */
  whisper: string;
  /** 3 scene-authentic suggested opening prompts */
  suggestedPrompts: string[];
  /** Whether this encounter shifts dramatically under Ivan's Lens (Act III Devil) */
  spectralShift?: boolean;
}

export interface ActDefinition {
  id: SceneId;
  roman: string;
  title: string;
  timeLabel: string;
  subtitle: string;
  defaultLens: LensId;
  lensSuggestionNote: string;
  /** Starting camera position when entering this Act */
  spawnPosition: [number, number, number];
  /** Starting look-at point */
  spawnLookAt: [number, number, number];
  /** Weather & atmosphere profile for the 3D scene and spatial wind */
  weather: {
    snowDensity: number;
    windSpeed: number;
    fogDensity: number;
    starIntensity: number;
    skyTint: string;
    groundTint: string;
  };
  characters: CharacterEncounter[];
}

export interface LensDefinition {
  id: LensId;
  keyHint: "1" | "2" | "3";
  name: string;
  title: string;
  subtitle: string;
  epigraph: string;
  accentHex: string;
  secondaryHex: string;
  beamHex: string;
  fogHex: string;
  skyTopHex: string;
  skyBottomHex: string;
  monasteryHaloHex: string;
  flickerSpeed: number;
  flickerDepth: number;
}

/** Smooth winding lane center X as a function of Z (-48 north to +26 south). */
export function getLaneCenterX(z: number): number {
  return Math.sin(z * 0.068) * 2.15 + Math.cos(z * 0.031) * 0.65;
}

export const LENSES: Record<LensId, LensDefinition> = {
  alyosha: {
    id: "alyosha",
    keyHint: "1",
    name: "Alyosha",
    title: "Sacred Golden Twilight",
    subtitle: "Active love · Luminous earth",
    epigraph:
      "Each of us is responsible for all, and I more than all the others.",
    accentHex: "#eab96b",
    secondaryHex: "#f7dfb0",
    beamHex: "#ffcf7c",
    fogHex: "#0f1422",
    skyTopHex: "#0a0f1e",
    skyBottomHex: "#1c2235",
    monasteryHaloHex: "#f6c978",
    flickerSpeed: 2.2,
    flickerDepth: 0.09,
  },
  ivan: {
    id: "ivan",
    keyHint: "2",
    name: "Ivan",
    title: "Euclidean Fracture",
    subtitle: "Non-Euclidean geometry · Lucid fever",
    epigraph:
      "It is not God that I do not accept, only I most respectfully return Him the ticket.",
    accentHex: "#88b4ff",
    secondaryHex: "#e6c36e",
    beamHex: "#9fc5ff",
    fogHex: "#070b17",
    skyTopHex: "#040711",
    skyBottomHex: "#101b32",
    monasteryHaloHex: "#7ca5ee",
    flickerSpeed: 4.8,
    flickerDepth: 0.14,
  },
  dmitri: {
    id: "dmitri",
    keyHint: "3",
    name: "Dmitri",
    title: "Fevered Passion & Sparks",
    subtitle: "Embers on the Mokroe road · Restless flame",
    epigraph:
      "Beauty is a fearful and awful thing—the battlefield is the heart of man.",
    accentHex: "#eb6f47",
    secondaryHex: "#f6b26b",
    beamHex: "#ff8c52",
    fogHex: "#170c10",
    skyTopHex: "#10060a",
    skyBottomHex: "#2a1317",
    monasteryHaloHex: "#e87a4e",
    flickerSpeed: 6.4,
    flickerDepth: 0.22,
  },
};

export const LENS_ORDER: LensId[] = ["alyosha", "ivan", "dmitri"];

export const ACTS: ActDefinition[] = [
  {
    id: "scene1",
    roman: "I",
    title: "The Monastery & The Tavern",
    timeLabel: "Late August · Dusk",
    subtitle: "Vespers drift from the hermitage as candles wake along the tavern road.",
    defaultLens: "alyosha",
    lensSuggestionNote: "Tuned to Alyosha's Lens — Sacred Golden Twilight",
    spawnPosition: [getLaneCenterX(14), 1.68, 14],
    spawnLookAt: [getLaneCenterX(-4), 1.9, -4],
    weather: {
      snowDensity: 0.25,
      windSpeed: 0.32,
      fogDensity: 0.025,
      starIntensity: 0.55,
      skyTint: "#13192a",
      groundTint: "#20252f",
    },
    characters: [
      {
        id: "Father Zossima",
        displayName: "Father Zossima",
        shortName: "Zossima",
        landmark: "The Monastery · Father Zossima's Cell",
        roleBadge: "Monastery Visitor",
        avatar: "/static/avatars/zosima.png",
        position: [-4.4, 2.1, -27.5],
        vantage: [-0.8, 1.68, -22.5],
        beaconColor: "#f7cc7b",
        acousticHz: 220,
        whisper: "Incense and dying candlelight spill from the elder's cell.",
        suggestedPrompts: [
          "Elder, how can one love humanity when the cruelty of the world feels unbearable?",
          "Tell me again of your brother Markel and the duel that led you to this cell.",
          "What do you mean when you say every one of us is guilty before all?",
        ],
      },
      {
        id: "Fyodor",
        displayName: "Fyodor Pavlovich",
        shortName: "Fyodor",
        landmark: "Monastery Road · Ivan's Carriage",
        roleBadge: "Carriage Companion",
        avatar: "/static/avatars/fyodor.png",
        position: [5.4, 1.9, -7.5],
        vantage: [1.6, 1.68, -3.5],
        beaconColor: "#e8984c",
        acousticHz: 196,
        whisper: "Carriage lamps rock beside the birch ditch; laughter rings bitter.",
        suggestedPrompts: [
          "Why did you crash the Father Superior's dinner after kneeling to Zossima?",
          "Did Father Zossima's words about lying to yourself truly pierce you?",
          "Are you really going to drag Alyosha out of the monastery tonight?",
        ],
      },
      {
        id: "Ivan-roleplay",
        displayName: "Ivan Karamazov",
        shortName: "Ivan (Tavern)",
        landmark: "The Metropolis Tavern",
        roleBadge: "Roleplaying as Alyosha",
        avatar: "/static/avatars/ivan.png",
        position: [-6.4, 2.0, 4.5],
        vantage: [-2.0, 1.68, 7.8],
        beaconColor: "#9cc0ff",
        acousticHz: 246.94,
        whisper: "Behind the steamed tavern glass, Ivan sets down his cherry jam.",
        suggestedPrompts: [
          "Ivan, why did the Grand Inquisitor believe mankind cannot bear Christ's freedom?",
          "If the prisoner only answered with a silent kiss, did the Inquisitor truly win?",
          "Your poem praises Jesus—is this rebellion, or a desperate plea for faith?",
        ],
      },
      {
        id: "Alyosha-roleplay",
        displayName: "Alyosha Karamazov",
        shortName: "Alyosha (Tavern)",
        landmark: "The Metropolis Tavern",
        roleBadge: "Roleplaying as Ivan",
        avatar: "/static/avatars/alyosha.png",
        position: [-6.2, 2.0, -0.5],
        vantage: [-1.8, 1.68, 2.6],
        beaconColor: "#f3c778",
        acousticHz: 261.63,
        whisper: "By the tavern door, Alyosha listens with luminous, troubled eyes.",
        suggestedPrompts: [
          "Tell me honestly, Alyosha: would you build human happiness on one child's tear?",
          "Why do you think people surrender conscience so eagerly for miracle, mystery, and authority?",
          "What did that silent kiss upon the bloodless ninety-year-old lips mean to you?",
        ],
      },
    ],
  },
  {
    id: "scene2",
    roman: "II",
    title: "Cana of Galilee & Mokroe",
    timeLabel: "Night After Zossima's Death",
    subtitle: "Stars burn above the monastery earth while champagne lamps blaze down the Mokroe road.",
    defaultLens: "dmitri",
    lensSuggestionNote: "Tuned to Dmitri's Lens — Fevered Passion & Sparks",
    spawnPosition: [getLaneCenterX(12), 1.68, 12],
    spawnLookAt: [getLaneCenterX(-8), 1.8, -8],
    weather: {
      snowDensity: 0.42,
      windSpeed: 0.48,
      fogDensity: 0.024,
      starIntensity: 1.0,
      skyTint: "#0b1123",
      groundTint: "#1c2130",
    },
    characters: [
      {
        id: "Alyosha",
        displayName: "Alyosha Karamazov",
        shortName: "Alyosha",
        landmark: "Monastery Courtyard · Beneath the Stars",
        roleBadge: "Town Acquaintance",
        avatar: "/static/avatars/alyosha.png",
        position: [-4.2, 1.65, -24.5],
        vantage: [-0.5, 1.68, -19.2],
        beaconColor: "#f6cc7a",
        acousticHz: 261.63,
        whisper: "Beneath the vault of stars, Alyosha weeps and embraces the damp earth.",
        suggestedPrompts: [
          "Alyosha, why are you weeping and kissing the earth tonight?",
          "Did Grushenka's tale of the wicked woman and the onion restore your heart?",
          "What did you see in your dream of the wedding at Cana of Galilee?",
        ],
      },
      {
        id: "Grushenka",
        displayName: "Grushenka Svetlova",
        shortName: "Grushenka",
        landmark: "The Inn at Mokroe · Feast Hall",
        roleBadge: "Mokroe Guest",
        avatar: "/static/avatars/grushenka.png",
        position: [6.4, 2.05, -2.5],
        vantage: [2.0, 1.68, 1.8],
        beaconColor: "#f08558",
        acousticHz: 293.66,
        whisper: "Gypsy song and clinking crystal spill across the Mokroe porch.",
        suggestedPrompts: [
          "When your former officer sat across from you tonight, what shattered the spell?",
          "Are you truly willing to follow Mitya wherever his storm carries him?",
          "You spoke to Alyosha of an onion—do you believe grace can still reach us here?",
        ],
      },
      {
        id: "Dmitry",
        displayName: "Dmitri Karamazov",
        shortName: "Dmitri",
        landmark: "The Inn at Mokroe · Side Room",
        roleBadge: "Town Acquaintance",
        avatar: "/static/avatars/dmitri.png",
        position: [6.0, 1.95, -13.0],
        vantage: [1.8, 1.68, -8.5],
        beaconColor: "#eb6c44",
        acousticHz: 185,
        whisper: "A feverish shadow paces behind the side-room glass, waking from a dream of a weeping babe.",
        suggestedPrompts: [
          "Mitya, tell me of the dream of the starving babe that woke you.",
          "The prosecutors press you about the three thousand roubles—what weighs heaviest on your soul?",
          "Do you truly feel reborn even with the investigators at the door?",
        ],
      },
    ],
  },
  {
    id: "scene3",
    roman: "III",
    title: "The Winter Storm & The Nightmare",
    timeLabel: "Snowy Eve Before the Trial",
    subtitle: "Blizzard gusts bury the fences; beneath a lone streetlamp, a gentleman waits.",
    defaultLens: "ivan",
    lensSuggestionNote: "Tuned to Ivan's Lens — Euclidean Fracture & Hallucination",
    spawnPosition: [getLaneCenterX(14), 1.68, 14],
    spawnLookAt: [getLaneCenterX(-8), 1.8, -8],
    weather: {
      snowDensity: 1.0,
      windSpeed: 0.92,
      fogDensity: 0.032,
      starIntensity: 0.2,
      skyTint: "#070b15",
      groundTint: "#283042",
    },
    characters: [
      {
        id: "Smerdyakov",
        displayName: "Pavel Smerdyakov",
        shortName: "Smerdyakov",
        landmark: "Marya Kondratyevna's Lodging",
        roleBadge: "Town Acquaintance",
        avatar: "/static/avatars/smerdyakov.png",
        position: [-6.5, 1.9, 3.2],
        vantage: [-2.1, 1.68, 6.8],
        beaconColor: "#c8b37a",
        acousticHz: 174.61,
        whisper: "Behind a crooked fence, a yellow tallow lamp burns beside a drawn bench.",
        suggestedPrompts: [
          "Why did you tell Ivan that he—not you—was the true murderer?",
          "You dreamed of opening a café in Moscow or fleeing to France—why abandon it now?",
          "If 'everything is permitted,' why does this room feel so cold and final?",
        ],
      },
      {
        id: "Ivan",
        displayName: "Ivan Karamazov",
        shortName: "Ivan",
        landmark: "Snowy Lane in Skotoprigonyevsk",
        roleBadge: "Town Acquaintance",
        avatar: "/static/avatars/ivan.png",
        position: [-2.5, 1.85, -9.5],
        vantage: [0.6, 1.68, -4.4],
        beaconColor: "#8cb6ff",
        acousticHz: 233.08,
        whisper: "Footprints stagger through drifting snow; Ivan clutches his brow in the gale.",
        suggestedPrompts: [
          "Ivan, you are trembling in the blizzard—what did Smerdyakov just hand you?",
          "Will you walk into the courtroom tomorrow and confess your share of the guilt?",
          "Did your own maxim that all is permitted finally come home to roost?",
        ],
      },
      {
        id: "Ivan's Devil",
        displayName: "Ivan's Devil",
        shortName: "The Devil",
        landmark: "Ivan's Parlor · Opposite the Couch",
        roleBadge: "Roleplaying as Ivan",
        avatar: "/static/avatars/devil.png",
        position: [5.4, 1.85, -18.5],
        vantage: [1.5, 1.68, -13.6],
        beaconColor: "#9aaeff",
        acousticHz: 277.18,
        whisper: "A shabby gentleman leans beneath the parlor streetlamp—sharper through Ivan's mind.",
        suggestedPrompts: [
          "You are nothing but my own nightmare and stupidity—why do you keep returning?",
          "Mock my 'Geological Cataclysm' if you like, but do you believe in God yourself?",
          "If I am only speaking to myself, why do you know thoughts I refuse to admit?",
        ],
        spectralShift: true,
      },
    ],
  },
  {
    id: "scene4",
    roman: "IV",
    title: "The Courtroom",
    timeLabel: "The Trial of Dmitri Karamazov",
    subtitle: "Frost glitters on the courthouse steps; the verdict hangs heavy in the winter mist.",
    defaultLens: "dmitri",
    lensSuggestionNote: "Tuned to Dmitri's Lens — The Verdict's Ember",
    spawnPosition: [getLaneCenterX(8), 1.68, 8],
    spawnLookAt: [0, 2.2, -18],
    weather: {
      snowDensity: 0.65,
      windSpeed: 0.56,
      fogDensity: 0.027,
      starIntensity: 0.35,
      skyTint: "#100d15",
      groundTint: "#252430",
    },
    characters: [
      {
        id: "Katerina",
        displayName: "Katerina Ivanovna",
        shortName: "Katerina",
        landmark: "Courthouse · Outside the Witness Stand",
        roleBadge: "Courthouse Observer",
        avatar: "/static/avatars/katerina.png",
        position: [-5.6, 1.95, -11.5],
        vantage: [-1.8, 1.68, -6.8],
        beaconColor: "#e6a489",
        acousticHz: 311.13,
        whisper: "Beside the frosted stone colonnade, Katerina clutches the fatal letter.",
        suggestedPrompts: [
          "Katerina, first you defended Mitya—what drove you to produce that 'mathematical proof'?",
          "Was it justice you sought on the stand, or saving Ivan from collapse?",
          "Now that the verdict has fallen, do you believe Dmitri actually struck the blow?",
        ],
      },
      {
        id: "Fetyukovich",
        displayName: "Fetyukovich",
        shortName: "Fetyukovich",
        landmark: "Courthouse · Defense Bench",
        roleBadge: "Courthouse Observer",
        avatar: "/static/avatars/fetyukovich.png",
        position: [5.6, 1.95, -11.5],
        vantage: [1.8, 1.68, -6.8],
        beaconColor: "#d9b97e",
        acousticHz: 207.65,
        whisper: "Beneath the portico lamps, the famous Petersburg advocate gathers his papers in disbelief.",
        suggestedPrompts: [
          "Counselor, your closing speech moved the entire hall—why did the peasants still convict him?",
          "Do you think the court mistook Mitya's wild honesty for a murderer's calculation?",
          "What becomes of justice when circumstantial prejudice outweighs mercy?",
        ],
      },
      {
        id: "Dmitry",
        displayName: "Dmitri Karamazov",
        shortName: "Dmitri",
        landmark: "Courthouse · Prisoner's Dock",
        roleBadge: "Town Acquaintance",
        avatar: "/static/avatars/dmitri.png",
        position: [0.0, 2.05, -22.8],
        vantage: [0.0, 1.68, -17.2],
        beaconColor: "#f07c4f",
        acousticHz: 185,
        whisper: "Behind the tall courthouse windows, Mitya faces the road to Siberia.",
        suggestedPrompts: [
          "Mitya, the jury has spoken—how do you bear the thought of the mines in Siberia?",
          "Would you really take Ivan's escape plan to America with Grushenka?",
          "Even convicted, you swore you are innocent of your father's blood—what sustains you now?",
        ],
      },
    ],
  },
];

export function getActById(sceneId: SceneId): ActDefinition {
  return ACTS.find((act) => act.id === sceneId) ?? ACTS[0];
}

export function getCharacterInAct(
  sceneId: SceneId,
  characterId: string
): CharacterEncounter | undefined {
  return getActById(sceneId).characters.find((c) => c.id === characterId);
}

/**
 * Canon-faithful local literary fallback when /api/chat returns an error
 * (e.g. running locally without Vercel OIDC / AI Gateway credentials).
 */
const FALLBACK_BANK: Record<string, string[]> = {
  "scene1:Father Zossima": [
    "My child, draw closer to the candle; my strength ebbs, yet my heart is full of light. Do not despair at the darkness outside these walls. Remember what my brother Markel learned before his passing: every one of us is guilty before all, and for all. Begin not by judging the world from afar, but with one small, humble deed of active love.",
    "Long ago, before an absurd duel, I struck my orderly in pride—and suddenly the morning birds and sunlit leaves rebuked my blindness. Forgiveness is not weakness; it is the sole key that unlocks paradise, which is hidden within each of us even now.",
    "Look upon even the buffoon and the sinner with tenderness, for shame often wears a jester's mask. Love every leaf, every ray of God's light, and your soul will not fear the gathering night.",
  ],
  "scene1:Fyodor": [
    "Ha! Climb in, climb in—mind the mud! They think old Fyodor Pavlovich is merely a shameless clown, do they? Well, if they want a scandal at the Father Superior's table, I gave them an opera! And yet… when that frail elder looked straight through my antics, I swear my knees gave way of their own accord.",
    "Don't preach to me about restraint! Zossima told me not to lie to myself—easy for a saint to say! Meanwhile my own son Dmitri threatens me over Grushenka and money I owe him nothing of. As for Alyosha, I'm taking him back from those chanting monks!",
    "Tell me honestly, riding here in Ivan's carriage: if there is no immortality, as my clever scholar Ivan hints, why shouldn't a man enjoy his last drops of cognac while the wheels still turn?",
  ],
  "scene1:Ivan-roleplay": [
    "Listen closely, Alyosha—don't look away. In sixteenth-century Seville, Christ returns silently and the ninety-year-old Cardinal arrests Him. Why? Because You offered mankind terrible freedom of conscience, and weak, rebellious creatures cannot bear it! They beg for bread, miracle, mystery, and authority.",
    "You say the prisoner answers the Inquisitor's indictment only by stepping forward and kissing his bloodless lips. Yes—that is the end of my poem. The old man opens the prison door into the dark alleys and whispers, 'Go, and come no more.' Yet the kiss glows in his heart, even though he holds to his idea.",
    "Don't ask me whether I am on the side of the Inquisitor or the Prisoner, brother. My Euclidean mind can count the tears of innocent children, and for that ticket to future harmony I must hand it back. Tell me—what keeps your faith unbroken?",
  ],
  "scene1:Alyosha-roleplay": [
    "Ivan, my heart aches hearing you speak like this. Your Grand Inquisitor does not truly love mankind—he despises them as a herd who trade their souls for earthly bread. Christ refused to enslave us with stones turned to bread because love coerced is no love at all.",
    "And yet, Ivan, your poem is not mockery—it is in praise of Jesus! Why else does the silent kiss burn in the Inquisitor's chest? You cannot extinguish that flame with Euclid's geometry alone.",
    "Brother, I cannot answer every riddle of suffering with arguments, but I know there is One who can forgive everything, because He gave His innocent blood for all. Will you truly live by 'everything is permitted'?",
  ],
  "scene2:Alyosha": [
    "Forgive my tears—they are tears of joy, not despair. Earlier today, when Father Zossima's body showed corruption, my faith cracked and I echoed Ivan's rebellion. I even went with Rakitin to Grushenka, expecting temptation… and instead found a sister who offered me pure compassion.",
    "She told me of the wicked woman who had only ever given a single onion to a beggar, and it pierced my heart. Back in the cell, I dreamed of the wedding at Cana of Galilee—and Father Zossima himself smiled and bade me rejoice.",
    "Look up at the Milky Way shining over the domes. Suddenly I felt threads from all God's worlds touching my soul, and I fell down to kiss the earth. Tomorrow I leave the monastery to live in the world, just as the Elder commanded.",
  ],
  "scene2:Grushenka": [
    "Pour another glass and sit beside me, friend—don't mind the noise from the hall! Five whole years I tormented myself over that Polish officer, nursing pride and spite like a wound. One look at his cold, haughty face tonight and the phantom crumbled into dust!",
    "And Mitya—oh, my fierce, foolish falcon! How cruelly I teased him, and yet he loves me with his whole reckless soul. Earlier Alyosha looked at me as if I were a human being with a soul worth saving… and I want to live honestly now, to work, to pray, to stand by Mitya!",
    "I am a wicked woman, I know I am, perhaps I have never given more than one little onion in my life—yet tonight I feel God's mercy is wide enough for every sinner in this room!",
  ],
  "scene2:Dmitry": [
    "Wait—sit down, let me catch my breath! They've been grilling me all night about those three thousand roubles, turning my pockets inside out, hunting for blood on my cuffs! Yes, I am wild, I stole Katerina's money in dishonor, I nearly killed old Grigory—but I did NOT shed my father's blood!",
    "Just now I fell asleep on the chest and dreamed of a burned Russian village, freezing mothers, and a tiny starving babe crying in the snow. 'Why is the babe crying?' I kept asking. My heart cracked right open.",
    "Grushenka loves me—can you believe it? Even if they haul me off in chains at dawn, a new man has woken inside Mitya Karamazov tonight. We are all guilty for the starving babe!",
  ],
  "scene3:Smerdyakov": [
    "Step carefully around the bench, sir; the room is cramped and the tallow smells poorly. You come after Ivan Fyodorovich—he just left trembling like a schoolboy. He preached so eloquently that without God everything is permitted, yet when I merely carried out his unspoken wish, he lost his nerve.",
    "Why should I care for Moscow or France now? My illness is finishing what my birth began. I was born a lackey's bastard in a bathhouse while the Karamazovs feasted on fine phrases.",
    "I gave him back the three thousand roubles. Let him carry them into court tomorrow if he dares. He won't—he is too proud and too squeamish, which makes him the chief murderer after all.",
  ],
  "scene3:Ivan": [
    "Keep your lantern back—the snow is blinding, or perhaps it is my own head burning. I have just left Smerdyakov for the third time. He handed me the blood-stained three thousand roubles and looked me in the eye: 'You are the real murderer, Ivan Fyodorovich.'",
    "I wanted my father dead—God knows I loathed him—and I left for Moscow when Smerdyakov hinted at the signals. Did my clever theories pull the iron paperweight down? Tomorrow I must walk into that courtroom and confess everything.",
    "That is the terror of it: I have the pride to put God's universe on trial, yet I cannot even bear the weight of one night in Skotoprigonyevsk. Do you see someone waiting by my parlor lamp ahead, or is the fever winning?",
  ],
  "scene3:Ivan's Devil": [
    "Ah, mon cher Ivan—still glaring at me as though I tracked slush across your Persian rug? Relax your brow! If I am merely the embodiment of your own duller thoughts, then insulting me is remarkably poor manners toward yourself.",
    "You fancy yourself a towering rebel—The Grand Inquisitor, the Geological Cataclysm, 'everything is permitted'! Yet the moment Smerdyakov takes your syllabus seriously, you shiver with bourgeois remorse. Admit it: your atheism is a terribly thin coat against a Russian winter.",
    "Je pense, donc je suis—even a modest devil must shiver in space and long to incarnate as a merchant's wife lighting candles in church! Still, without my little negative minus-sign, your earnest universe would dissolve into sheer boredom, wouldn't it?",
  ],
  "scene4:Katerina": [
    "Do not look at me with pity—I deserve none! First I stood before the court and defended Dmitri, sacrificing my own name so they might see his generosity. And then I saw Ivan breaking before our very eyes, babbling of devils to save his brother, and something snapped inside me!",
    "I thrust Mitya's drunken letter into their hands like a dagger and called it 'mathematical proof' of parricide. Oh God, I convicted an innocent man to shield Ivan—the only man I ever truly loved, while my passion for Dmitri was nothing but wounded pride!",
    "How do you wash a stain like that from your conscience? I bowed to the ground before Dmitri once, and ever since I wanted him to betray me just so I could tower over him in forgiveness. Now I have destroyed him.",
  ],
  "scene4:Fetyukovich": [
    "Unbelievable—an utter travesty of reason and mercy! We dismantled every circumstantial thread: no clear motive proved, the missing roubles unverified, the father himself a grotesque negation of fatherhood—and yet twelve frightened jurors returned 'Guilty, without leniency!'",
    "In Petersburg they will ask how a Russian court could condemn a passionate, open-hearted man on prejudice alone. It is better that ten guilty men walk free than one innocent soul be crushed by our haste to punish!",
    "Look at the crowd filing out into the frost. They wanted a tidy villain rather than face the tangled tragedy of the Karamazov family. My rhetoric won their applause, yet failed to touch their mercy.",
  ],
  "scene4:Dmitry": [
    "So—the peasants stood firm, eh? Twenty years in the Siberian mines! My knees felt strangely hollow when the foreman read it out, as if the floor of the world dropped away beneath the dock.",
    "It isn't the chains I dread most—it's the humiliation, the guards' whips, the fear that my pride will flare up and I'll strike someone and truly become a murderer at last. And Grushenka… how can I drag her into that frozen pit?",
    "Ivan whispered of an escape—fleeing with Grushenka across the ocean to America. Yet how could Mitya Karamazov live without Russia? Even if we ran to the ends of the earth, we would have to come back to this bitter, beloved soil someday.",
  ],
};

export function generateLocalFallbackReply(
  scene: SceneId,
  character: string,
  userMessage: string,
  turnIndex: number
): string {
  const key = `${scene}:${character}`;
  const bank = FALLBACK_BANK[key];
  if (!bank || bank.length === 0) {
    return "The lantern flame flickers against the winter draft. Speak on—the night in Skotoprigonyevsk is long, and every voice here carries its own truth.";
  }

  // Pick a reply influenced by the user's keywords or turn index for responsiveness
  const lower = userMessage.toLowerCase();
  if (lower.includes("onion") || lower.includes("grushenka") || lower.includes("love")) {
    return bank[1 % bank.length];
  }
  if (
    lower.includes("god") ||
    lower.includes("devil") ||
    lower.includes("permitted") ||
    lower.includes("siberia") ||
    lower.includes("proof")
  ) {
    return bank[2 % bank.length];
  }
  return bank[turnIndex % bank.length];
}
