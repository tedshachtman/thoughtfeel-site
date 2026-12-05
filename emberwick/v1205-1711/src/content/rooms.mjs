// The rooms of the house, and the spots in each where a lantern can live.
// Rooms are the settings of the anchor stories, so the room is itself a cue (LEARNING-DESIGN.md, section 12).
// A spot is where the lantern's base rests, in the painting's own pixels (1672 x 941); h is its height on the stage.

const K = 1600 / 1672, KY = 900 / 941;
const S = (name, x, y, h = 110) => ({ name, x: Math.round(x * K), y: Math.round(y * KY), h });

export const ROOMS = {
  kitchen: {
    id: 'kitchen', name: 'The Kitchen', art: 'room-kitchen', moon: [440 * K, 300 * KY],
    spots: [
      S('the table', 930, 610, 128), S('the mantel', 250, 345, 96), S('the baking pan', 610, 606, 112), S('the top of the shelf', 668, 232, 78),
      S('the window seat', 440, 590, 104), S('the stool', 1140, 712, 104), S('the cupboard', 1300, 478, 92), S('the door', 985, 420, 104),
      S('the flour barrel', 1350, 606, 92), S('the pot rack', 1165, 372, 100), S('the hearth', 150, 706, 124), S('the bread oven', 1505, 506, 84), S('the round window', 440, 452, 84),
    ],
  },
  library: {
    id: 'library', name: 'The Library', art: 'room-library', moon: [790 * K, 230 * KY],
    spots: [
      S('the low table', 335, 772, 118), S('the window seat', 640, 588, 100), S('the desk', 1262, 506, 92), S('the rug', 860, 806, 128), S('the step stool', 1505, 728, 108),
      S('the armchair', 590, 578, 96), S('the stack of books', 200, 706, 96), S('the scroll shelf', 1292, 234, 70), S('the ladder', 300, 350, 104), S('the window', 748, 474, 96), S('the chair', 1105, 604, 86),
    ],
  },
  workshop: {
    id: 'workshop', name: 'The Workshop', art: 'room-workshop', moon: [940 * K, 250 * KY],
    spots: [
      S('the workbench', 330, 580, 120), S('the shop counter', 1330, 560, 104), S('the window sill', 860, 480, 100), S('the stool', 1525, 640, 104), S('the drawers', 595, 284, 78),
      S('the lathe', 845, 590, 92), S('the jug shelf', 1500, 362, 76), S('the clock stand', 440, 500, 60), S('the wood crate', 995, 650, 80), S('the tool rack', 190, 345, 64), S('the floor', 760, 830, 128),
    ],
  },
  maproom: {
    id: 'maproom', name: 'The Map Room', art: 'room-maproom', moon: [290 * K, 250 * KY],
    spots: [
      S('the round table', 960, 640, 120), S('the sea chest', 210, 660, 112), S('the writing desk', 1450, 590, 88), S('the bottle shelf', 590, 322, 70), S('the stool', 1365, 668, 100),
      S('the drum', 1130, 652, 88), S('the window sill', 250, 492, 92), S('the map drawers', 1290, 332, 72), S('the globe stand', 475, 650, 60), S('under the ship', 850, 330, 96), S('the floor', 700, 850, 124),
    ],
  },
};

// the order the arrows walk through, ground floor up
export const ROOM_ORDER = ['kitchen', 'workshop', 'library', 'maproom'];
