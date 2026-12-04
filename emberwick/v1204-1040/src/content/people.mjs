// The people of Emberwick. Each one's job is their craft (LEARNING-DESIGN.md, section 3).
export const PEOPLE = {
  wren: { name: 'Captain Wren', art: 'wren', craft: 'close-the-book',
    // each pose: its picture, where her feet are across it (ax), and where her staff's light is (in body heights from her feet)
    poses: {
      base: { img: 'wren', ax: 0.49, light: [-0.19, -0.86] }, wave: { img: 'wren-wave', ax: 0.45, light: [-0.18, -0.86] },
      point: { img: 'wren-point', ax: 0.43, light: [-0.2, -0.88] }, offer: { img: 'wren-offer', ax: 0.51, light: [0.2, -0.89] },
      book: { img: 'wren-book', ax: 0.45, light: [-0.17, -0.87] }, proud: { img: 'wren-proud', ax: 0.5, light: [-0.19, -0.87] },
      think: { img: 'wren-think', ax: 0.5, light: [-0.19, -0.87] }, talk: { img: 'wren-talk', ax: 0.46, light: [-0.2, -0.87] },
    } },
  tomas: { name: 'Tomas the mapmaker', art: 'tomas', craft: 'picture-it-first' },
  sola: { name: 'Grandmother Sola', art: 'sola', craft: 'same-story',
    poses: { base: { img: 'sola' }, tell: { img: 'sola-tell' }, both: { img: 'sola-both' }, think: { img: 'sola-think' }, proud: { img: 'sola-proud' }, listen: { img: 'sola-listen' } } },
  june: { name: 'June the sign painter', art: 'june', craft: 'make-it-stick' },
  bartholomew: { name: 'Bartholomew the postman', art: 'bartholomew', craft: 'the-palace' },
  ines: { name: 'Ines the clockmaker', art: 'ines', craft: 'whats-the-rule' },
  kofi: { name: 'Kofi the ferry pilot', art: 'kofi', craft: 'run-it',
    // k: a pose whose picture holds more than the body (a pole overhead) is drawn larger so the body keeps its size
    poses: { base: { img: 'kofi', ax: 0.48 }, talk: { img: 'kofi-talk', ax: 0.42 }, oops: { img: 'kofi-oops', ax: 0.49 }, cheer: { img: 'kofi-cheer', ax: 0.48, k: 1.13 }, count: { img: 'kofi-count', ax: 0.48 } } },
  mirabel: { name: 'Mirabel the weather-watcher', art: 'mirabel', craft: 'predict-then-check' },
  hale: { name: 'Doctor Hale', art: 'hale', craft: 'whats-the-cause' },
  hesper: { name: 'Hesper the naturalist', art: 'hesper', craft: 'made-of' },
  marta: { name: 'Marta at the scales', art: 'marta', craft: 'same-amount',
    poses: { base: { img: 'marta', ax: 0.59 }, talk: { img: 'marta-talk', ax: 0.5 }, point: { img: 'marta-point', ax: 0.46 }, proud: { img: 'marta-proud', ax: 0.57 }, doubt: { img: 'marta-doubt', ax: 0.56 } } },
  nell: { name: 'Nell the printer', art: 'nell', craft: 'will-they-get-it' },
  ansel: { name: 'Ansel the glassblower', art: 'ansel', craft: 'which-tool' },
  pim: { name: 'Pim', art: 'pim', small: true, craft: 'can-i-explain-it', idle: 'hover',
    poses: { base: { img: 'pim' }, ask: { img: 'pim-ask' }, joy: { img: 'pim-joy' }, oops: { img: 'pim-oops' }, fly: { img: 'pim-fly' } } },
  narrator: { name: '' },
};

export const CRAFTS = {
  'close-the-book': { name: 'Close the Book and Say It', phrase: 'Close the book and say it.' },
  'the-palace': { name: 'The Palace', phrase: 'Give it an address.' },
  'make-it-stick': { name: 'Make It Stick', phrase: 'Make it stick.' },
  'picture-it-first': { name: 'Picture It First', phrase: 'Picture it first.' },
  'same-story': { name: 'Same Story', phrase: 'Same story?' },
  'whats-the-rule': { name: 'What\'s the Rule', phrase: 'When I see ___, I do ___.' },
  'run-it': { name: 'Run It In Your Head', phrase: 'Run it in your head.' },
  'predict-then-check': { name: 'Predict Then Check', phrase: 'Predict, then check.' },
  'whats-the-cause': { name: 'What\'s the Data? What\'s the Cause?', phrase: 'What\'s the data? What\'s the cause?' },
  'can-i-explain-it': { name: 'Can I Explain It', phrase: 'Can I explain it?' },
  'say-why': { name: 'Stop and Say Why', phrase: 'Stop and say why.' },
};
