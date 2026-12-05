// Pages from Captain Wren's field book: short true readings that the first lessons are built on.
// Each is a lantern. A page has its words, the picture that comes alive for it, the key points a kid
// ticks after saying it, and problems that ask for the idea in new forms.
//
// The facts: moths and lamps is Fabian and others, 2024 (insects turn their backs to the brightest light;
// a lamp makes them circle). Fireflies: light from luciferin and luciferase, nearly all of the energy as
// light, and each species flashes its own pattern.

const opt = (html, ok, tag) => ({ html, ok: !!ok, tag });

const moth = {
  id: 'page.moth-light', dinner: 'why moths circle a lamp', name: 'Why moths circle a lamp', subject: 'science', family: 'night-pages', room: 'library', craft: 'close-the-book',
  say: 'A moth keeps its back to the brightest light, to know which way is up. A lamp tricks it, so it circles.',
  story: { name: 'The trick', tell: 'The sky was always the brightest thing. A lamp is a small, close sky in the wrong place.' },
  page: {
    title: 'Why moths circle a lamp', art: 'page-sky', illus: 'moth',
    lines: [
      'For millions of years, the brightest thing at night was the sky.',
      'So a moth keeps its back to the brightest light. That tells the moth which way is up.',
      'A lamp tricks the moth. It turns its back to the lamp, again and again, and that makes it fly in circles.',
    ],
  },
  points: ['A moth keeps its back to the brightest light.', 'That is how it knows which way is up.', 'A lamp tricks it, so it flies in circles.'],
  // what the reading coach needs to coach this page (film/reading.mjs; the same fields as a part of an article)
  coach: {
    see: true,
    gist: { keys: [['moth'], ['back', 'light', 'up', 'lamp', 'circle', 'trick']], good: 'A moth keeps its back to the brightest light to know which way is up, and a lamp tricks it into circling.' },
    why: { fact: 'It turns its back to the lamp, again and again, and that makes it fly in circles.', ask: 'Why does turning its back to a lamp make a moth fly in circles?', keys: [['close', 'near', 'around', 'side', 'keep', 'again', 'turn', 'pass', 'move', 'behind']], good: 'Because the lamp is close. As the moth flies past, the lamp ends up on a new side, so the moth has to turn again and again.', hint: 'Walking across the yard while you keep one shoulder toward a pole. You end up going around the pole.' },
    idea: { name: 'the moth', parts: ['keeps its back to the brightest light', 'that tells the moth which way is up', 'a lamp tricks the moth into circles'] },
    qs: [{ ask: 'What does a moth use the brightest light for?', keys: [['up', 'which way', 'back', 'steer', 'straight', 'level']], good: 'To know which way is up: a moth keeps its back to the brightest light.' },
      { ask: 'Why does a moth circle a lamp?', keys: [['back', 'turn', 'trick'], ['lamp', 'light']], good: 'The lamp is the brightest light, so the moth keeps turning its back to the lamp, and that makes the moth circle.' }],
  },
  gen(level, R) {
    const story = this.story;
    const last = { part: 'choice', ask: 'What does a moth use the brightest light for?', options: [opt('To know which way is up', 1), opt('To stay warm'), opt('To find food')] };
    if (level <= 2) {
      return R.pick([
        { part: 'choice', level, ask: 'Why does a moth fly in circles around a lamp?', sub: level === 1 ? 'Think of the moth keeping its back to the light.' : '', one: true,
          options: [opt('It keeps turning its back to the lamp', 1), opt('It loves the light and wants to touch it', 0, 'old-idea'), opt('It is trying to get warm', 0, 'old-idea'), opt('It thinks the lamp is a flower', 0, 'faded')], story, last },
        { part: 'choice', level, ask: 'What does a moth use the sky\'s light for?', one: true,
          options: [opt('To know which way is up', 1), opt('To find food', 0, 'faded'), opt('To stay warm', 0, 'faded'), opt('To find other moths', 0, 'faded')], story, last },
      ]);
    }
    if (level === 3) return { part: 'say', level, ask: 'Close the book and say it: why do moths circle a lamp?', points: this.points, story, probe: this.gen(2, R), last };
    return R.pick([
      { part: 'choice', level, ask: 'A moth is circling a porch lamp. You switch the lamp off, and the moon is out. What does the moth most likely do?', one: true,
        options: [opt('Fly steady again, with its back to the moon', 1), opt('Keep circling the dark lamp', 0, 'no-picture'), opt('Fly up to the moon', 0, 'old-idea'), opt('Fall asleep on the lamp', 0, 'faded')], story, last },
      { part: 'choice', level, ask: 'A lamp is lying on the ground, shining up. A moth flies over it. What happens?', one: true,
        options: [opt('It turns its back down toward the lamp and flips over', 1), opt('Nothing. It flies on as before', 0, 'no-picture'), opt('It flies higher to get away', 0, 'faded'), opt('It lands and goes to sleep', 0, 'faded')], story, last },
    ]);
  },
};

