// Who stands where in the walkable town, and which existing chat prompt
// (scene + character key in public/characterPrompts.json) each one uses.

export interface TownPerson {
  id: string;
  name: string;
  label: string;
  avatar: string;
  x: number;
  z: number;
  ry: number;
  scene: string;
  character: string;
  where: string;
  suggestions: string[];
  white?: boolean;
  dark?: boolean;
  bench?: boolean;
}

export const PEOPLE: TownPerson[] = [
  {
    id: "ivan", name: "Ivan Fyodorovich", label: "Ivan", avatar: "ivan",
    x: 4.2, z: 30, ry: -2.6, scene: "scene3", character: "Ivan",
    where: "Under a street lamp",
    suggestions: ["What did Smerdyakov tell you?", "Are you ill?", "Is everything permitted?"],
  },
  {
    id: "smerdyakov", name: "Smerdyakov", label: "Smerdyakov", avatar: "smerdyakov",
    x: -7.6, z: 12.5, ry: 2, scene: "scene3", character: "Smerdyakov",
    where: "At Marya Kondratyevna’s",
    suggestions: ["Why did you do it?", "Does Ivan know?", "Put down the rope."],
  },
  {
    id: "fyodor", name: "Fyodor Pavlovich", label: "Fyodor", avatar: "fyodor",
    x: 7.8, z: 18, ry: -1.8, scene: "scene1", character: "Fyodor",
    where: "At his own gate",
    suggestions: ["Why did you make a scene?", "What do you think of the elder?", "Do you love your sons?"],
  },
  {
    id: "katerina", name: "Katerina Ivanovna", label: "Katerina", avatar: "katerina",
    x: 5.4, z: 6, ry: -1.2, scene: "scene4", character: "Katerina",
    where: "On her way from the courthouse",
    suggestions: ["Why did you show the letter?", "Do you love Ivan?", "Do you still love Dmitri?"],
  },
  {
    id: "dmitri", name: "Dmitri Fyodorovich", label: "Dmitri", avatar: "dmitri",
    x: -8.8, z: -19.5, ry: 1.3, scene: "scene2", character: "Dmitry",
    where: "Outside the Metropolis",
    suggestions: ["Where did the money come from?", "Did you kill Grigory?", "What will you do now?"],
  },
  {
    id: "grushenka", name: "Grushenka", label: "Grushenka", avatar: "grushenka",
    x: 9.5, z: -28.5, ry: -1.4, scene: "scene2", character: "Grushenka",
    where: "By the widow Morozova’s",
    suggestions: ["Tell me about the onion.", "Do you love Dmitri?", "Who was the Pole?"],
  },
  {
    id: "alyosha", name: "Alyosha", label: "Alyosha", avatar: "alyosha",
    x: 2.4, z: -43.5, ry: 0.4, scene: "scene2", character: "Alyosha",
    where: "At the monastery gate",
    suggestions: ["Why are you crying?", "What did you dream?", "Did the elder’s body shake your faith?"],
  },
  {
    id: "zosima", name: "Father Zossima", label: "Zossima", avatar: "zosima",
    x: -2.5, z: -53.5, ry: 0.2, scene: "scene1", character: "Father Zossima", white: true,
    where: "In the monastery grounds",
    suggestions: ["Why did you bow to Dmitri?", "Tell me about your brother Markel.", "What is hell?"],
  },
  {
    id: "devil", name: "A gentleman on a bench", label: "?", avatar: "devil",
    x: -5.2, z: 66, ry: 1.9, scene: "scene3", character: "Ivan's Devil", dark: true, bench: true,
    where: "On a bench at the edge of town",
    suggestions: ["Are you real?", "Why do you keep coming back?", "What do you want from me?"],
  },
];

export const ZONES = [
  { x: 9, z: 21, r: 7, name: "Fyodor Pavlovich’s house", sub: "The lights are still on. The old man is waiting for someone." },
  { x: -10, z: -24, r: 7, name: "The Metropolis tavern", sub: "Where Ivan told Alyosha the Grand Inquisitor." },
  { x: 10, z: -30, r: 6, name: "The widow Morozova’s house", sub: "Grushenka lodges in the lodge behind it." },
  { x: -7, z: 10, r: 6, name: "Marya Kondratyevna’s cottage", sub: "Smerdyakov rents a room here." },
  { x: 0, z: -30, r: 9, name: "The market square", sub: "Snow over the stalls. A few lamps still burning." },
  { x: 0, z: -54, r: 10, name: "The Monastery", sub: "Father Zossima’s hermitage lies beyond the church." },
];
