// Articles: the longer readings a kid reads ON THEIR OWN (Ted, 12/5: "an essay in science or some article in
// ELA, like an average thing they'll read"). An article has a title and three or four parts, each with a heading,
// about seventy words, and its own painting. Beside the words sits what the reading coach (film/reading.mjs)
// needs to coach every move of the reading routine on that part (LEARNING-DESIGN.md, section 31):
//
//   gist    what the part is mostly about: every group of words must be heard in the kid's one sentence
//   shape   how the article is built: cause (one thing makes the next happen), compare, or problem (and its fix)
//   why     a key fact with a reason behind it, and what a good "because" has in it
//   stop    a sentence that seems not to fit, and what clears it up
//   key     a new word that matters (in a heading, in bold, or said again and again) and the text's own explanation
//   pass    a new word that does not matter: guess and keep reading
//   see     whether the part can be pictured (concrete things doing something) or not
//   idea    the one thing the part is about, built as a concept bubble, the parts the text adds to it, and (from the
//           second part on) link: the sentence that ties this bubble to the last one, with [tiles] for the link words
//   q       the heading turned into a question, and what an answer with the book closed has in it
//
// Facts. Caves: rain takes up carbon dioxide from air and soil and becomes weak carbonic acid, which dissolves
// limestone along cracks; when the water table drops the passages drain; dripstone grows as the drip loses
// carbon dioxide to the cave air, on average about a tenth of a millimetre a year. Lighthouses: Augustin Fresnel
// built his ringed lens in 1822 and it was first lit at Cordouan in 1823; a first-order lens threw most of the
// lamp's light seaward and was seen about twenty miles off; turning lenses gave each light its own flash pattern,
// printed on charts. Owls and hawks: comb-edged, velvety feathers quiet an owl's flight; a barn owl can strike
// a mouse in total darkness by ear; hawks hunt by day with eyesight several times sharper than ours.