const firefly = {
  id: 'page.firefly', dinner: 'how a firefly makes its light', name: 'How a firefly makes light', subject: 'science', family: 'night-pages', room: 'library', craft: 'close-the-book',
  say: 'Two chemicals mix in a firefly\'s tail and glow. The light is cold. Each kind blinks its own pattern.',
  story: { name: 'The password', tell: 'A blink pattern is a password. Only your own kind knows yours.' },
  page: {
    title: 'How a firefly makes light', art: 'page-meadow', illus: 'firefly',
    lines: [
      'A firefly makes its own light. Two chemicals mix in its tail, and the mix glows.',
      'The light is cold. Almost none of it is wasted as heat.',
      'Each kind of firefly blinks its own pattern, like a password, so it can find its own kind in the dark.',
    ],
  },
  points: ['Two chemicals mix in its tail and glow.', 'The light is cold, with almost no heat.', 'Each kind blinks its own pattern to find its own kind.'],
  coach: {
    see: true,
    gist: { keys: [['firefly', 'fireflies'], ['light', 'glow', 'chemical', 'blink', 'pattern']], good: 'A firefly makes cold light by mixing two chemicals, and each kind blinks its own pattern.' },
    why: { fact: 'Each kind of firefly blinks its own pattern, like a password, so it can find its own kind in the dark.', ask: 'Why would each kind of firefly need a pattern of its own?', keys: [['own kind', 'find', 'tell', 'mate', 'same kind', 'know', 'which', 'other kinds', 'apart', 'mix']], good: 'Because in the dark many kinds are blinking, and a pattern of its own is how a firefly tells its own kind from the rest.', hint: 'A special knock on the door. The family knows it is one of them before the door opens.' },
    idea: { name: 'the firefly\'s light', parts: ['made by two chemicals mixing', 'cold, with almost no heat', 'blinked in a pattern, like a password'] },
    qs: [{ ask: 'How does a firefly make its light?', keys: [['chemical', 'mix']], good: 'Two chemicals mix in its tail, and the mix glows.' },
      { ask: 'What is each kind of firefly\'s blink pattern for?', keys: [['find', 'own kind', 'password', 'tell', 'same kind', 'mate', 'know']], good: 'It works like a password: it lets a firefly find its own kind in the dark.' }],
  },
  gen(level, R) {
    const story = this.story;
    const last = { part: 'choice', ask: 'Where does a firefly\'s light come from?', options: [opt('Two chemicals mixing in its tail', 1), opt('A tiny fire'), opt('Light it saved from the sun')] };
    if (level <= 2) {
      return R.pick([
        { part: 'choice', level, ask: 'How does a firefly make its light?', one: true,
          options: [opt('Two chemicals mix in its tail and glow', 1), opt('It stores sunlight during the day', 0, 'old-idea'), opt('A tiny fire burns in its tail', 0, 'old-idea'), opt('It rubs its wings together', 0, 'faded')], story, last },
        { part: 'choice', level, ask: 'Why does each kind of firefly blink its own pattern?', sub: level === 1 ? 'Think of a password.' : '', one: true,
          options: [opt('So it can find its own kind in the dark', 1), opt('To scare away birds', 0, 'faded'), opt('To keep itself warm', 0, 'faded'), opt('To see where it is going', 0, 'old-idea')], story, last },
      ]);
    }
    if (level === 3) return { part: 'say', level, ask: 'Close the book and say it: how does a firefly make light, and what is the light for?', points: this.points, story, probe: this.gen(2, R), last };
    return R.pick([
      { part: 'choice', level, ask: 'A firefly lands on your hand while it is glowing. What do you feel?', one: true,
        options: [opt('Nothing warm. Its light is cold', 1), opt('A tiny spot of heat, like a spark', 0, 'old-idea'), opt('A small shock', 0, 'faded'), opt('It burns a little', 0, 'old-idea')], story, last },
      { part: 'choice', level, ask: 'Two kinds of firefly live in one meadow. One kind blinks twice fast. The other gives one long glow. A firefly in the grass answers with one long glow. Who flies down to it?', one: true,
        options: [opt('Only the kind that gives one long glow', 1), opt('Both kinds', 0, 'faded'), opt('Only the kind that blinks twice', 0, 'faded'), opt('Neither. Fireflies can\'t see blinks', 0, 'faded')], story, last },
    ]);
  },
};

