// The strategies the light bulb can name ("What should I be doing?", Ted 12/4; LEARNING-DESIGN.md sections 7 and 29).
// Each has the class phrase, why it works in a sentence a fifth grader can use, and the move in two or three steps.
// The four ways of keeping what you were just told (KEEP) also have their own lessons and practice rounds.
import { rng, sayFrac, word, th, ths } from './kit.mjs';

export const STRATS = {
  picture: { name: 'Picture it first', tag: 'on a number line',
    why: 'Numbers you only read are gone by the next line. A picture stays, and it shows you things nobody told you.',
    how: ['See a line from 0 to 1.', 'Cut it into as many equal jumps as the bottom number says.', 'Count jumps to the top number and put the mark there.'] },
  say: { name: 'Say it out loud', tag: 'your own voice',
    why: 'What you only look at fades in a couple of seconds. What you say, you also hear, and the sound stays longer.',
    how: ['Pick the few words that will come back: the numbers and what each one is.', 'Say them out loud. Then say them again.', 'When the line is gone, play them back in your head.'] },
  story: { name: 'Make it a story', tag: 'the numbers do something',
    why: 'Bare numbers slide off. Your mind keeps stories, so put the numbers in one.',
    how: ['Keep it to one short sentence.', 'Put every number in it.', 'Make something happen: someone drinks, drops, pours or runs.'] },
  // Concept bubbles (Ted's technique; teaching-philosophy/concept-bubbles-teaching-brief-2026-12-05.md). The kind of
  // thinking is unsymbolized thinking: the fourth way of thinking about your best friend. It is taught by its own
  // lesson (craft-bubble), which starts with the four-ways question; people differ, and nobody is told what to have.
  bubble: { name: 'Build a concept bubble', tag: 'the fourth way',
    why: 'A concept bubble stays in front of you, the way a picture does, so you can look at it again. A sound is gone once you have heard it. People who build what they read this way find that it stays. No study has tested it yet.',
    how: ['Say the name of the thing, and bring it up as a concept: the fourth way of thinking about your best friend. If something with shape, color or size comes up, set it down and bring up the concept.', 'Stay on the bubble, and say one thing about it out loud, in the text\'s own words. A whisper works. Feel the bubble change.', 'At a new thing, let go and switch to a new bubble. The words in between are the link: stay on the first bubble while you say them.'] },
  predict: { name: 'Predict, then check', tag: 'guess first',
    why: 'You learn the most when the world surprises you, and you can only be surprised if you guessed.',
    how: ['Before you are shown, say what you think will happen.', 'Look.', 'If you were off, ask: what would have told me?'] },
  run: { name: 'Run it in your head', tag: 'play it forward',
    why: 'If you play it forward before you answer, an answer that can\'t be true shows itself.',
    how: ['Start with what there is.', 'Do the thing to it, slowly, in your head.', 'Look at what is left. Is it more than you started with, or less? About how much?'] },
  same: { name: 'Same story?', tag: 'what an analogy is',
    why: 'A story you already know has the same parts as the new problem. Match the parts and it does the thinking with you.',
    how: ['Don\'t look in the story for the answer. It isn\'t in there.', 'Take one part of the story and find the part here that does the same job.', 'Do that for every part. Then say what the story says, about your problem.'] },
  why: { name: 'Stop and say why', tag: 'after each step',
    why: 'Nodding along feels like learning and isn\'t. Saying why each step was done is what makes it yours.',
    how: ['Stop at a key fact or a step. In a reading, that is about once a paragraph, not after every line.', 'Say why it is true or why it was done, starting with "because".', 'A wrong why is fine. The next line will fix it. It takes longer than reading straight through, and it is worth it.'] },
  close: { name: 'Close the book and answer', tag: 'from memory',
    why: 'Pulling an idea out of your own memory is what makes it stay. Reading it again only feels that way.',
    how: ['Before you read, save a question or two. While you read, add one more.', 'After the last line, close the book and answer them.', 'Open it and fix what you missed. Now you know which part to go back to.'] },
  explain: { name: 'Can I explain it?', tag: 'teach it',
    why: 'People think they understand until they try to explain. Explaining shows you the hole while you can still fill it.',
    how: ['Pretend the other person knows nothing.', 'Say what to do and why, in order.', 'Where you get stuck is the part to go back to.'] },
  rule: { name: 'What\'s the rule?', tag: 'when I see, I do',
    why: 'A skill is its rules. If you can say the rule, you can use it on a problem you have never seen.',
    how: ['Say it as: "When I see ___, I do ___."', 'Check it against this problem.', 'Ask what would make the rule not fit.'] },
  amount: { name: 'Same amount?', tag: 'a new name, the same amount',
    why: 'A fraction can change its name and stay the same amount. If the amount changed, something went wrong.',
    how: ['Look at the old name and the new name.', 'Ask: is it the same amount of stuff?', 'Check it with a picture: the mark should not move.'] },
  cause: { name: 'What\'s the data? What\'s the cause?', tag: 'the best explanation',
    why: 'First collect what you saw. Then find the one cause that explains all of it.',
    how: ['List what you noticed. That is the data.', 'Say a cause.', 'Ask what else that cause would make happen, and check.'] },
  model: { name: 'The causal model', tag: 'what lights it up?',
    why: 'Causes are easier to think about when you can point at them. A causal model is lamps and threads: light what you notice, and see what it lights.',
    how: ['Put what you noticed on the lamps below, and what it could be on the lamps above.', 'Forwards: light what you noticed. The lamp above that most of it lights is the best answer.', 'Backwards: something above is already lit. Ask what below would light it that much. If more than one fits, start with the thick thread: the one that happens the most.'] },
  learning: { name: 'Am I learning?', tag: 'or just getting through',
    why: 'Racing, clicking toward the end, and guessing all get you through and teach you nothing.',
    how: ['Ask: am I racing?', 'Ask: am I looking for the pattern, or for the Next button?', 'Slow down for one line and do its move.'] },
};
// ---------- the reading routine (LEARNING-DESIGN.md section 31; the moves and their cues are in content/articles.mjs) ----------
Object.assign(STRATS, {
  bar: { name: 'Set the bar', tag: 'before you read',
    why: 'Getting to the last line feels like having read it. The test is whether you can answer it with the book closed.',
    how: ['Before the first line, tell yourself what "read it" means.', 'It means: I can answer questions about it with the book closed.', 'So you are reading to be ready for that.'] },
  look: { name: 'Look it over', tag: 'before you read',
    why: 'Ten seconds on the title, the headings and the bold words tells you where the article is going, so each part has a place to land.',
    how: ['Read the title.', 'Read every heading.', 'Find the words in bold.'] },
  ask: { name: 'Ask before you read', tag: 'a heading into a question',
    why: 'A reader with a question is looking for something. A reader without one is only moving their eyes.',
    how: ['Pick a heading.', 'Turn it into a question that starts with how, why or what.', 'Save it. You will answer it with the book closed.'] },
  gist: { name: 'Gist it', tag: 'one sentence a part',
    why: 'If you can squeeze a part into one sentence, you understood it, and one sentence is small enough to carry.',
    how: ['At the end of a part, stop.', 'Say who or what it was about.', 'Say the most important thing about that. One sentence.'] },
  shape: { name: 'Find the shape', tag: 'how it is built',
    why: 'Articles are built in a few ways. Once you see which one, every new fact has a place to go.',
    how: ['Cause and effect: one thing makes the next happen.', 'A comparison: two things side by side.', 'A problem and its fix.'] },
  movie: { name: 'Make the movie', tag: 'only for things you could see',
    why: 'Words that describe something you could see are easier to keep as a short film. It does not work for an idea you cannot see.',
    how: ['Ask: could I see this?', 'If yes, play it: what is there first, and what happens to it.', 'If no, gist it or build a concept bubble.'] },
  sense: { name: 'Does this make sense?', tag: 'when a line does not fit',
    why: 'Most readers push on past a line that does not fit, and lose the thread right there. Good readers notice, and fix it.',
    how: ['Find the spot.', 'Reread just that. Think about what you already know.', 'Read on. If it still does not fit, ask someone.'] },
  word: { name: 'New word: stop or go?', tag: 'only key words get a stop',
    why: 'Stopping for every new word breaks the reading. Skipping a key word loses the article. So you sort them.',
    how: ['A key word is in the title, a heading, in bold, or said again and again.', 'Not a key word: guess, and keep reading.', 'A key word: find the text\'s own explanation, and jot the word down for after.'] },
  tq: { name: 'Make a teacher\'s question', tag: 'how or why',
    why: 'Writing the question a teacher would ask makes you find what matters, and it gives you something to answer when the book is closed.',
    how: ['Find the most important thing in the part.', 'Ask about it, starting with how or why.', 'Save it in your notebook.'] },
  tell: { name: 'Say the whole thing', tag: 'a few sentences',
    why: 'Saying all of it in a few sentences ties the parts together.',
    how: ['Close the book.', 'Say what the whole article was about, out loud, in a few sentences.', 'Go part by part: one sentence each.'] },
  stick: { name: 'Make it stick', tag: 'after reading',
    why: 'A new word learned in the middle of a reading breaks the reading. After the reading, it is worth the time.',
    how: ['Take a word you jotted down.', 'Say what it means in your own words, and use it in a sentence.', 'Cover it and say it again.'] },
  back: { name: 'Come back to it', tag: 'tomorrow and next week',
    why: 'Something pulled out of memory a day later, and again a week later, stays far longer than something read twice in one night.',
    how: ['The next day, do not look anything up.', 'Answer the questions from memory.', 'Then check, and fix what slipped.'] },
});
// the order of the reading routine, for the chapter shelf and the notebook
export const READING = ['bar', 'look', 'ask', 'gist', 'shape', 'bubble', 'movie', 'sense', 'why', 'word', 'tq', 'close', 'tell', 'stick', 'back'];
export const KEEP = ['picture', 'say', 'story', 'bubble'];