const cave = {
  id: 'art.cave', title: 'How a cave is made', shape: 'cause', by: 'From the Company\'s field book',
  bold: ['acid', 'limestone', 'dissolves', 'stalactite', 'stalagmite'],
  shapeSay: 'One thing makes the next thing happen, all the way down: rain becomes a weak acid, the acid dissolves the rock, the crack becomes a room, and the dripping builds stone.',
  parts: [
    { h: 'Rain picks something up', art: 'page-cave-1',
      text: 'Rain falls through the air and then sinks down through the soil. In both places it picks up a gas called carbon dioxide. The gas mixes into the water and turns it into a very weak <b>acid</b>. An acid is a liquid that can slowly eat away at some solids. This one is weaker than lemon juice. You could drink a glass of it and never know.',
      gist: { keys: [['rain', 'water'], ['acid', 'gas', 'carbon']], good: 'Rain picks up a gas and turns into a very weak acid.' },
      why: { fact: 'The gas mixes into the water and turns it into a very weak acid.', ask: 'Why does it matter that the rain went through the soil before it reached the rock?', keys: [['gas', 'carbon', 'acid', 'pick', 'more']], good: 'Because the soil is where the rain picks up more of the gas that makes it an acid.', hint: 'A sponge wiped across a dusty table. It comes off the table carrying something it did not have before.' },
      stop: { line: 'You could drink a glass of it and never know.', ask: 'This acid can eat rock, and you could drink it. Say what does not seem to fit, and what you would do about it.', keys: [['read on', 'keep reading', 'next', 'reread', 'again', 'slow', 'weak', 'long', 'time', 'little']], good: 'An acid that eats rock should hurt to drink. I would reread that it is very weak, and read on to see how something so weak eats rock.', clear: 'It clears up in the next part: each drop takes almost nothing, and the water keeps coming for thousands of years.' },
      key: { w: 'acid', clue: 'An acid is a liquid that can slowly eat away at some solids.', keys: [['eat', 'wear', 'dissolve', 'break', 'away']], why: 'It is in bold, and the text stops to explain it.' },
      pass: { w: 'sinks', guess: 'goes down' },
      see: true,
      idea: { name: 'the rain', parts: ['falls through air and soil', 'picks up a gas', 'is now a very weak acid'] },
      q: { ask: 'What does rain pick up, and what does that turn it into?', keys: [['gas', 'carbon'], ['acid']], good: 'It picks up a gas, carbon dioxide, and becomes a very weak acid.' } },
    { h: 'The rock that dissolves', art: 'page-cave-2',
      text: 'Under many hills lies a pale rock called <b>limestone</b>. Most rock is not bothered by weak acid. Limestone is. When the acid water seeps into a crack, it <b>dissolves</b> a little of the rock, the way water dissolves sugar. The rock does not break. It goes into the water and is carried away. Each drop takes almost nothing. But the water keeps coming.',
      gist: { keys: [['limestone', 'rock'], ['dissolve', 'eat', 'carr', 'wear', 'away', 'melt']], good: 'The weak acid dissolves limestone a tiny bit at a time and carries it away.' },
      why: { fact: 'Each drop takes almost nothing. But the water keeps coming.', ask: 'Each drop takes almost nothing. Why does that still end up mattering?', keys: [['keep', 'many', 'lot', 'time', 'year', 'add', 'million', 'thousand', 'always', 'never stop', 'again']], good: 'Because there are so many drops for so long that tiny bits add up.', hint: 'One footstep does nothing to a lawn. The same shortcut walked every day for a year is a dirt path.' },
      key: { w: 'dissolves', clue: 'it dissolves a little of the rock, the way water dissolves sugar', keys: [['into the water', 'in the water', 'disappear', 'mix', 'sugar', 'carr', 'melt', 'goes into']], why: 'It is in the heading and in bold, and the text explains it with sugar.' },
      pass: { w: 'seeps', guess: 'slowly leaks in' },
      see: true,
      idea: { name: 'the limestone', parts: ['a pale rock under hills', 'weak acid dissolves it', 'carried away a little at a time'], link: 'The rain, now a weak acid, [dissolves] the limestone.', bank: ['freezes', 'paints'] },
      q: { ask: 'What happens to limestone when the acid water runs into a crack?', keys: [['dissolve', 'eat', 'wear', 'carr', 'goes into', 'melt']], good: 'It dissolves, a little at a time, and the water carries it away.' } },
    { h: 'A crack becomes a room', art: 'page-cave-3',
      text: 'A crack that carries water gets wider. A wider crack carries more water, so it widens faster still. After thousands of years the crack is a tunnel. After hundreds of thousands, it can be a room big enough to hold a house. Then the stream finds a lower path. The water drains out, and the room is left full of air. That empty room is a cave.',
      gist: { keys: [['crack', 'tunnel', 'room'], ['wide', 'big', 'grow', 'cave', 'water']], good: 'The crack widens into a tunnel and then a room, the water drains out, and that is a cave.' },
      why: { fact: 'A wider crack carries more water, so it widens faster still.', ask: 'Why would a crack widen faster and faster, and not at a steady pace?', keys: [['more water', 'more acid', 'more room', 'bigger', 'wider', 'carr', 'more']], good: 'Because the wider it gets, the more acid water runs through it, and more water dissolves more rock.', hint: 'A snowball rolling downhill. The bigger it is, the more snow it picks up on each turn.' },
      key: { w: 'cave', clue: 'the room is left full of air. That empty room is a cave.', keys: [['room', 'empty', 'air', 'hole', 'space']], why: 'It is in the title, and the whole article has been heading for it.' },
      pass: { w: 'drains', guess: 'runs out' },
      see: true,
      idea: { name: 'the crack', parts: ['carries water, so it widens', 'wider means more water, so faster', 'becomes a room, then drains'], link: 'The limestone dissolves [along] the crack, so the crack [widens].', bank: ['closes', 'above'] },
      q: { ask: 'How does a thin crack turn into a cave?', keys: [['wide', 'bigger', 'grow', 'more water', 'dissolve'], ['drain', 'air', 'empty', 'left', 'lower']], good: 'Water widens it faster and faster into a room, and then the water drains out and leaves it full of air.' } },
    { h: 'Stone that grows', art: 'page-cave-4',
      text: 'In a cave full of air, the work runs backward. A drop of water hangs from the roof. Some of its gas escapes into the cave air, so the drop can no longer hold all of its dissolved rock. It leaves a speck of stone behind. Speck by speck, a stone icicle grows down from the roof: a <b>stalactite</b>. Where the drops land, a <b>stalagmite</b> grows up. In a whole year, a stalactite grows about as much as your fingernail grows in one day.',
      gist: { keys: [['drop', 'drip', 'water'], ['stone', 'stalactite', 'stalagmite', 'rock', 'grow', 'leave', 'build']], good: 'Dripping water leaves tiny specks of stone behind, and they slowly build stalactites and stalagmites.' },
      why: { fact: 'Some of its gas escapes into the cave air, so the drop can no longer hold all of its dissolved rock.', ask: 'Why does the drop leave stone behind when its gas escapes?', keys: [['gas', 'acid', 'hold', 'weak', 'less', 'lose', 'lost', 'without']], good: 'Because the gas is what made the water able to hold rock. With less gas it holds less, so some rock comes back out.', hint: 'A full backpack with a strap that snaps. It cannot carry as much now, so some books get left on the floor.' },
      stop: { line: 'In a cave full of air, the work runs backward.', ask: '"The work runs backward." Say what you would do when a line like that makes no sense yet.', keys: [['reread', 'again', 'read on', 'keep reading', 'next', 'slow', 'before', 'was']], good: 'I would find that line, reread it, think about what the work was before, and read on to see what goes backward.', clear: 'Before, water took rock away. In the air-filled cave, water puts rock back. That is the "backward".' },
      key: { w: 'stalactite', clue: 'a stone icicle grows down from the roof: a stalactite', keys: [['icicle', 'hang', 'down', 'roof', 'ceiling', 'top']], why: 'It is in bold, and the text explains it right there.' },
      pass: { w: 'speck', guess: 'a tiny bit' },
      see: true,
      idea: { name: 'the drop', parts: ['hangs from the roof', 'loses some gas to the air', 'leaves a speck of stone'], link: 'The crack became a cave, and the drop [hangs from the roof] of that cave.', bank: ['runs out of', 'fills up'] },
      q: { ask: 'How does stone grow down from the roof of a cave?', keys: [['drop', 'drip', 'water'], ['leave', 'speck', 'stone', 'rock', 'behind', 'bit']], good: 'Each drop loses some gas and leaves a speck of stone, and the specks build up.' } },
  ],
};