// A river bend: fast water on the outside digs, slow water on the inside drops its sand (a point bar).
const sandbar = {
  id: 'page.sandbar', dinner: 'why a sandbar grows on the inside of a river bend', name: 'Why a sandbar grows', subject: 'science', family: 'earth-surface', room: 'workshop', craft: 'picture-it-first',
  say: 'Fast water carries sand. On a bend, the outside water is fast and digs the bank. The inside water is slow and drops its sand, so a sandbar grows there.',
  story: { name: 'Running with a full cup', tell: 'Run with a full cup and the water stays in. Slow down too fast and it slops out. Slow water lets go of what fast water carries.' },
  page: {
    title: 'Why a sandbar grows', art: 'page-river', illus: 'sandbar',
    lines: [
      'Moving water carries sand. The faster the water, the more sand it can carry.',
      'On a bend, the water on the outside runs fast. It digs the bank away.',
      'The water on the inside runs slow. Slow water drops its sand, so a sandbar grows there.',
    ],
  },
  points: ['Fast water carries more sand.', 'On the outside of a bend the water is fast and digs the bank.', 'On the inside it is slow and drops its sand: a sandbar.'],
  coach: {
    see: true,
    gist: { keys: [['water', 'river', 'sand'], ['slow', 'inside', 'drop', 'sandbar', 'fast', 'carr']], good: 'Fast water carries sand and slow water drops it, so a sandbar grows on the slow inside of a bend.' },
    why: { fact: 'Slow water drops its sand, so a sandbar grows there.', ask: 'Why does the sandbar grow on the inside of the bend, and not on the outside?', keys: [['slow'], ['drop', 'carr', 'hold', 'leave', 'let go', 'less', 'sand']], good: 'Because the water on the inside runs slow, and slow water cannot carry as much sand, so the sand is dropped there.', hint: 'A wind carrying leaves down the street. Where the wind dies down behind a wall, the leaves pile up.' },
    idea: { name: 'moving water', parts: ['carries sand, and more when it is fast', 'runs fast on the outside and digs', 'runs slow on the inside and drops sand'] },
    qs: [{ ask: 'What does the fast water on the outside of a bend do?', keys: [['dig', 'cut', 'carr', 'eat', 'wear', 'take', 'away']], good: 'It digs the bank away.' },
      { ask: 'Why does a sandbar grow on the inside of a bend?', keys: [['slow'], ['drop', 'sand', 'leave', 'let go']], good: 'The water there runs slow, and slow water drops its sand.' }],
  },
  gen(level, R) {
    const story = this.story;
    const last = { part: 'choice', ask: 'Which water drops its sand?', options: [opt('Slow water', 1), opt('Fast water'), opt('Deep water')] };
    if (level <= 2) {
      return R.pick([
        { part: 'choice', level, ask: 'A river goes around a bend. Where does the sandbar grow?', sub: level === 1 ? 'Think of where the water slows down.' : '', one: true,
          options: [opt('On the inside of the bend, where the water is slow', 1), opt('On the outside of the bend, where the water is fast', 0, 'no-picture'), opt('In the middle, where it is deepest', 0, 'faded'), opt('Nowhere. Sand never stays', 0, 'faded')], story, last },
        { part: 'choice', level, ask: 'Why does the outside bank of a bend get dug away?', one: true,
          options: [opt('The water there runs fast, and fast water carries sand off', 1), opt('The water there is slow and heavy', 0, 'no-picture'), opt('Fish dig into it', 0, 'faded'), opt('The bank is older on that side', 0, 'faded')], story, last },
      ]);
    }
    if (level === 3) return { part: 'say', level, ask: 'Close the book and say it: why does a sandbar grow on the inside of a bend?', points: this.points, story, probe: this.gen(2, R), last };
    return R.pick([
      { part: 'choice', level, ask: 'A muddy stream runs fast down a hill and into a still pond. Where does most of its mud end up?', one: true,
        options: [opt('Right where the stream meets the pond and slows down', 1), opt('Spread evenly over the whole pond', 0, 'no-picture'), opt('Back up the hill', 0, 'faded'), opt('It stays in the water forever', 0, 'old-idea')], story, last },
      { part: 'choice', level, ask: 'Kofi wants a landing that won\'t fill with sand. On a river bend, which side should he build it on?', one: true,
        options: [opt('The outside, where fast water keeps the sand moving', 1), opt('The inside, where the water is calm', 0, 'no-picture'), opt('Either side. Sand lands the same on both', 0, 'faded')], story, last },
    ]);
  },
};