// ---------- how a fraction might be said or written, for hearing it in a kid's sentence ----------
export function fracTerms(n, d) {
  const t = [`${n}/${d}`, sayFrac(n, d), `${n} ${n === 1 ? th(d) : ths(d)}`, `${word(n)} ${th(d)}`, `${word(n)}-${n === 1 ? th(d) : ths(d)}`];
  if (d === 4) t.push(`${word(n)} quarter`, `${n} quarter`, n === 1 ? 'a quarter' : '', n === 1 ? 'a fourth' : '');
  if (d === 2) t.push('half', 'a half', 'one half');
  if (n === 1) t.push(`a ${th(d)}`);
  return t.filter(Boolean);
}

// ---------- a line that hands over two or three amounts, for the keep-it practice rounds ----------
const LINES = [
  ['Marta weighs out {a} of a pound of salt and {b} of a pound of pepper.', 'Salt', 'Pepper'],
  ['The mill ground {a} of a sack before noon and {b} of a sack after.', 'Before noon', 'After'],
  ['Tomas marks {a} of a mile to the creek and {b} of a mile on to the ridge.', 'To the creek', 'On to the ridge'],
  ['Ines wound the big clock {a} of a turn and the small clock {b} of a turn.', 'Big clock', 'Small clock'],
  ['June mixed {a} of a jar of blue into {b} of a jar of yellow.', 'Blue', 'Yellow'],
  ['Hesper found {a} of the pond nests full and {b} of the reed nests full.', 'Pond nests', 'Reed nests'],
  ['Bartholomew carried {a} of Monday\'s mail up the hill and {b} of Tuesday\'s down to the docks.', 'Monday\'s mail', 'Tuesday\'s mail'],
  ['Kofi burned {a} of a tank going over and {b} of a tank coming back.', 'Going over', 'Coming back'],
];
const THIRD = [' Then {c} more went to the Beacon.', ' The last {c} was left for morning.', ' And {c} was spilled on the way.'];
export function keepLine(seed, level = 1) {
  const R = rng(seed), gcd = (x, y) => (y ? gcd(y, x % y) : x), fr = () => { for (;;) { const d = R.pick([2, 3, 4, 5, 6, 8]), n = R.int(1, d - 1); if (gcd(n, d) === 1) return { n, d }; } };
  const a = fr(); let b = fr(); for (let k = 0; k < 8 && b.n === a.n && b.d === a.d; k++) b = fr();
  const [text, la, lb] = R.pick(LINES), parts = [{ ...a, label: la }, { ...b, label: lb }];
  let line = text.replace('{a}', `{${a.n}/${a.d}}`).replace('{b}', `{${b.n}/${b.d}}`);
  if (level >= 2) { const c = fr(); parts.push({ ...c, label: 'The last part' }); line += R.pick(THIRD).replace('{c}', `{${c.n}/${c.d}}`); }
  const x = R.int(6, 9), y = R.int(4, 9);
  return { line, parts, recall: parts.map((p) => `${p.label}: [${p.n}]/[${p.d}]`).join('   '), busy: [`${x} + ${y} = [${x + y}]`, `${x * 2} − ${y} = [${x * 2 - y}]`].slice(0, level >= 3 ? 2 : 1) };
}

