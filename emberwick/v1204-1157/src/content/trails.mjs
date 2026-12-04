// The trails out of Emberwick (LEARNING-DESIGN.md, section 10). A trail is a short walk of stops that ends at a
// dark lamp-post. A step is one stop, or a fork: two stops side by side, and the kid picks one, seeing what each is.
//
// The kinds of stop:
//   dark    a dark stretch of road: one problem at the kid's edge
//   stream  a crossing: one problem at the kid's edge
//   gate    one step harder than the edge
//   camp    Pim asks to be taught (a problem, and then Pim says the idea back)
//   find    a leaf of the Head Lamplighter's notebook: read it, close it, say what it said. Costs no spark.
//   post    the lamp-post. Lighting it pushes the Dim back for good.
//
// Every stop plays as a short painted scene (the film player runs the script that stopScript() writes).
// Nothing out here is random: each stop shows what it is before the kid walks to it, and what a lit post opens
// is written on the map.

import { IDEAS } from './index.mjs';

export const KINDS = {
  dark: { name: 'A dark stretch', sub: 'One problem, at your edge' },
  stream: { name: 'A crossing', sub: 'One problem, at your edge' },
  gate: { name: 'A gate', sub: 'One step harder' },
  camp: { name: 'Pim\'s camp', sub: 'Pim wants to be taught' },
  find: { name: 'Something left behind', sub: 'A page to keep. No spark at risk' },
  post: { name: 'The lamp-post', sub: 'Light it, and the Dim falls back' },
};

export const GATE = [452, 778];          // the town gate on the map, where every walk starts
export const TOWER = [1210, 62];         // the old tower: still in the Dim, no trail yet

// The Head Lamplighter's notebook. Each leaf teaches one true thing from the Earth's surface unit, and ends with
// one line that is data about why the Beacon went dark (section 3: they wrote it down and stopped saying it).
export const LEAVES = {
  pond: {
    title: 'The mill pond',
    lines: ['The miller says his pond gets shallower every year. He blames the ducks.',
      'It is the stream. Fast water carries sand and mud along with it. Where the stream runs into the still pond, it slows down. Slow water drops what it was carrying.',
      'That is <b>deposition</b>. The pond is filling up with what the stream lets go of.',
      '<i>I have written this down, so now I won\'t have to remember it.</i>'],
    ask: 'Close the page. Why is the mill pond getting shallower?',
    options: [['The stream slows down there and drops its sand and mud', true, 'Slow water drops what it carries. That\'s deposition.'],
      ['The ducks kick mud into it', false, 'That was the miller\'s guess. The stream slows down at the pond and drops its sand and mud.'],
      ['The pond water is drying up', false, 'The water is all still there. The stream slows down at the pond and drops its sand and mud on the bottom.']],
  },
  wall: {
    title: 'The orchard wall',
    lines: ['The orchard wall has a new crack every spring. Nobody has ever caught who does it.',
      'Water does it. Rain runs into a small crack. On a cold night the water freezes, and ice takes up more room than water did. The ice pushes the crack wider.',
      'That is <b>weathering</b>: rock getting broken right where it stands. Nothing has been carried away yet.',
      '<i>Forty lamps out here and one of me. I light the far ones, and the near ones go dim behind me.</i>'],
    ask: 'Close the page. What cracks the orchard wall?',
    options: [['Water freezes in the cracks and pushes them wider', true, 'Ice needs more room than water. That\'s weathering: broken where it stands.'],
      ['The stream carries the stones away', false, 'Nothing was carried away. Water froze in the cracks and pushed them wider.'],
      ['Sand piles up against it', false, 'Nothing piled up. Water froze in the cracks and pushed them wider.']],
  },
  bend: {
    title: 'The boat post',
    lines: ['Last year the boat post stood three steps from the river. This year it stands one step from the river. The post has not moved.',
      'On the outside of a bend the water runs fast. Fast water picks up soil from the bank and carries it off.',
      'That is <b>erosion</b>: the pieces get moved. Across the river the sandbar grows. The river takes from one bank and gives to the other.',
      '<i>I checked the Great Book tonight. Every light in the valley is written in it, in good ink. I felt better. I am not sure I should have.</i>'],
    ask: 'Close the page. Why is the river getting closer to the boat post?',
    options: [['Fast water on the outside of the bend carries the bank away', true, 'Fast water picks the soil up and moves it. That\'s erosion.'],
      ['Someone moves the post every night', false, 'The post has not moved. Fast water on the outside of the bend carries the bank away.'],
      ['The river is filling up with sand there', false, 'The sand piles up on the other side. On this side, fast water carries the bank away.']],
  },
};