// The craft is a lantern too: the kid has to keep knowing why saying it works.
const closeTheBook = {
  id: 'craft.close-the-book', name: 'Close the book and say it', subject: 'craft', family: 'crafts', room: 'library', craft: 'close-the-book',
  say: 'Reading it again lights the page. Saying it without looking lights you.',
  story: { name: 'The cold lantern', tell: 'Read the page again and the page glows. Close it and say it, and the lantern lights. A light has to come from you.' },
  points: ['Reading it again: the light is on the page.', 'Saying it without looking: the light comes from me.', 'It feels harder because pulling it out is the work.'],
  gen(level, R) {
    const story = this.story;
    const last = { part: 'choice', ask: 'Where is the light when you read a page again?', options: [opt('On the page', 1), opt('In you'), opt('Nowhere')] };
    if (level <= 2) {
      return R.pick([
        { part: 'choice', level, ask: 'You have a page to know by next week. Which will help most?', one: true,
          options: [opt('Close it and say what it said', 1), opt('Read it three more times', 0, 'felt-bright'), opt('Color the important parts', 0, 'felt-bright'), opt('Copy it out neatly', 0, 'felt-bright')], story, last },
        { part: 'choice', level, ask: 'Pim read a page four times. June read it once, closed it, and said it. Who knows more of it next week?', one: true,
          options: [opt('June', 1), opt('Pim', 0, 'felt-bright'), opt('They know the same', 0, 'felt-bright')], story, last },
      ]);
    }
    if (level === 3) return { part: 'say', level, ask: 'Close the book and say it: why does saying it work when reading it again doesn\'t?', points: this.points, story, probe: this.gen(2, R), last };
    return R.pick([
      { part: 'choice', level, ask: 'Saying it feels harder than reading it again. What does the hard feeling mean?', one: true,
        options: [opt('It\'s working. Pulling it out is the work', 1), opt('You\'re bad at it', 0, 'old-idea'), opt('You should read it more first', 0, 'felt-bright'), opt('Nothing', 0, 'faded')], story, last },
      { part: 'choice', level, ask: 'Tomas reads his map notes and thinks, "I know this. It all looks so clear." Is he right to trust that?', one: true,
        options: [opt('No. The page is what\'s clear. He should close it and check', 1), opt('Yes. Clear means he knows it', 0, 'felt-bright'), opt('Yes, if he read slowly', 0, 'felt-bright')], story, last },
    ]);
  },
};