const light = {
  id: 'art.light', title: 'The lighthouse problem', shape: 'problem', by: 'From the Beacon keeper\'s shelf',
  bold: ['lens', 'prisms', 'pattern'],
  shapeSay: 'It gives two problems and then how each one was fixed: the light was too weak, so a lens of rings sent it out to sea. The lights all looked alike, so each one got its own flash pattern.',
  parts: [
    { h: 'Two problems in the dark', art: 'page-light-1',
      text: 'Two hundred years ago, ships sailed at night along coasts full of rocks. A lighthouse was a tower with an oil lamp on top. But a lamp throws its light every way at once: up, down, and back over the land. Only a little of it went out to sea, so sailors saw it late. There was a second problem. Every lighthouse looked the same, one small yellow dot. A sailor could see a light and still not know which coast it was.',
      gist: { keys: [['light', 'lamp', 'lighthouse'], ['weak', 'little', 'late', 'far', 'dim', 'same', 'alike', 'tell', 'which', 'problem']], good: 'Old lighthouses had two problems: the light was too weak, and they all looked the same.' },
      why: { fact: 'Only a little of it went out to sea, so sailors saw it late.', ask: 'Why did so little of the lamp\'s light reach the ships?', keys: [['every', 'all', 'up', 'down', 'back', 'land', 'spread', 'direction', 'wast', 'around']], good: 'Because a lamp sends its light every way at once, so most of it goes up, down and back over the land.', hint: 'A sprinkler in the middle of the yard. The one flower by the fence gets only a few of the drops.' },
      key: { w: 'lighthouse', clue: 'A lighthouse was a tower with an oil lamp on top.', keys: [['tower', 'lamp', 'light']], why: 'It is in the title, and it is said again and again.' },
      pass: { w: 'coasts', guess: 'the edges of the land by the sea' },
      see: true,
      idea: { name: 'the old lighthouse', parts: ['a tower with an oil lamp', 'most of its light is wasted', 'looks like every other one'] },
      q: { ask: 'What were the two problems with the old lighthouses?', keys: [['weak', 'little', 'late', 'far', 'dim', 'wast', 'every way', 'all directions'], ['same', 'alike', 'tell', 'which', 'know where']], good: 'Too little light went out to sea, and every lighthouse looked the same.' } },
    { h: 'A lens made of rings', art: 'page-light-2',
      text: 'In 1822 a French scientist named Augustin Fresnel (say "freh-NEL") built a new kind of <b>lens</b>. A lens is a piece of glass shaped to bend light. His was as tall as a grown-up and made of rings of glass <b>prisms</b>. Each ring caught light that was heading the wrong way and bent it straight out to sea. Now most of the lamp\'s light left in one flat beam. Ships could see it from twenty miles away.',
      gist: { keys: [['lens', 'glass', 'ring', 'fresnel'], ['bend', 'bent', 'beam', 'out to sea', 'far', 'catch', 'caught', 'aim', 'twenty', 'more light']], good: 'Fresnel built a lens of glass rings that bent the wasted light into one beam out to sea.' },
      why: { fact: 'Each ring caught light that was heading the wrong way and bent it straight out to sea.', ask: 'Why could ships see the same small flame from so much farther away?', keys: [['bend', 'bent', 'catch', 'caught', 'all', 'most', 'beam', 'one way', 'one direction', 'gather', 'wast', 'aim']], good: 'Because the lens caught the light that used to be wasted and sent nearly all of it one way.', hint: 'Cupping your hands around your mouth to shout across a field. The same voice, all sent one way.' },
      stop: { line: 'Each ring caught light that was heading the wrong way and bent it straight out to sea.', ask: 'Light "heading the wrong way"? Say what you would do if that line stopped you.', keys: [['reread', 'again', 'back', 'first part', 'before', 'up', 'down', 'land', 'every way', 'read on']], good: 'I would reread it and think back to the first part: the lamp threw light up, down and back over the land. That is the wrong way.', clear: 'The wrong way is every way except out to sea: up, down, and back over the land.' },
      key: { w: 'lens', clue: 'A lens is a piece of glass shaped to bend light.', keys: [['glass'], ['bend', 'bent', 'shape', 'aim', 'turn']], why: 'It is in the heading and in bold, and the text explains it in the very next sentence.' },
      pass: { w: 'Augustin Fresnel', guess: 'the name of the scientist. Say it once and keep going.' },
      see: true,
      idea: { name: 'the lens', parts: ['glass shaped to bend light', 'rings of prisms, tall as a grown-up', 'sends most of the light out to sea'], link: 'The old lighthouse wasted its light, and the lens [catches] that light and [sends it out to sea].', bank: ['hides', 'turns it off'] },
      q: { ask: 'How did the new lens fix the first problem?', keys: [['bend', 'bent', 'catch', 'caught', 'gather', 'aim'], ['beam', 'out to sea', 'one way', 'far', 'twenty', 'most', 'all']], good: 'Its glass rings bent the wasted light into one beam out to sea, seen twenty miles away.' } },
    { h: 'Every light gets a name', art: 'page-light-3',
      text: 'The same lens fixed the second problem. Builders set the lens on a turntable and let it turn. From a ship, a turning beam looks like a flash. So each lighthouse was given its own <b>pattern</b>: one flash every ten seconds, or two quick flashes and then a long dark. The patterns were printed on sailors\' charts. A sailor could count the flashes, look at the chart, and know which rocks were ahead.',
      gist: { keys: [['flash', 'pattern', 'turn', 'blink'], ['own', 'each', 'tell', 'which', 'know', 'chart', 'name', 'different']], good: 'Each lighthouse got its own flash pattern, so sailors could tell which one it was.' },
      why: { fact: 'From a ship, a turning beam looks like a flash.', ask: 'Why does a beam that never switches off look like a flash from a ship?', keys: [['turn', 'sweep', 'pass', 'point', 'moment', 'only when', 'spin', 'swing', 'cross', 'aim', 'away']], good: 'Because the beam only points at the ship for a moment each time it sweeps past.', hint: 'A friend spinning slowly with a flashlight. You only see it bright when it swings across your face.' },
      key: { w: 'pattern', clue: 'its own pattern: one flash every ten seconds, or two quick flashes and then a long dark', keys: [['flash', 'blink', 'order', 'repeat', 'beat', 'rhythm', 'timing', 'count']], why: 'It is in bold, and the text gives examples of it.' },
      pass: { w: 'turntable', guess: 'a table that turns. The two small words inside it tell you.' },
      see: true,
      idea: { name: 'the flash pattern', parts: ['a turning beam looks like a flash', 'each lighthouse has its own', 'printed on the charts'], link: 'The lens [turns], and that makes the flash pattern.', bank: ['breaks', 'cools'] },
      q: { ask: 'How could a sailor tell one lighthouse from another?', keys: [['flash', 'pattern', 'blink', 'count'], ['chart', 'own', 'each', 'different', 'map']], good: 'Each one flashed its own pattern, and the patterns were printed on the charts.' } },
  ],
};