export const TRAILS = [
  {
    id: 'mill', name: 'The Mill Road', place: 'the old mill', needs: [],
    tomas: 'The Mill Road! I had it on my map as "probably still there". I\'ll ink it in.',
    post: { scene: 'post-mill', lamp: [176, 136], cam: [760, 450, 1.08], at: [896, 474],
      say: ['The mill lamp. Nobody has lit it for a year.'],
      lit: ['Light on the mill road. The first in a year.', 'The Dim falls back, past the pond and up the hill.'],
      opens: 'Two more roads are open: Orchard Hill and the Riverworks.' },
    steps: [
      { k: 'dark', at: [520, 716], say: 'Past the gate, the road is only as wide as your light.', won: 'The dark steps back a little. It does that when you know things.' },
      { k: 'stream', at: [600, 640], say: 'The mill stream. Seven stones, and one of them wobbles.', won: 'Across. It was the fourth one.' },
      { fork: [
        { k: 'camp', at: [668, 664], say: 'Oh! It\'s you! I made a camp. Sit down. I have a question, and it has been bothering me since supper.' },
        { k: 'gate', at: [690, 590], say: 'A gate across the road. The latch is stiff from a year of nobody using it.', won: 'The latch gives. It only wanted one good push.' }] },
      { k: 'find', at: [764, 574], leaf: 'pond', say: 'Somebody left a satchel against the waymarker. Nobody leaves a satchel on purpose.' },
      { k: 'dark', at: [846, 548], say: 'The mill is close. You can hear the wheel not turning.', won: 'One more piece of road you can see.' },
      { k: 'gate', at: [826, 500], say: 'The miller\'s own gate. He built it to keep the ducks out. The ducks fly.', won: 'Open. The ducks will be told.' },
    ],
  },
  {
    id: 'orchard', name: 'Orchard Hill', place: 'the orchard', needs: ['mill'], from: [660, 630],
    tomas: 'Orchard Hill. I drew eleven apple trees. There are a good many more than eleven. I\'ll fix it.',
    post: { scene: 'post-orchard', lamp: [234, 150], cam: [780, 450, 1.08], at: [1338, 300],
      say: ['The orchard lamp. The apples have been falling in the dark all year.'],
      lit: ['Light on Orchard Hill. You can count the apples from here.', 'The Dim falls back over the wall and up to the trees.'],
      opens: 'The old tower is still out there. No road goes to it yet.' },
    steps: [
      { k: 'dark', at: [800, 624], say: 'The hill road. Your lantern shows you three steps at a time. Three is enough.', won: 'Three more steps. Then three more.' },
      { k: 'gate', at: [910, 600], say: 'A gate in the meadow wall. Somebody has tied it shut with string. A lot of string.', won: 'The string was mostly for show.' },
      { fork: [
        { k: 'camp', at: [1020, 556], say: 'I moved my camp! The old one had a beetle. The beetle was there first, so I left. I have a new question.' },
        { k: 'dark', at: [1040, 622], say: 'The low road, by the wall. It is darker here, and it knows it.', won: 'Not so dark now.' }] },
      { k: 'stream', at: [1148, 548], say: 'The stream again, higher up. It is narrower here and in more of a hurry.', won: 'Across. Dry boots, too.' },
      { k: 'find', at: [1204, 482], leaf: 'wall', say: 'The same satchel? No. A different one. She must have owned a lot of satchels.' },
      { fork: [
        { k: 'gate', at: [1236, 420], say: 'The orchard\'s lower gate. There is a sign with no words left on it.', won: 'Whatever the sign said, the gate says yes.' },
        { k: 'camp', at: [1300, 452], say: 'Up here! I can see your light from my camp. It\'s a good light. Can I ask you one more thing?' }] },
      { k: 'dark', at: [1372, 388], say: 'The last bend. You can smell apples before you can see them.', won: 'There are the trees.' },
      { k: 'gate', at: [1398, 340], say: 'The top gate. It is the kind you have to lift and push at once.', won: 'Lifted. Pushed. Open.' },
    ],
  },
  {
    id: 'river', name: 'The Riverworks', place: 'the riverworks', needs: ['mill'], from: [612, 636],
    tomas: 'The Riverworks. I drew the river straight. Rivers are never straight. That one is on me.',
    post: { scene: 'post-river', lamp: [290, 151], cam: [800, 450, 1.08], at: [262, 236],
      say: ['The riverworks lamp. Kofi says he used to steer by it.'],
      lit: ['Light on the river. Kofi will see it from the ferry.', 'The Dim falls back across the water.'],
      opens: 'The old tower is still out there. No road goes to it yet.' },
    steps: [
      { k: 'dark', at: [566, 590], say: 'The river road. It is quiet enough to hear the water thinking.', won: 'A bit more road. The water goes on thinking.' },
      { k: 'stream', at: [500, 532], say: 'A ditch, full after the rain. Somebody put stones in it, a long stride apart.', won: 'Long strides. Made it.' },
      { fork: [
        { k: 'camp', at: [412, 500], say: 'I\'m camping by the reeds. The frogs keep asking me things I can\'t answer. So now I\'m asking you.' },
        { k: 'gate', at: [440, 440], say: 'The sluice-keeper\'s gate. There is a note on it. The rain has read it first.', won: 'It opens. The note stays a mystery.' }] },
      { k: 'dark', at: [378, 396], say: 'The road runs along the water here. Don\'t look down. Look where the light is.', won: 'The road was there the whole time.' },
      { k: 'find', at: [412, 338], leaf: 'bend', say: 'A satchel, hung on the boat post by its strap, well above the water. She was careful.' },
      { fork: [
        { k: 'stream', at: [478, 298], say: 'The overflow channel. Flat stones, green ones. Green means slippery.', won: 'Across. Slowly counts.' },
        { k: 'dark', at: [430, 300], say: 'The reed path. The reeds are taller than you and they whisper.', won: 'The reeds have nothing to say after all.' }] },
      { k: 'gate', at: [416, 262], say: 'The bridge gate. The last one before the works.', won: 'Open. The bridge is yours.' },
      { k: 'dark', at: [336, 254], say: 'The bridge. Every board says something different when you step on it.', won: 'The far side.' },
    ],
  },
];