// ---------- each keep-it way's own lesson: what it is, the move by hand, then rounds ----------
// tell: words and Next.  fill / line / words: an answer made, with a hint story after a miss and a plainer line after two.
export const LEARN = {
  picture: [
    { tell: 'When someone hands you numbers, reading them isn\'t enough. They are gone by the next line.<br><br>A picture stays. For a fraction, the picture is <b>a line from 0 to 1</b>.' },
    { tell: 'Here is {1/2}. Halfway along the line.', show: ['1/2'], ticks: 2 },
    { ask: 'To find {3/4}, first cut the line into equal jumps. How many?', fill: '[4] equal jumps', hint: 'A pizza cut for fourths. How many slices is that?', walk: 'The bottom number says how many equal jumps. For {3/4} the bottom number is 4.' },
    { ask: 'The line is cut into 4 jumps. Put {3/4} on it.', line: ['3/4'], ticks: 4, hint: 'Three slices of a four-slice pizza. Count three jumps from 0.', walk: 'Start at 0. Jump once, twice, three times. Tap that cut.' },
    { ask: 'Now {1/3}. Cut the line yourself first, then put it on.', line: ['1/3'], cut: true, hint: 'A candy bar shared by 3 friends. How many pieces, and how many of them is yours?', walk: 'Press + until the line has 3 jumps. {1/3} is the first cut after 0.' },
    { ask: 'Two at once: {3/4} and {1/3}, on one line. You can change the cuts between them.', line: ['3/4', '1/3'], cut: true, hint: 'Two rulers, one in inches and one in centimeters, laid on the same table. Each is read with its own marks.', walk: 'Cut into 4 and place {3/4}. Then cut into 3 and place {1/3}. The first mark stays where it is.' },
    { ask: 'Here is your line again, with the middle marked. This is what the picture gives you that the words didn\'t. How many of the two marks are past the middle?', fill: '[1] of them is past the middle', show: ['3/4', '1/3'], ticks: 2, hint: 'Half of a dozen eggs is 6. Is 9 eggs more than half a dozen? Is 4?', walk: 'The middle is the cut halfway along. {3/4} sits to the right of it. {1/3} sits to the left.' },
    { tell: 'That is the move. <b>Cut the line. Count the jumps. Put the mark.</b><br><br>Now use it to keep numbers through a line that goes away.' },
  ],
  say: [
    { tell: 'Your mind has a voice. What you only look at fades in a couple of seconds.<br><br>What you <b>say</b>, you also hear. The sound stays longer, and saying it twice starts it going round.' },
    { tell: 'Don\'t say the whole line. Say the parts that will come back: the numbers, and what each one is.<br><br>Kofi says: "The tank is {3/4} full, the way I said it would be. And one crossing burns {1/3} of a tank."<br><br>You say: <b>"Tank, three fourths. Crossing, one third."</b>' },
    { ask: 'Your turn. Say it out loud, twice: tank, three fourths; crossing, one third. Then say it once more into the box.', words: [['3/4', 'three fourths', 'three quarters', '3 fourths', '3 quarters'], ['1/3', 'one third', 'a third', '1 third']], hint: 'It is like a phone number someone tells you. You say it over until you can write it down.', walk: 'The box needs both numbers in it: three fourths, and one third.' },
    { tell: 'That is the move. <b>Pick the words that will come back. Say them twice.</b><br><br>Now use it to keep numbers through a line that goes away.' },
  ],
  story: [
    { tell: 'Bare numbers slide off. Your mind keeps <b>stories</b>.<br><br>So when you are handed numbers, put them in a tiny story where something happens.' },
    { tell: 'The tank is {3/4} full. One crossing burns {1/3}.<br><br>A story: <b>"The tank was three fourths full until the river drank a third."</b><br><br>One sentence. Both numbers in it. Something happens.' },
    { ask: 'Make your own for these: Marta has {2/5} of a pound of salt and {1/4} of a pound of pepper. One sentence, both numbers, something happens.', words: [['2/5', 'two fifths', '2 fifths'], ['1/4', 'one fourth', 'a fourth', 'one quarter', 'a quarter', '1 fourth', '1 quarter']], min: 20, hint: 'A grocery list is hard to keep. "The dog ate the eggs and sat on the bread" is easy.', walk: 'The box needs both numbers in it: two fifths, and one fourth. Make the salt or the pepper do something.' },
    { tell: 'That is the move. <b>One short sentence. Every number in it. Something happens.</b><br><br>Now use it to keep numbers through a line that goes away.' },
  ],
  bubble: [
    { tell: 'Think about your best friend. There are four ways people do it.<br><br><b>1. A picture.</b> It has shape, size and color, and it feels like looking at something.<br><b>2. A voice.</b> You hear your friend\'s voice in your head.<br><b>3. Just knowing.</b> You just know you are thinking about your friend. To feel this one, stare at something near you and pay attention to its color. You still know.<br><b>4.</b> It feels like looking at something, but it has no shape, no size and no color, and it is obviously your best friend.' },
    { tell: 'The fourth way is called <b>unsymbolized thinking</b>. If you can do it, even "kind of", you can build concept bubbles.<br><br>People differ here, the way they differ in picturing things. If the fourth way sounds like nothing, use one of the other ways. They work.' },
    { tell: 'A concept bubble: you do not see it. You can feel it change when you say something about it. And it stays in front of you, the way a picture does.<br><br>Bring up <b>a promise</b> that way. Not a picture of one. Not the sound of the word. If something with shape or color comes up, set it down and bring up the concept.' },
    { ask: 'Stay on the bubble and say each of these out loud. Feel it change each time. "A promise is made to someone." "A promise is about the future." "A promise can be broken." Then look at the bubble and say into the box what is in it.', words: [['someone', 'somebody', 'person', 'to'], ['future', 'later', 'will', 'ahead'], ['broke', 'break']], min: 12, hint: 'You know your best friend without a list. Ask one thing about your friend and the answer is just there. Ask the bubble the same way.', walk: 'Three things went in: who a promise is made to, what time it is about, and what can happen to it.' },
    { tell: 'That is the move. <b>Bring up the concept. Stay on it. Say it out loud. Feel it change.</b><br><br>Now use it to keep numbers through a line that goes away.' },
  ],
  // ---- one full lesson for every other strategy (Ted, 12/4: one copy of each, opened from a bulb where it helps) ----
  run: [
    { tell: 'Running it in your head means playing what happens, like a short film, before you answer.<br><br>You have two tools for it. Your <b>mind\'s eye</b> shows it. Your <b>inner voice</b> says what is happening.' },
    { tell: 'Try your mind\'s eye. See a glass of water, full to the top.<br><br>Now someone drinks half. Watch the water go down.<br><br>People are different here. Some see it clearly, some faintly, some not at all. If nothing shows, let your inner voice do the work: "Full. Now half."' },
    { ask: 'Run this one. A jar is full. June pours out {1/4} of it. See it go down, or say it. How much is in the jar now?', fill: '[3]/[4] of the jar', hint: 'A pizza cut into 4 slices. Someone eats one. How many slices are still in the box?', walk: 'Full is 4 fourths. One fourth goes. Count what is left.' },
    { tell: 'The film tells you things before you do any math.<br><br>If oil <b>burns</b>, the film ends with less oil. If two jars are <b>poured together</b>, it ends with more.<br><br>So an answer that goes the wrong way is wrong, and you can know that in two seconds.' },
    { ask: 'Kofi starts with {3/4} of a tank and burns {1/3} of a tank. Kofi says 2 whole tanks are left. Run it. Then build what the film shows.', tiles: ['Burning leaves [less] oil, so the answer has to be [smaller than] three fourths.'], bank: ['more', 'bigger than', 'the same as'], hint: 'You have 3 cookies and you eat one. Could you have 5 cookies now?', walk: 'Burning takes oil away. Less oil than {3/4} is a number smaller than {3/4}. Two whole tanks is far bigger.' },
    { ask: 'Now your inner voice. Marta has {1/2} of a sack of flour and bakes with {1/4} of a sack. Say the film out loud, one step at a time: what there is, what happens to it, about how much is left.', words: [['1/2', 'half', 'one half', 'a half'], ['1/4', 'one fourth', 'a fourth', 'one quarter', 'a quarter', '1 fourth', '1 quarter']], min: 24, hint: 'An announcer at a game says each thing as it happens: "She has the ball. She kicks. It is in."', walk: 'Say three things: "Half a sack." "A quarter of a sack gets baked." "About a quarter is left."' },
    { tell: 'That is the move. <b>Start with what there is. Do the thing to it, slowly. Look at what is left.</b><br><br>See it or say it, whichever one works for you.' },
  ],
  same: [
    { tell: 'Two things can look nothing alike and still be <b>the same story</b>.<br><br>They are the same story when one sentence is true of both.' },
    { tell: '<b>One.</b> You have a quarter and you owe a dime. You can\'t tear a dime off a quarter. So you trade both for pennies first.<br><br><b>Two.</b> A tank is marked in fourths and the measure is marked in thirds. You can\'t take a third out of fourths. So you mark both in twelfths first.' },
    { ask: 'A quarter and a dime. A tank in fourths and a measure in thirds. Build the one sentence that is true of both.', tiles: ['Two things come in [different kinds of pieces], so first you [change both] into [a piece they share].'], bank: ['the same pieces', 'throw one away', 'a bigger piece'], hint: 'Two friends speak different languages. Both of them know a third one. What do they do before they can talk?', walk: 'Coins: a quarter and a dime are different kinds, and both become pennies. Tank: fourths and thirds are different kinds, and both become twelfths.' },
    { tell: 'That sentence has a name. It is an <b>analogy</b>: the one story two different things are both telling.<br><br>Once you have it, the story you already know does the thinking for the problem you don\'t know yet.' },
    { ask: 'Next, match the parts. Each part of the coin story has a part in the oil story that does the same job.', tiles: ['The quarter does the job of [the tank marked in fourths].', 'The dime does the job of [the measure marked in thirds].', 'The pennies do the job of [the twelfths].'], bank: ['the ferry', 'the lamps'], hint: 'A school play and a movie can both have a hero and a villain. Different people, the same jobs.', walk: 'The quarter is the big thing you start with: the tank. The dime is what gets taken away: the measure. The pennies are the small piece both turn into: twelfths.' },
    { ask: 'The story never holds your answer. 15 cents is not an amount of oil. What the story gives you is the <b>move</b>: trade for a shared piece, then take away. Do the move on the oil. The tank is 9 twelfths. The measure is 4 twelfths.', fill: '9 twelfths − 4 twelfths = [5] twelfths', hint: '25 pennies take away 10 pennies. You just count pennies.', walk: 'Both are twelfths now, so count twelfths: 9 take away 4.' },
    { ask: 'A new pair. <b>One:</b> a recipe is written in cups and your scoop is a spoon. <b>Two:</b> Tomas measured one field in steps and the other in rope lengths, and wants to know which is longer. Build the sentence true of both.', tiles: ['The two are measured in [different units], so first you [put both in one unit], and then you [compare them].'], bank: ['the same unit', 'pick the bigger number', 'guess'], hint: 'It is the coins again. What did the quarter and the dime both have to become?', walk: 'Cups and spoons are different units. Steps and rope lengths are different units. Nothing can be compared until both are in one unit.' },
    { tell: 'That is the move. <b>Find the sentence that is true of both. Match the parts by their jobs. Take the move, not the answer.</b><br><br>When a hint tells you a story from somewhere else, this is what to do with it.' },
  ],
  why: [
    { tell: 'You can read a whole page, nod at every line, and keep none of it. Nodding feels like learning.<br><br>The fix is small. At a line that matters, <b>stop and say why</b>.' },
    { tell: 'A line: "A rock that just broke off a cliff has sharp corners."<br><br>A nod: "Okay."<br><br>A why: <b>"Because it snapped, and nothing has rubbed against it yet."</b><br><br>A why can be wrong. That is fine. The next line fixes a wrong why. Nothing fixes a nod.' },
    { ask: 'Your turn. The line: "Rolling down a stream takes the corners off a rock first." Say why the corners would go first.', words: [['because', 'so', 'means', 'since', 'stick', 'hit', 'bump', 'edge', 'thin', 'point']], min: 18, hint: 'A new bar of soap has sharp edges. After a week of washing, which part of it is gone first?', walk: 'Start with "because". The corners stick out, so they get hit first and hardest.' },
    { tell: 'A why nearly always has one of these in it: <b>because</b>, <b>so</b>, or <b>that means</b>.<br><br>If you can\'t make one, you have found the part you don\'t get yet. Now you know where to look.' },
    { ask: 'One more, in math. The step: to take {1/3} from {3/4}, Marta first renamed both as twelfths. Say why Marta did that.', words: [['same', 'size', 'piece', 'kind', 'share', 'both', 'different', 'fit', 'match']], min: 18, hint: 'You can\'t pay a dime out of a quarter until both are pennies.', walk: 'Fourths and thirds are different size pieces. You can only take away pieces of the same size.' },
    { tell: 'That is the move. <b>Stop at a key fact. Say why. Use "because".</b>' },
  ],
  close: [
    { tell: 'Reading a page a second time feels like studying. The page looks familiar, and familiar feels like knowing.<br><br>What makes an idea stay is <b>pulling it out of your own head</b> while the page is closed.' },
    { tell: 'First, a question, saved before you read a word: <b>How do bees make honey that keeps all winter?</b><br><br>Now the page. Read it once, to answer that question with the page closed.<br><br><span class="bline">Bees make honey from flower nectar. They fan it with their wings until most of the water is gone. Then they seal it in wax, and it keeps all winter.</span>' },
    { ask: 'The page is closed. Answer the question: how do bees make honey that keeps all winter?', cover: true, words: [['nectar', 'flower'], ['fan', 'wing', 'water', 'dry'], ['wax', 'seal', 'winter', 'keep']], min: 20, hint: 'A friend asks, "What was that page about?" You wouldn\'t read it to them. You would tell them.', walk: 'Three things: what honey is made from, what the bees do to it with their wings, and how they store it.' },
    { tell: 'Open again, and check your answer against the page. Whatever you missed is the part to read again, and now you know which part it is. Reading the whole page again would not have told you.' },
    { tell: 'That is the move. <b>Have a question. Close the book. Answer. Open it, and fix what you missed.</b>' },
  ],
  explain: [
    { tell: 'Your mind plays a trick. When you watch someone do a thing, it feels like you could do it too.<br><br>The test is to <b>explain it</b> to someone who knows nothing.' },
    { tell: 'An explanation has three things in it: <b>what</b> to do, <b>why</b> you do it, and the <b>order</b>.<br><br>Pim asks how to tie a knot. "You just tie it" explains nothing. "Cross the two ends and pull one under, so they hold each other. Then..." is an explanation.' },
    { ask: 'Pim wrote {1/2} + {1/3} = {2/5}. Pim added the tops and added the bottoms. Explain to Pim what to do, and why. Pim knows nothing.', words: [['sixth', 'same', 'piece', 'size', 'rename', 'common', 'kind']], min: 30, hint: 'One apple and one orange are not two apple-oranges. What would you have to call them both before you could count them together?', walk: 'Say: halves and thirds are different size pieces. Rename both as sixths. Then add the tops: 3 sixths and 2 sixths.' },
    { tell: 'The spot where you got stuck, or said "you just do it", is a hole. Everybody has them.<br><br>Explaining is how you find yours while you can still fill it.' },
    { tell: 'That is the move. <b>Pretend they know nothing. Say what, why, and in what order. Go back to where you got stuck.</b>' },
  ],
  predict: [
    { tell: 'Before you are shown something, <b>guess</b>. An honest guess, typed or said.<br><br>Waiting feels safer. But if you never guessed, you can never be surprised, and surprise is the moment your mind changes.' },
    { ask: 'Guess now. A feather and a hammer are dropped at the same moment on the Moon, where there is no air. What happens?', words: null, min: 8 },
    { tell: 'They land together. An astronaut tried it on the Moon in 1971.<br><br>If you guessed the hammer would win, you just felt the surprise. That feeling is your mind fixing its picture: air is what slows a feather down, and the Moon has no air.<br><br>If you guessed right, your picture held, and now you know it holds.' },
    { tell: 'A guess that turns out wrong is the useful kind. Ask one thing after it: <b>what would have told me?</b>' },
    { ask: 'The whole move. Guess first: is {1/2} + {1/3} more than 1 whole, or less? Type your guess and one reason.', words: [['more', 'less', 'bigger', 'smaller', 'under', 'over', 'equal', 'same']], min: 10, hint: 'Half a pizza and a small slice more. Is the box full?', walk: 'Say "more" or "less", then "because".' },
    { tell: 'It is {5/6}. A little less than 1.<br><br>What would have told you? A half needs another whole half to reach 1, and a third is smaller than a half.' },
    { tell: 'That is the move. <b>Guess before you look. Look. If you were off, ask what would have told you.</b>' },
  ],
  rule: [
    { tell: 'A skill is made of rules. A rule has two halves: <b>when I see</b> something, <b>I do</b> something.<br><br>"When I see a red light, I stop."' },
    { ask: 'Build the rule Marta used on the oil.', tiles: ['When I see [pieces of different sizes], I [rename them as pieces of one size] before I add or subtract.'], bank: ['a big number', 'subtract the tops and the bottoms', 'guess'], hint: 'When I see a quarter and a dime, I change both to pennies before I count.', walk: 'What Marta saw: fourths and thirds, two different sizes. What Marta did: renamed both as twelfths.' },
    { tell: 'Saying the rule is what lets you use it on a problem you have never seen. The numbers change. The "when I see" stays the same.' },
    { ask: 'A rule also tells you when it does not fit. Here: {2/5} + {1/5}.', tiles: ['These pieces are [the same size], so I [just add the tops].'], bank: ['different sizes', 'rename them first'], hint: 'Two dimes and one dime. Do you need pennies to count them?', walk: 'Both are fifths. Same size pieces already. Nothing to rename.' },
    { ask: 'Say a rule of your own, about anything at all. Start with "When I see".', words: [['when']], min: 14, hint: '"When I see dark clouds, I take a coat."', walk: 'Start with the words "When I see", name a thing, then say what you do.' },
    { tell: 'That is the move. <b>Say it as "When I see ___, I do ___." Check it against the problem. Ask what would make it not fit.</b>' },
  ],
  amount: [
    { tell: 'A fraction can change its name and stay the same amount. {1/2} of a pie and {2/4} of a pie are the same pie on the plate.<br><br>So after any renaming, ask: <b>is it still the same amount?</b>' },
    { tell: 'Here is {1/2}, on a line cut into 4.<br><br>The mark is where {1/2} always is. It sits on the second cut of four, so its other name is {2/4}. The cuts changed. The mark did not move.', show: ['1/2'], ticks: 4 },
    { ask: 'This line is cut into 12. Put {3/4} on it. It goes where {3/4} always goes.', line: ['3/4'], ticks: 12, hint: 'A dollar is 4 quarters. It is also 100 pennies. Three quarters is the same money as 75 pennies.', walk: 'Three fourths of the way along. Every 3 cuts is one fourth, so count 9 cuts from 0.' },
    { ask: 'Count the cuts from 0 to the mark. What is the new name?', show: ['3/4'], ticks: 12, fill: 'Three fourths = [9]/12', hint: 'Three quarters, counted in pennies.', walk: 'Count the small cuts from 0 up to the mark.' },
    { ask: 'Pim renamed {3/4} as {3/12}. Same amount? Build the check.', tiles: ['Three twelfths is [much less than] three fourths, so the amount [changed] and something went wrong.'], bank: ['the same as', 'stayed the same', 'more than'], hint: 'Trading 3 quarters for 3 pennies. Is that the same money?', walk: 'On the line, {3/12} is only 3 small cuts from 0. {3/4} is 9. The mark moved, so the amount changed.' },
    { tell: 'That is the move. <b>A new name. Same amount? The mark should not move.</b>' },
  ],
  cause: [
    { tell: 'When something odd happens, there are two jobs, in this order.<br><br>First: <b>what did I see?</b> That is the data.<br><br>Then: <b>what one cause explains all of it?</b>' },
    { tell: 'The data: the kitchen floor is wet. The dog\'s bowl is upside down. The dog is hiding.<br><br>"It rained" explains the wet floor and nothing else.<br><br>"The dog knocked over the bowl" explains all three. The best cause is the one that leaves nothing out.' },
    { ask: 'Your turn. The data: the bread did not rise. The kitchen was cold all night. The yeast was fresh. Say a cause that fits every piece.', words: [['cold', 'warm', 'heat', 'temperature', 'chill', 'freez']], min: 15, hint: 'A good seed in a frozen garden. The seed is fine. What is it waiting for?', walk: 'The yeast was fresh, so the yeast is not the cause. What is left in the data? The cold.' },
    { tell: 'One more job. A cause makes other things happen too.<br><br>Ask: <b>if I am right, what else should I see?</b> Then go and look.' },
    { ask: 'If the cold was the cause, what could Marta try tomorrow, and what should happen then?', words: [['warm', 'stove', 'sun', 'fire', 'heat', 'oven', 'hot']], min: 15, hint: 'If the plant drooped for lack of water, you water it and watch.', walk: 'Change the one thing you blamed: put the dough somewhere warm. If cold was the cause, the bread rises.' },
    { tell: 'That is the move. <b>List the data. Say one cause that fits all of it. Ask what else it would make happen, and check.</b>' },
  ],
  // the causal model in words only: the fallback for the painted lesson (content/lessons/craft-model.txt), where the board can be played with
  model: [
    { tell: 'How do you know a cat is a cat? You <b>notice things</b>: whiskers, a purr, soft fur.<br><br>Picture a lamp for each thing you can notice, in a row. Above them, a lamp for what the thing could be: <b>a cat</b>. A thread runs from each lamp below up to the cat lamp.<br><br>That is a <b>causal model</b>. It shows what makes what light up.' },
    { tell: 'Notice whiskers, and light climbs that thread. The cat lamp wakes up a little. A purr and soft fur, and it is bright.<br><br>Add a second lamp above: <b>a dragon</b>, with threads from a scaly tail, wings and fire breath.<br><br>A cat with a dragon\'s tail lights both. Three threads feed the cat lamp and one feeds the dragon lamp: mostly cat, a little dragon.' },
    { ask: 'Each lamp below is a property. Build what that means.', tiles: ['A property is [something you can notice] about a thing.', 'What makes a cat is [every property that lights the cat lamp].'], bank: ['the name of a thing', 'the brightest lamp', 'one property by itself'], hint: 'A recipe card lists everything that goes into the soup. No one thing on the card is the soup. All of them together are.', walk: 'A property is something you can notice. A cat is all of the cat\'s properties together.' },
    { tell: 'The model also runs <b>backwards</b>. A lamp above is already lit: the mill wheel has stopped. It happened, and nobody saw how.<br><br>So ask: <b>what could I light below that would light that lamp?</b> Rust, a miller who overslept, a frozen stream, beavers. All four would.' },
    { ask: 'Two more lamps are lit: the millpond is nearly empty, and fresh wood chips are on the bank. Say the one cause that would light all three, and why the others would not.', words: [['beaver', 'dam']], min: 18, hint: 'Three kids come back from recess with wet hair on a sunny day. One thing explains all three: the sprinklers were on.', walk: 'Rust, sleep and ice would stop the wheel. Only beavers would also empty the pond and leave wood chips.' },
    { tell: 'When more than one cause fits, start with the one that <b>happens the most</b>.<br><br>Marta\'s pie is gone. The duck has taken twelve pies, four have fallen off the sill, and a crow took one. All three would light the lamp.<br><br>In the model, a cause that happens a lot gets a <b>thick thread</b>. The thickness is its <b>weight</b>. The same light goes in, and the thick thread carries more of it up.' },
    { ask: 'Build the rule for the threads.', tiles: ['When more than one cause fits, start with [the one that happens the most], because its thread is [the thickest].'], bank: ['the strangest one', 'the newest one', 'the thinnest'], hint: 'Three paths cross a field. The one the whole village walks every day is worn wide.', walk: 'The most marks, the thickest thread, the first guess. Then go and look.' },
    { tell: 'That is the move. <b>What you notice goes below. What it could be goes above. Light the lamps and see what lights up.</b><br><br>A better answer is one that more of the evidence lights.' },
  ],
  learning: [
    { tell: 'There are two ways to reach the end of a lesson. One is to learn it. The other is to <b>get through</b> it: race, press Next, guess until something works.<br><br>Getting through feels fine while you do it. It leaves nothing behind.' },
    { tell: 'Three quick checks.<br><br><b>Am I racing?</b><br><b>Am I looking for the idea, or for the Next button?</b><br><b>Could I say what the last line was about?</b>' },
    { ask: 'Do the third check now. Without looking back: what was the last thing the story told you before you opened this?', words: null, min: 12 },
    { tell: 'If that was hard, nothing is wrong with you. The last line went by without its move.<br><br>Go back to the story and do one move on the next line: picture it, say it, or say why.' },
    { tell: 'That is the move. <b>Notice the racing. Slow down for one line. Do its move.</b>' },
  ],
};
// what a round asks the kid to do while the line is still up, and what to say if it slipped
export const KEEPDO = {
  picture: { ask: 'Put them on the line. Cut it first.', slip: 'Next time, cut the line before you place each one, and look at where the marks sit against each other.' },
  say: { ask: 'Say the numbers and what each one is, out loud, twice. Then once into the box.', slip: 'Next time say fewer words, and say them one more time.' },
  story: { ask: 'One sentence. Every number in it. Something happens.', slip: 'Next time make the story stranger. Strange is easier to keep.' },
  bubble: { ask: 'Bring each thing up as a concept bubble. Stay on it, and say its number out loud. Feel it change.', slip: 'Next time stay on the bubble the whole time you say its number, and wait for it to change before you go to the next thing.' },
};

