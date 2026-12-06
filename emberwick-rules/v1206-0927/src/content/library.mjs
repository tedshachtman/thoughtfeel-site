// What is on the shelves of the Company's Library (LEARNING-DESIGN.md, section 26; Classroom DNA, the Curiosity
// Raffle, the Parking Lot, "Missed a day?").
//
// A raffle lesson is asked by one kid and built overnight. Day one it opens for the asker alone; day two for the
// whole Company. `by` is a code, never a name: Mr. S's laptop puts the name on. `day` is the school day the asker
// gets it (a day number, or 'today' / 'yesterday' for the samples that ship with the game).
//
// The nightly pipeline adds one entry here and one script in content/lessons/ per drawn card. Nothing else changes.

export const SHELVES = [
  { id: 'asked', name: 'Asked by the Company', empty: 'The first questions come in when the Company starts asking.' },
  { id: 'lot', name: 'The Parking Lot', empty: 'Parked questions get their answers here.' },
  { id: 'missed', name: 'Missed a day?', empty: 'Each night\'s story waits here once it has been told.' },
];

export const BOOKS = [
  { id: 'raffle-fan', shelf: 'asked', title: 'How does a fan make you cooler?', by: 'K07', guess: 'It makes the air colder.', lesson: 'raffle-fan', day: 'yesterday', idea: 'ask.fan' },
  { id: 'raffle-stars', shelf: 'asked', title: 'Why can\'t you see stars in the daytime?', by: 'K11', guess: 'They go to the other side of the world.', lesson: null, day: 'today' },
  { id: 'lot-moon', shelf: 'lot', title: 'Why does the moon follow the car?', answer: ['It doesn\'t follow you. It is so far away that driving a few miles hardly changes where you see it.', 'Trees by the road are close, so they slide past fast. A far hill slides past slowly. The moon is so much farther that it doesn\'t seem to slide at all.', 'Try it: hold up a thumb and walk. The thumb moves across the room. The moon stays put.'] },
  { id: 'ep-oil-night', shelf: 'missed', title: 'The oil night', lesson: 'ep-oil-night', after: 'lesson:ep-oil-night' },
  { id: 'ep-crossing', shelf: 'missed', title: 'The crossing', lesson: 'ep-crossing', after: 'lesson:ep-crossing' },
];