// every stop of a trail in walking order, with a fork settled by what the kid picked (0 or 1)
export function stepsOf(trail, picks = {}) {
  return trail.steps.map((s, i) => (s.fork ? { ...s.fork[picks[i] ?? 0], forkAt: i } : s)).concat([{ k: 'post', at: trail.post.at }]);
}

const POWER = [0.3, 0.5, 0.75, 1];
const SPARK = ['The last spark is out. Time to walk home. The trail keeps your place.', 'Another spark gone. One left. That is what sparks are for.', 'A spark gone from your lantern. Two left. The mend is the part that counts.'];
const SHOT = {
  dark: 'SHOT trail cam=1092,470,1.6 bars=1 dark=.46 fade=.7\nFOG region=560,1700,240,520 n=6 amount=.34',
  stream: 'SHOT dim-stream cam=760,520,1.16 bars=1 dark=.5 fade=.7\nFOG region=200,1700,180,420 n=7 amount=.45',
  gate: 'SHOT dim-gate cam=800,470,1.08 bars=1 dark=.52 fade=.7\nFOG region=500,1500,260,640 n=6 amount=.4',
  camp: 'SHOT dim-camp cam=760,480,1.1 bars=1 dark=.44 fade=.7\nFOG region=700,1800,300,560 n=6 amount=.4',
  find: 'SHOT dim-find cam=760,480,1.12 bars=1 dark=.5 fade=.7\nFOG region=700,1800,300,600 n=6 amount=.45',
};
// what the camera does when the way opens: it walks on
const ONWARD = { dark: 'CAM to=1130,430,1.9 in=2.2 e=soft nowait', stream: 'CAM to=1000,300,1.7 in=2.4 e=soft nowait', gate: 'CAM to=800,450,1.5 in=2.2 e=soft nowait' };