// Sola's craft, as a lantern of its own. The questions are small same-story hunts: find the words that are
// true of both, tell a look-alike from a real partner, and know why words get stretched.
const sameStory = {
  id: 'craft.same-story', name: 'Same story?', subject: 'craft', family: 'crafts', room: 'library', craft: 'same-story',
  say: 'Two things can look nothing alike and go the same way. One set of words tells them both.',
  story: { name: 'The squirrel and the bear', tell: 'A squirrel buries acorns. A bear gets fat on berries. One set of words tells both: someone saves up food in fall, and uses it in winter.' },
  points: ['Two things can look different and still go the same way.', 'The test: one set of words that is true of both.', 'When a new one doesn\'t fit, stretch the words until it does.'],
  gen(level, R) {
    const story = this.story;
    const last = { part: 'choice', ask: 'What is the test for a same story?', options: [opt('One set of words is true of both', 1), opt('They look alike'), opt('They happen in the same place')] };
    if (level <= 1) {
      return R.pick([
        { part: 'choice', level, ask: 'A squirrel buries acorns in fall and digs them up in winter. Which one is the same story?', one: true,
          options: [opt('A family jars peaches in fall and opens them in winter', 1), opt('A squirrel eats an acorn on a branch', 0, 'wrong-story'), opt('A chipmunk runs up an oak tree', 0, 'wrong-story')], story, last },
        { part: 'choice', level, ask: 'A turtle pulls into its shell and the fox gives up. Which one is the same story?', one: true,
          options: [opt('A town with a stone wall keeps the wolf out', 1), opt('A turtle swims across a pond', 0, 'wrong-story'), opt('A frog jumps away from a heron', 0, 'wrong-story')], story, last },
      ]);
    }
    if (level === 2) {
      return R.pick([
        { part: 'choice', level, ask: 'Pim says a red ball and a red apple are the same story, because both are red and round. Is Pim right?', one: true,
          options: [opt('No. They look alike, but they don\'t go the same way', 1), opt('Yes. They look the same', 0, 'wrong-story'), opt('Yes. Both are things', 0, 'wrong-story')], story, last },
        { part: 'choice', level, ask: 'A rain barrel fills in spring and waters the beans in summer. A bear gets fat in fall and sleeps all winter. Which words are true of both?', one: true,
          options: [opt('Someone saves up when there is plenty, and uses it when there is little', 1), opt('An animal gets ready for winter', 0, 'wrong-story'), opt('Water is saved for a dry day', 0, 'wrong-story')], story, last },
      ]);
    }
    if (level === 3) return { part: 'say', level, ask: 'Close the book and say it: how do you test whether two things are the same story?', points: this.points, story, probe: this.gen(2, R), last };
    return R.pick([
      { part: 'choice', level, ask: 'Sola changed "a forest animal" to "someone". Why?', one: true,
        options: [opt('A new show didn\'t fit, so the words had to get wider', 1), opt('"Someone" is a shorter word', 0, 'faded'), opt('The first words were wrong about the squirrel', 0, 'old-idea')], story, last },
      { part: 'choice', level, ask: 'You meet a strange new problem and you\'re stuck. What does Sola say to ask first?', one: true,
        options: [opt('Same story? What do I already know that goes this way?', 1), opt('What does it look like?', 0, 'wrong-story'), opt('Can I skip it?', 0, 'faded')], story, last },
      { part: 'choice', level, ask: 'The rabbit stretched a story all the way to "something happens". What went wrong?', one: true,
        options: [opt('It\'s true of everything, so it tells you nothing', 1), opt('It\'s too short to be a story', 0, 'faded'), opt('Nothing. Wider is always better', 0, 'old-idea')], story, last },
    ]);
  },
};