const owl = {
  id: 'art.owl', title: 'Night hunter, day hunter', shape: 'compare', by: 'From Hesper\'s notebook',
  bold: ['nocturnal', 'talons'],
  shapeSay: 'It sets two things side by side: the owl, built for night and for hearing, and the hawk, built for day and for seeing. The last part says how they are alike and why they do not fight.',
  parts: [
    { h: 'The night hunter', art: 'page-owl-1',
      text: 'An owl is <b>nocturnal</b>: it sleeps by day and hunts at night. In the dark, eyes are not enough, so an owl hunts mostly with its ears. Its flat round face works like a dish that gathers sound. A barn owl can catch a mouse in total darkness, just by listening. Its wing feathers have soft edges like a comb, which break up the rushing air. So an owl flies almost without a sound.',
      gist: { keys: [['owl'], ['night', 'dark', 'ear', 'hear', 'listen', 'sound', 'quiet', 'silent']], good: 'An owl hunts at night by hearing, and it flies almost silently.' },
      why: { fact: 'So an owl flies almost without a sound.', ask: 'Why would flying quietly matter so much to a hunter that uses its ears?', keys: [['hear', 'listen', 'own', 'mouse', 'prey', 'sneak', 'surprise', 'noise', 'warn']], good: 'Because noisy wings would warn the mouse and would also cover up the sounds the owl is listening for.', hint: 'Trying to hear a whisper while you crunch through dry leaves. Your own noise is in the way.' },
      key: { w: 'nocturnal', clue: 'An owl is nocturnal: it sleeps by day and hunts at night.', keys: [['night', 'dark']], why: 'It is in bold, and the words right after the colon explain it.' },
      pass: { w: 'barn owl', guess: 'one kind of owl. That is enough to keep going.' },
      see: true,
      idea: { name: 'the owl', parts: ['hunts at night', 'hunts by hearing', 'flies without a sound'] },
      q: { ask: 'How is an owl built to hunt in the dark?', keys: [['ear', 'hear', 'listen', 'sound', 'face'], ['quiet', 'silent', 'soft', 'feather', 'no sound', 'without a sound']], good: 'It hunts by hearing, with a face that gathers sound, and its soft feathers make it fly silently.' } },
    { h: 'The day hunter', art: 'page-owl-2',
      text: 'A hawk hunts in daylight, and it hunts with its eyes. A hawk sees several times more sharply than a person does. Circling high over a field, it can spot a mouse in the grass a hundred feet below. Its feathers are stiff and noisy. That does not matter. A hawk drops from so high and so fast that by the time a mouse could hear it, the hunt is over.',
      gist: { keys: [['hawk'], ['day', 'eye', 'see', 'sight', 'sharp', 'high', 'fast', 'spot']], good: 'A hawk hunts by day with very sharp eyes, dropping fast from high up.' },
      why: { fact: 'Its feathers are stiff and noisy. That does not matter.', ask: 'Why does noise not matter for a hawk, when it matters so much for an owl?', keys: [['fast', 'high', 'eye', 'see', 'sight', 'too late', 'time', 'speed', 'far', 'not listen', 'does not listen', 'doesn\'t listen']], good: 'Because the hawk hunts by sight from high up and drops so fast that the mouse hears it too late.', hint: 'A ball thrown hard from across the yard. By the time you hear someone shout "duck", it has already landed.' },
      stop: { line: 'Its feathers are stiff and noisy. That does not matter.', ask: 'The last part said quiet feathers are what make an owl a good hunter. Now noisy feathers "do not matter". Say what you would do.', keys: [['read on', 'keep reading', 'next', 'reread', 'again', 'different', 'hawk', 'fast', 'eye', 'see']], good: 'That seems not to fit. I would reread it and read on, to find out why noise is fine for a hawk.', clear: 'The very next sentence clears it up: the hawk is so high and so fast that being heard does not help the mouse.' },
      key: { w: 'hawk', clue: 'A hawk hunts in daylight, and it hunts with its eyes.', keys: [['day', 'eye', 'see', 'sight', 'bird']], why: 'The whole part is about it, and it is said again and again.' },
      pass: { w: 'circling', guess: 'flying around in circles' },
      see: true,
      idea: { name: 'the hawk', parts: ['hunts by day', 'hunts with its eyes', 'drops fast from high up'], link: 'The owl hunts [at night by ear], and the hawk hunts [by day by eye].', bank: ['in winter', 'under water'] },
      q: { ask: 'How is a hawk built to hunt by day?', keys: [['eye', 'see', 'sight', 'sharp', 'spot'], ['high', 'fast', 'drop', 'dive', 'day']], good: 'It has very sharp eyes, spots a mouse from high up, and drops on it fast.' } },
    { h: 'One field, two shifts', art: 'page-owl-3',
      text: 'An owl and a hawk are alike in many ways. Both have hooked beaks, and both have sharp claws called <b>talons</b>. Both eat mice. So why do they not fight over the same field? Because they almost never meet. The hawk works the field by day, and the owl works it by night, like two workers on two shifts. Each bird is built for its own half of the day.',
      gist: { keys: [['both', 'alike', 'same', 'owl', 'hawk', 'share'], ['day', 'night', 'shift', 'never meet', 'turns', 'time', 'half']], good: 'Owls and hawks are alike and eat the same food, but one hunts by day and the other by night, so they share the field.' },
      why: { fact: 'Because they almost never meet.', ask: 'Two hunters want the same mice in the same field. Why does that not turn into a fight?', keys: [['day', 'night', 'time', 'shift', 'never meet', 'turn', 'different', 'asleep', 'sleep']], good: 'Because one hunts by day and one by night, so they use the field at different times.', hint: 'One swing and two kids. It works if one has it before lunch and the other has it after.' },
      key: { w: 'talons', clue: 'sharp claws called talons', keys: [['claw', 'sharp', 'feet', 'nail']], why: 'It is in bold, and the words just before it explain it.' },
      pass: { w: 'shifts', guess: 'turns at work' },
      see: false,
      idea: { name: 'the field', parts: ['both birds hunt mice there', 'the hawk has it by day', 'the owl has it by night'], link: 'The owl and the hawk [share] the field by taking [different halves of the day].', bank: ['fight over', 'the same hour'] },
      q: { ask: 'Why do owls and hawks not fight over the same field?', keys: [['day'], ['night']], good: 'The hawk hunts it by day and the owl hunts it by night, so they almost never meet.' } },
  ],
};


