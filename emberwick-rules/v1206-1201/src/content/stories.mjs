// The story map, the game's copy (LEARNING-DESIGN.md, section 26; Classroom DNA, "One story map for the whole year").
// A story is one line of story words a ten-year-old can say, and the lanterns that tell it. Each lantern tells it in
// its own parts, in the same order, so part 2 of one lantern does the same job as part 2 of the other.
//
// This is a first draft from the lanterns the game has. When the class map for the year exists it replaces this
// file, so the slides, the practice and the game use the same story words.

export const STORIES = [
  {
    id: 'one-kind-first',
    words: 'Different kinds can\'t be put together. Change both to one kind first.',
    tells: {
      'frac.add-unlike': ['Two sizes of piece', 'Rename both in one size of piece', 'Now add the pieces'],
      'frac.sub-unlike': ['Two sizes of piece', 'Rename both in one size of piece', 'Now take pieces away'],
      'frac.common-piece': ['Two denominators', 'Find a number both go into', 'Now the pieces can match'],
    },
  },
  {
    id: 'same-amount',
    words: 'It is the same amount. It is only cut a different way.',
    tells: {
      'frac.same-amount': ['Half a pizza', 'Cut every slice in two', 'Two fourths: still half a pizza'],
      'frac.mixed': ['Two pizzas and one more slice', 'Cut each whole pizza in thirds', 'Seven thirds: still the same pizza'],
    },
  },
  {
    id: 'break-move-drop',
    words: 'Something gets broken. The pieces get carried. They get dropped somewhere new.',
    tells: {
      'sci.break-move-drop': ['Weathering breaks the rock', 'Erosion carries the pieces away', 'Deposition drops them in a new place'],
      'page.stones': ['Bumps knock the corners off a rock', 'The flood rolls the stone and its sand downstream', 'The sand settles where the water slows'],
    },
  },
  {
    id: 'fast-carries',
    words: 'Fast carries. Slow lets go.',
    tells: {
      'page.sandbar': ['Fast water on the outside of the bend carries sand', 'Slow water on the inside drops its sand'],
      'word.deposit': ['A river runs along with its load', 'It slows, sets the load down and leaves it'],
    },
  },
  {
    id: 'little-pushes',
    words: 'Little pushes, again and again, make a big change.',
    tells: {
      'page.stones': ['One bump knocks off one corner', 'Flood after flood, all the way downstream', 'A sharp rock is now a small round stone'],
      'word.erode': ['One rain washes a little of the road away', 'Rain after rain, year after year', 'The whole road is gone'],
    },
  },
  {
    id: 'no-say',
    words: 'Someone else decides. Nobody asks you. You still have to pay.',
    tells: {
      'ss.war-debt': ['Britain chose the war and what it cost', 'No colonist voted on it', 'The colonies got the bill'],
      'ss.no-say': ['Parliament made the tax laws', 'No colonist sat in Parliament', 'The colonists had to pay the tax'],
    },
  },
];

export const storiesOf = (id) => STORIES.filter((s) => s.tells[id]);