// River stones: a rock breaks off sharp, and the stream wears it round. Abrasion: the farther a stone has been
// carried, the rounder and smaller it is. What breaks off is the gravel and sand that the sandbar page is about.
const stones = {
  id: 'page.stones', dinner: 'why river stones are round', name: 'Why river stones are round', subject: 'science', family: 'earth-surface', room: 'workshop', craft: 'close-the-book',
  say: 'A rock breaks off a cliff with sharp corners. The stream rolls it along, and the bumps knock its corners off. The farther it travels, the rounder and smaller it gets.',
  story: { name: 'A bar of soap', tell: 'A new bar of soap has sharp edges. Every wash rubs a little off. An old bar is small and round. A stream does to a rock what washing does to soap.' },
  page: {
    title: 'Why stones get round', art: 'page-stones', illus: 'stones',
    lines: [
      'A rock that has just broken off a cliff has sharp corners.',
      'When the stream floods, it rolls the rock along. The rock bumps other rocks, and the bumps knock its corners off.',
      'The farther a stone travels, the rounder and smaller it gets. Its corners are sand now.',
    ],
  },
  points: ['A rock that just broke off has sharp corners.', 'The stream rolls it, and the bumps knock the corners off.', 'The farther it travels, the rounder and smaller it gets.'],
  coach: {
    see: true,
    gist: { keys: [['rock', 'stone'], ['round', 'corner', 'roll', 'bump', 'smooth', 'small']], good: 'A sharp rock is rolled by the stream, the bumps knock its corners off, and the rock ends up round and small.' },
    why: { fact: 'The farther a stone travels, the rounder and smaller it gets.', ask: 'Why does a stone that has traveled farther end up rounder?', keys: [['more', 'bump', 'hit', 'knock', 'each', 'every', 'longer', 'many', 'roll', 'time']], good: 'Because a longer trip means more bumps, and every bump knocks a little more off.', hint: 'A pencil eraser. The more words it has rubbed out, the smaller and rounder it is.' },
    idea: { name: 'the rock', parts: ['just broke off, with sharp corners', 'rolled by the flood, bumping other rocks', 'rounder and smaller the farther it goes'] },
    qs: [{ ask: 'What is a rock like when it has just broken off a cliff?', keys: [['sharp', 'corner', 'edge', 'jagged', 'pointy']], good: 'It has sharp corners.' },
      { ask: 'What knocks the corners off a rock?', keys: [['bump', 'roll', 'hit', 'knock', 'flood', 'stream', 'other rocks', 'tumbl']], good: 'The stream rolls the rock along, and it bumps other rocks.' },
      { ask: 'What happens to a stone the farther it travels?', keys: [['round', 'smooth', 'small', 'sand']], good: 'It gets rounder and smaller, and its corners become sand.' }],
  },
  // what the page listens for when the book is shut: each point is heard when every group has one of its words
  keys: [[['sharp', 'corner', 'edge', 'pointy', 'jagged', 'rough']], [['roll', 'bump', 'hit', 'knock', 'tumbl', 'crash', 'bang', 'rub', 'scrape', 'wear', 'wore', 'worn', 'flood', 'carr', 'push', 'smash']], [['round', 'smooth'], ['small', 'far', 'travel', 'long', 'sand', 'tiny', 'little', 'shrink', 'trip']]],
  gen(level, R) {
    const story = this.story;
    const last = { part: 'choice', ask: 'Which stone has traveled farther down the stream?', options: [opt('The round one', 1), opt('The sharp one'), opt('There is no way to tell')] };
    if (level <= 2) {
      return R.pick([
        { part: 'choice', level, ask: 'Two stones of the same kind of rock lie in a stream. One has sharp corners. One is smooth and round. Which one has traveled farther?', sub: level === 1 ? 'Think of what every bump does to a corner.' : '', one: true,
          options: [opt('The round one. A long trip knocked its corners off', 1), opt('The sharp one. A long trip chipped it into points', 0, 'no-picture'), opt('They traveled the same. Stones don\'t change', 0, 'old-idea'), opt('The bigger one, whichever that is', 0, 'faded')], story, last },
        { part: 'choice', level, ask: 'Why are the stones on a river beach round?', one: true,
          options: [opt('The stream rolled them a long way, and the bumps knocked their corners off', 1), opt('The water melted their corners away', 0, 'old-idea'), opt('They were round when they broke off the cliff', 0, 'no-picture'), opt('Round stones float to the beach and sharp ones sink', 0, 'faded')], story, last },
      ]);
    }
    if (level === 3) return { part: 'say', level, ask: 'Close the book and say it: why are river stones round?', points: this.points, story, probe: this.gen(2, R), last };
    return R.pick([
      { part: 'choice', level, ask: 'Mirabel finds a bank of gravel where every stone is sharp and jagged. What does that tell her?', one: true,
        options: [opt('The stones have not traveled far. The cliff they broke from is close by', 1), opt('The stones are very old', 0, 'no-picture'), opt('The stream here is very fast', 0, 'faded'), opt('Nothing. Stones are sharp or round by luck', 0, 'old-idea')], story, last },
      { part: 'choice', level, ask: 'A broken bottle falls in the sea. Years later a piece of it washes up, smooth and rounded, with no sharp edge. Whose story is that?', one: true,
        options: [opt('The river stone\'s. The waves rolled it, and the bumps wore its edges off', 1), opt('The sandbar\'s. Slow water dropped it there', 0, 'no-picture'), opt('Nobody\'s. Glass and stone have nothing in common', 0, 'faded')], story, last },
    ]);
  },
};

export default [moth, firefly, sandbar, stones, closeTheBook, sameStory];