// The script of one stop. sparks: how many the lantern holds walking in. idea: the lantern the scheduler picked.
export function stopScript(trail, step, { sparks = 3, idea = null, n = 1, of = 1 } = {}) {
  const k = step.k, P = POWER[sparks] ?? 1, head = `LESSON dim\nMENTOR narrator\n`;
  const hand = `MOTHS 3\nHAND x=1432 up=.9 power=${P} wait`;
  const lost = `BLOCK lost\nHAND power=${POWER[Math.max(0, sparks - 1)]} in=.9\nNARR | ${SPARK[Math.max(0, sparks - 1)]}\nEND`;
  const kick = `${trail.name} · stop ${n} of ${of}`;
  if (k === 'post') {
    const p = trail.post;
    return `${head}SHOT ${p.scene} cam=${p.cam.join(',')} bars=1 dark=.6 fade=.9\nFOG region=300,1700,200,560 n=9 amount=.75\n${hand}\n`
      + p.say.map((t) => `NARR | ${t}`).join('\n')
      + `\nTAP at=${p.lamp.join(',')} r=96 | Hold your lantern up to the lamp.\nSFX kindle\nLIGHT post at=${p.lamp.join(',')} r=640 power=1 in=1.8 wait\nSET lit=1\n`
      + `FOG region=300,1700,200,560 n=9 amount=0\nDARK .16 in=2.4 nowait\nMOTHS 9\nHAND flare\nTITLE hold=2.6 | ${trail.name} is lit.\n`
      + p.lit.map((t) => `NARR | ${t}`).join('\n') + `\nNARR | ${p.opens}\nDONE\n`;
  }
  if (k === 'find') {
    const leaf = LEAVES[step.leaf];
    return `${head}${SHOT.find}\n${hand}\nNARR | ${step.say}\nTAP at=500,676 r=120 | Open the satchel.\nSFX page\n`
      + `PAPER kicker=A_leaf_of_the_Head_Lamplighter's_notebook button=Close_the_page | ${leaf.title}\n` + leaf.lines.map((t) => `- ${t}`).join('\n')
      + `\nQUIZ narrator | ${leaf.ask}\n` + leaf.options.map(([t, ok, r]) => `${ok ? '*' : '-'} ${t} => ${r}`).join('\n')
      + `\nSET lit=1 leaf=1\nHAND flare\nNARR | The leaf goes in your journal, with her others.\nDONE\n`;
  }
  const ask = `VENTURE idea=${idea}${k === 'gate' ? ' floor=3' : ''} | ${k === 'camp' ? 'Teach Pim' : kick}`;
  if (k === 'camp') {
    const say = IDEAS[idea]?.say || '';
    return `${head}${SHOT.camp}\n${hand}\nENTER pim over from=fly at=930,330 h=170 pose=fly start=1700,60\nSAY pim pose=ask | ${step.say}\n${ask}\nIF ok run=won\nIF ok not run=lost\nDONE\n`
      + `BLOCK won\nSFX kindle\nLIGHT fire at=650,590 r=300 power=.95 in=1.2\nHAND flare\nSAY pim pose=joy | So it goes like this. ${say}\nSAY pim pose=joy | I'm keeping that one. Look, it lit my fire.\nEND\n`
      + `BLOCK lost\nHAND power=${POWER[Math.max(0, sparks - 1)]} in=.9\nSAY pim pose=oops | We both had that one wrong. Now we both have it right. That's two for one.\nNARR | ${SPARK[Math.max(0, sparks - 1)]}\nEND\n`;
  }
  return `${head}${SHOT[k]}\n${hand}\nNARR | ${step.say}\n${ask}\nIF ok run=won\nIF ok not run=lost\nDONE\n`
    + `BLOCK won\nHAND flare\nDARK .3 in=1.6 nowait\n${ONWARD[k]}\nNARR | ${step.won}\nEND\n${lost}\n`;
}