// Each strategy's lesson is a painted film (content/lessons/craft-<id>.txt): where it happens and who teaches it.
export const FILM = {
  same: { place: 'theater', who: 'sola', img: 'sola-tell' }, run: { place: 'ferry-landing', who: 'kofi', img: 'kofi-talk' },
  picture: { place: 'shop-map', who: 'tomas', img: 'tomas-talk' }, say: { place: 'post-office', who: 'bartholomew', img: 'bartholomew-talk' },
  story: { place: 'shop-sign', who: 'june', img: 'june-talk' }, bubble: { place: 'pond-dusk', who: 'hesper', img: 'hesper-talk' },
  predict: { place: 'tower-weather', who: 'mirabel', img: 'mirabel-talk' }, why: { place: 'shop-clock', who: 'ines', img: 'ines-talk' },
  close: { place: 'company-library', who: 'wren', img: 'wren-book' }, explain: { place: 'pim-stump', who: 'pim', img: 'pim-ask' },
  rule: { place: 'shop-clock', who: 'ines', img: 'ines-glad' }, amount: { place: 'scales-table', who: 'marta', img: 'marta-point' },
  cause: { place: 'study-hale', who: 'hale', img: 'hale-talk' }, model: { place: 'hale-loft', who: 'hale', img: 'hale-glad' }, learning: { place: 'company-library', who: 'wren', img: 'wren-think' },
};
// the reading moves are taught in the chapter "How am I supposed to read?": each move is one part of a lesson there
const RF = (lesson, part, img = 'wren-book') => ({ place: 'company-library', who: 'wren', img, lesson, part });
Object.assign(FILM, { bar: RF('read-1', 'bar'), look: RF('read-1', 'look'), ask: RF('read-1', 'ask', 'wren-point'), gist: RF('read-2', 'gist'), shape: RF('read-2', 'shape', 'wren-think'),
  movie: RF('read-3', 'movie'), sense: RF('read-3', 'sense', 'wren-think'), why: FILM.why, word: RF('read-4', 'word'), tq: RF('read-4', 'tq', 'wren-point'),
  tell: RF('read-5', 'tell'), stick: RF('read-5', 'stick'), back: RF('read-5', 'back', 'wren-wave') });
for (const id of READING) if (!LEARN[id]) LEARN[id] = [{ tell: `<b>${STRATS[id].name}.</b> ${STRATS[id].why}` }, { tell: STRATS[id].how.map((h, i) => `${i + 1}. ${h}`).join('<br>') }];
export const FILMED = Object.keys(FILM);
