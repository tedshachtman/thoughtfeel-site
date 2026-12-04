// Lanterns outside math, so every round is mixed from the first week: Earth's surface (Knowing Science),
// the road to the Revolution (TCI America's Past), and words from both. Each has an anchor story or a
// keyword picture, and its wrong answers are the neighbors a kid really confuses it with.

const pickN = (R, arr, n) => R.shuffle(arr).slice(0, n);

// ----- weathering, erosion, deposition: one idea, because the skill is telling them apart -----
const WED = {
  weathering: ['Water freezes in a crack and splits a boulder in two.', 'Tree roots slowly pry a rock apart.', 'Rain slowly eats away at a limestone statue.', 'Hot days and cold nights crack a desert rock.'],
  erosion: ['A river carries sand and pebbles downstream.', 'Wind lifts sand off a dune and blows it away.', 'A glacier drags rocks down a valley.', 'Rainwater washes loose soil down a hillside.'],
  deposition: ['A river slows down and its sand settles into a delta.', 'Waves leave sand behind and a beach grows.', 'Wind dies down and the sand it carried piles into a dune.', 'Mud settles on the bottom of a still lake.'],
};
const WED_SAY = { weathering: 'Weathering: rock gets broken', erosion: 'Erosion: the pieces get moved', deposition: 'Deposition: the pieces get dropped' };

function word({ id, word, means, key, picture, room, fits, wrongs, uses }) {
  // fits: sentences with a blank this word fills; wrongs: other words of the set; uses: [rightSentence, wrongSentence...]
  return {
    id, name: word, subject: 'words', family: 'words-' + room, room, craft: 'make-it-stick',
    say: `${word[0].toUpperCase() + word.slice(1)}: ${means}.`,
    story: { name: `Sounds like "${key}"`, tell: picture },
    gen(level, R) {
      const story = { name: `Sounds like "${key}"`, tell: picture, pairs: [[`The word sounds like "${key}"`, `The word is ${word}`], [picture, `It means: ${means}`]] };
      if (level <= 2) {
        const s = R.pick(fits);
        return { part: 'choice', level, ask: s.replace('___', '<u>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</u>'), sub: level === 1 ? `Picture: ${picture}` : 'Which word fits?', options: [{ html: word, ok: true }, ...pickN(R, wrongs, 3).map((w) => ({ html: w, tag: 'faded' }))], story, last: { part: 'choice', ask: `Which word means: ${means}?`, options: [{ html: word, ok: true }, ...pickN(R, wrongs, 2).map((w) => ({ html: w }))] } };
      }
      if (level === 3) {
        return { part: 'text', level, ask: `Which word means this?`, sub: means[0].toUpperCase() + means.slice(1) + '.', answer: [word], story, last: { part: 'choice', ask: `Which word means: ${means}?`, options: [{ html: word, ok: true }, ...pickN(R, wrongs, 2).map((w) => ({ html: w }))] }, check(r) { return close(r, word) ? { ok: true } : { ok: false, tag: 'faded' }; } };
      }
      return { part: 'choice', level, ask: `Which sentence uses <em>${word}</em> the right way?`, one: true, options: [{ html: uses[0], ok: true }, ...uses.slice(1).map((u) => ({ html: u, tag: 'faded' }))], story, last: { part: 'choice', ask: `Which word means: ${means}?`, options: [{ html: word, ok: true }, ...pickN(R, wrongs, 2).map((w) => ({ html: w }))] } };
    },
  };
}
// a typed word counts if it's the word, or one slip away from it
function close(r, w) {
  const a = String(r || '').trim().toLowerCase(), b = w.toLowerCase();
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1 || a.length < 3) return false;
  let i = 0, j = 0, slips = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++slips > 1) return false;
    if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; }
  }
  return slips + (a.length - i) + (b.length - j) <= 1;
}