// "What a trade is": the first text a kid builds in concept bubbles (the lesson craft-bubble). Ted's rules for a
// first text: short sentences, no pronouns, the text's exact words, and things that cannot be pictured.
const trade = {
  id: 'art.trade', title: 'What a trade is', shape: 'cause', by: 'From Marta\'s counter', bold: ['trade', 'fair trade'],
  shapeSay: 'First it says what a trade is. Then it says what makes a trade a fair one: both people end up better off.',
  parts: [
    { h: 'A trade', art: 'page-trade-1',
      text: 'A <b>trade</b> is a swap between two people. In a trade, each person gives up one thing. Each person gets a different thing back. A trade happens only when both people say yes.',
      gist: { keys: [['trade', 'swap'], ['two', 'both', 'each', 'people', 'person', 'give', 'get', 'yes']], good: 'A trade is a swap between two people, and it only happens when both say yes.' },
      why: { fact: 'A trade happens only when both people say yes.', ask: 'Why would a trade need both people to say yes?', keys: [['both', 'each', 'own', 'give', 'want', 'take', 'steal', 'fair', 'theirs', 'agree']], good: 'Because each person is giving up a thing that belongs to that person. If only one said yes, it would be taking.', hint: 'A seesaw. It only goes when there is somebody on each end.' },
      key: { w: 'trade', clue: 'A trade is a swap between two people.', keys: [['swap', 'switch', 'exchange', 'give', 'get']], why: 'It is in the title and in bold, and the first sentence explains it.' },
      pass: { w: 'swap', guess: 'a switch: one thing for another' },
      see: false,
      idea: { name: 'a trade', parts: ['a swap between two people', 'each person gives up one thing', 'only when both people say yes'] },
      q: { ask: 'What is a trade, and when does one happen?', keys: [['swap', 'switch', 'exchange', 'give'], ['both', 'yes', 'agree', 'each', 'two']], good: 'A swap between two people, where each gives up one thing, and only when both say yes.' } },
    { h: 'A fair trade', art: 'page-trade-2',
      text: 'A <b>fair trade</b> leaves both people better off. Each person gives up a thing that person has plenty of. Each person gets a thing that person wants more. A baker with spare bread and a farmer with spare apples can both gain.',
      gist: { keys: [['fair', 'trade'], ['both', 'better', 'gain', 'win', 'each']], good: 'A fair trade leaves both people better off, because each gets a thing wanted more.' },
      why: { fact: 'Each person gets a thing that person wants more.', ask: 'Both people gave something up. Why are both better off?', keys: [['want', 'more', 'plenty', 'spare', 'extra', 'need', 'too much', 'enough']], good: 'Because each one gave up a thing there was plenty of and got a thing wanted more.', hint: 'Two kids at lunch. One has two apples and no cookie. The other has two cookies and no apple.' },
      key: { w: 'fair trade', clue: 'A fair trade leaves both people better off.', keys: [['both', 'better', 'gain', 'each', 'win']], why: 'It is in the heading and in bold, and its own sentence explains it.' },
      pass: { w: 'spare', guess: 'extra' },
      see: false,
      idea: { name: 'a fair trade', parts: ['leaves both people better off', 'each gives up a thing there is plenty of', 'each gets a thing wanted more'], link: 'A trade is a fair trade when [both people] end up [better off].', bank: ['one person', 'with nothing'] },
      q: { ask: 'What makes a trade a fair trade?', keys: [['both', 'each', 'two'], ['better', 'gain', 'want', 'more', 'win']], good: 'Both people end up better off: each gives up a thing there is plenty of and gets a thing wanted more.' } },
  ],
};

export const ARTICLES = {};
for (const a of [cave, light, owl, trade]) ARTICLES[a.id] = a;
// the articles a reading night draws from (the first text built in bubbles is not one of them)
export const NIGHTS = ['art.cave', 'art.light', 'art.owl'];
export default ARTICLES;

// ---------- the moves of the reading routine, by name (one list; the same words everywhere) ----------
// when: before, during or after.  cue: the thing on the page that calls for the move ("when I see").
// do: the move in a few words.  say: how the coach names it.  learn: the chapter lesson that teaches it.
export const MOVES = {
  bar:    { when: 'before', name: 'Set the bar', cue: 'I am about to read something on my own', do: 'tell myself: I have read it when I can answer it with the book closed', learn: 'read-1' },
  look:   { when: 'before', name: 'Look it over', cue: 'I have not started yet', do: 'read the title, the headings and the bold words first', learn: 'read-1' },
  ask:    { when: 'before', name: 'Ask before you read', cue: 'I see a heading', do: 'turn the heading into a question to answer later', learn: 'read-1' },
  gist:   { when: 'during', name: 'Gist it', cue: 'I reach the end of a part', do: 'say who or what it was about and the most important thing, in one sentence', learn: 'read-2' },
  shape:  { when: 'during', name: 'Find the shape', cue: 'I can see how the article is built', do: 'say if it is cause and effect, a comparison, or a problem and its fix', learn: 'read-2' },
  bubble: { when: 'during', name: 'Build a concept bubble', cue: 'a part is about one thing and keeps adding to it', do: 'bring that one thing up as a concept bubble, and say each new thing about it out loud while I stay on the bubble', learn: 'craft-bubble' },
  movie:  { when: 'during', name: 'Make the movie', cue: 'the words describe something I could see', do: 'make the movie of it in my head: what is there first, and what happens to it', learn: 'read-3' },
  sense:  { when: 'during', name: 'Does this make sense?', cue: 'a sentence does not fit, or I notice I have lost the thread', do: 'find the spot, reread just that, think what I already know, then read on', learn: 'read-3' },
  why:    { when: 'during', name: 'Stop and say why', cue: 'a key fact has a reason behind it', do: 'stop and say why it is true, starting with "because"', learn: 'read-3' },
  word:   { when: 'during', name: 'New word: stop or go?', cue: 'I hit a word I do not know', do: 'ask if it is a key word. If not, guess and keep reading. If so, find the text\'s own explanation and jot it down', learn: 'read-4' },
  tq:     { when: 'during', name: 'Make a teacher\'s question', cue: 'I just read something a teacher would ask about', do: 'write one question, starting with how or why, and save it', learn: 'read-4' },
  close:  { when: 'after', name: 'Close the book and answer', cue: 'I have read the last line', do: 'close it, answer my saved questions, then open it and fix what I missed', learn: 'read-5' },
  tell:   { when: 'after', name: 'Say the whole thing', cue: 'I have checked my answers', do: 'say the whole article out loud in a few sentences', learn: 'read-5' },
  stick:  { when: 'after', name: 'Make it stick', cue: 'I jotted down a key word', do: 'after reading, say what it means in my own words, then cover it and say it again', learn: 'read-5' },
  back:   { when: 'after', name: 'Come back to it', cue: 'it is tomorrow, or next week', do: 'answer the questions again before I look', learn: 'read-5' },
};
export const DURING = ['gist', 'why', 'word', 'sense', 'bubble', 'shape', 'tq', 'movie'];