export default [
  {
    id: 'sci.break-move-drop', dinner: 'what three things reshape the land', name: 'Break it, move it, drop it', subject: 'science', family: 'earth-surface', room: 'greenhouse', craft: 'same-story',
    say: 'Weathering breaks rock. Erosion moves the pieces. Deposition drops them somewhere new.',
    story: { name: 'The cookie', tell: 'Break a cookie. Carry the crumbs across the room. Drop them in a pile. Break, move, drop.' },
    gen(level, R) {
      const kinds = ['weathering', 'erosion', 'deposition'];
      const story = { name: 'The cookie', tell: 'Break a cookie, carry the crumbs, drop the crumbs.', pairs: [['Break the cookie', WED_SAY.weathering], ['Carry the crumbs', WED_SAY.erosion], ['Drop the crumbs in a pile', WED_SAY.deposition]] };
      if (level >= 3 && R.chance(0.5)) {
        return {
          part: 'say', level, ask: 'Close the book and say it: three things reshape the land. What does each one do?',
          points: ['Weathering breaks rock into pieces.', 'Erosion moves the pieces.', 'Deposition drops the pieces somewhere new.'], story,
          probe: this.gen(2, R),
        };
      }
      const k = R.pick(kinds), scene = R.pick(WED[k]);
      const verb = { weathering: 'broken', erosion: 'moved', deposition: 'dropped' };
      return {
        part: 'choice', level, ask: scene, sub: level === 1 ? 'Break, move, or drop?' : 'Which one is this?',
        options: kinds.map((x) => ({ html: level === 1 ? `${x[0].toUpperCase() + x.slice(1)} (rock gets ${verb[x]})` : x[0].toUpperCase() + x.slice(1), ok: x === k, tag: 'wrong-story' })),
        keepOrder: true, one: true, story,
        work: [`Ask: is something being broken, moved, or dropped?`],
        last: { part: 'choice', ask: `In "${scene}" the rock or sand is being…`, options: [{ html: 'broken', ok: k === 'weathering' }, { html: 'moved', ok: k === 'erosion' }, { html: 'dropped', ok: k === 'deposition' }], keepOrder: true },
      };
    },
  },
  {
    id: 'ss.war-debt', dinner: 'why Britain started taxing the colonies', name: 'Why Britain taxed the colonies', subject: 'history', family: 'revolution-causes', room: 'maproom', craft: 'whats-the-cause',
    say: 'Britain won the French and Indian War but owed a lot of money for it. To pay the debt, Britain taxed the colonies.',
    story: { name: 'The pizza party bill', tell: 'A friend throws you a party, then hands you the bill, and you never got a say in what was ordered.' },
    gen(level, R) {
      const story = { name: 'The pizza party bill', tell: 'Someone pays for a big party, then asks you to pay them back.', pairs: [['The party cost a lot', 'The war cost Britain a lot'], ['Someone has to pay the bill', 'Britain needed money for its debt'], ['They hand the bill to you', 'Britain taxed the colonies']] };
      if (level >= 3) {
        return { part: 'say', level, ask: 'Close the book and say it: why did Britain start taxing the colonies in the 1760s?', points: ['Britain had just fought the French and Indian War.', 'The war left Britain with a big debt.', 'Britain taxed the colonies to help pay it.'], story, probe: this.gen(2, R) };
      }
      const q = R.pick([
        { ask: 'Why did Britain start taxing the colonies in the 1760s?', ok: 'To help pay its debt from the French and Indian War', no: ['To punish the colonists for the Boston Tea Party', 'Because the colonists asked for new taxes', 'To pay for the colonists\' own army'] },
        { ask: 'What happened first?', ok: 'Britain fought the French and Indian War', no: ['Britain passed the Stamp Act', 'Colonists dumped tea in Boston Harbor', 'Colonists said "no taxation without representation"'] },
        { ask: 'What did the French and Indian War leave Britain with?', ok: 'A very large debt', no: ['Extra money to spend', 'Fewer colonies than before', 'A new king'] },
      ]);
      return { part: 'choice', level, one: true, ask: q.ask, options: [{ html: q.ok, ok: true }, ...q.no.map((n) => ({ html: n, tag: 'faded' }))], story, work: ['War, then debt, then taxes.'], last: { part: 'choice', ask: 'Put it in order. What comes right after the war?', options: [{ html: 'Debt', ok: true }, { html: 'Taxes' }, { html: 'The Tea Party' }], keepOrder: true } };
    },
  },
  {
    id: 'ss.no-say', dinner: 'what the colonists meant by no taxation without representation', name: 'No taxation without representation', subject: 'history', family: 'revolution-causes', room: 'maproom', craft: 'can-i-explain-it',
    say: 'Parliament made the tax laws, and the colonists had nobody in Parliament to vote for them. They were taxed with no say.',
    story: { name: 'The class rule you never voted on', tell: 'Another class votes on a rule for your class. Nobody from your class was in the room.' },
    gen(level, R) {
      const story = { name: 'The class rule you never voted on', tell: 'Another class votes on a rule for your class, and nobody from your class is in the room.', pairs: [['The other class makes the rule', 'Parliament made the tax laws'], ['Nobody from your class is in the room', 'No colonist sat in Parliament'], ['You have to follow it anyway', 'Colonists had to pay anyway']] };
      if (level >= 3) {
        return { part: 'say', level, ask: 'Close the book and say it: what did colonists mean by "no taxation without representation"?', points: ['Parliament made the tax laws.', 'Colonists had no one in Parliament to vote for them.', 'So they said it was unfair to be taxed.'], story, probe: this.gen(2, R) };
      }
      const q = R.pick([
        { ask: 'What was the colonists\' main complaint about the new taxes?', ok: 'They had no one in Parliament to speak or vote for them', no: ['The taxes were higher than taxes in Britain', 'They did not want any government at all', 'The taxes were paid in tea instead of money'] },
        { ask: 'What does "representation" mean in "no taxation without representation"?', ok: 'Having someone who votes on the laws for you', no: ['Paying a fair price for goods', 'Having an army to protect you', 'Writing down the laws so people can read them'] },
        { ask: 'Who made the tax laws for the colonies?', ok: 'Parliament, in Britain', no: ['The colonists\' own town meetings', 'The governors, by themselves', 'George Washington'] },
      ]);
      return { part: 'choice', level, one: true, ask: q.ask, options: [{ html: q.ok, ok: true }, ...q.no.map((n) => ({ html: n, tag: 'faded' }))], story, work: ['Who made the rule? Was anyone from the colonies in the room?'], last: { part: 'choice', ask: 'How many colonists sat in Parliament?', options: [{ html: 'None', ok: true }, { html: 'One from each colony' }, { html: 'Half of it' }], keepOrder: true } };
    },
  },
  word({ id: 'word.boycott', word: 'boycott', means: 'to refuse to buy something, as a protest', key: 'boy, cot', picture: 'A boy lies on a cot outside a shop and will not go in to buy anything.', room: 'library',
    fits: ['The colonists were angry about the tea tax, so they chose to ___ British tea.', 'To protest the new price, the whole town decided to ___ the bakery for a week.'],
    wrongs: ['repeal', 'import', 'petition', 'smuggle', 'erode'],
    uses: ['The families agreed to boycott the store until it treated its workers fairly.', 'She used a boycott to carry the tea home from the store.', 'Parliament voted to boycott the law and take it off the books.'] }),
  word({ id: 'word.repeal', word: 'repeal', means: 'to cancel a law', key: 're-peel', picture: 'A giant hand peels a law back off the wall like a sticker.', room: 'library',
    fits: ['After a year of protests, Parliament voted to ___ the Stamp Act.', 'People hated the rule so much that the council had to ___ it.'],
    wrongs: ['boycott', 'import', 'tax', 'deposit', 'represent'],
    uses: ['The town voted to repeal the rule against skating in the square.', 'He had to repeal the apple before he ate it.', 'The colonists began to repeal British cloth by not buying it.'] }),
  word({ id: 'word.erode', word: 'erode', means: 'to wear away and carry off, bit by bit', key: 'a road', picture: 'A road by the river is washed away, a little more with every rain.', room: 'greenhouse',
    fits: ['Year after year, the waves ___ the cliff until the lighthouse had to be moved.', 'Fast water will ___ a riverbank that has no plants holding it.'],
    wrongs: ['deposit', 'repeal', 'freeze', 'boycott', 'import'],
    uses: ['Wind and rain erode the hill a little every year.', 'The river will erode new sand onto the beach and make it bigger.', 'The farmers erode their seeds in the spring.'] }),
  word({ id: 'word.deposit', word: 'deposit', means: 'to set something down and leave it there', key: 'the pot sits', picture: 'A river sets a big pot down on the bank, and the pot just sits there.', room: 'greenhouse',
    fits: ['When the river slows down, it will ___ its sand and mud.', 'Each flood would ___ a thin layer of rich soil on the fields.'],
    wrongs: ['erode', 'repeal', 'weather', 'boycott', 'export'],
    uses: ['Glaciers deposit piles of rock where they melt.', 'The storm will deposit the cliff until nothing is left.', 'Roots deposit a rock by splitting it apart.'] }),
];
