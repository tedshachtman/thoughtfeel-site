// The mind: when each lantern is due, what a right or wrong answer does to it, what "owned" means,
// and how an evening round is ordered. Pure logic with no screen, so it can be tested with simulated kids.
// The rules are section 5 of LEARNING-DESIGN.md and the practice mechanics in Ted's plan.md.

export const DAY = 86400000;
// Gap in days for each step of the ladder. Step 0 means "later this same evening".
export const GAPS = [0, 1, 2, 4, 7, 14, 30, 60, 120];
const SAME_EVENING = 4 * 60000;   // a step-0 lantern is due again after about four minutes of other things
const ROLLOVER_H = 4;             // a "day" turns over at 4 am, so a late evening still counts as that day
const EARLY = 0.6;                // a relight before 60% of the way to due is practice: it moves nothing

// the day number a time falls on, in the kid's own time zone
export function dayOf(t) {
  const d = new Date(t - ROLLOVER_H * 3600000);
  return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / DAY);
}
// the time a day number starts (4 am local)
export function dayStart(day) {
  const guess = day * DAY + ROLLOVER_H * 3600000;
  return guess + new Date(guess).getTimezoneOffset() * 60000;
}

export function kindle(idea, now, place = {}) {
  return { id: idea, step: 0, born: now, last: now, due: now + SAME_EVENING, days: [], owned: false, tries: 0, right: 0, hist: [], lv: 1, lvRun: [], ...place };
}

// 0 = just relit, 1 = due now, above 1 = overdue
export function wear(l, now) {
  const span = Math.max(60000, l.due - l.last);
  return (now - l.last) / span;
}

export function stateOf(l, now) {
  const w = wear(l, now);
  if (w >= 3 && now - l.due > 2 * DAY) return 'ember';
  if (w >= 1) return 'flicker';
  if (w >= EARLY) return 'glow';
  return 'bright';
}
export const isDue = (l, now) => now >= l.due;

// ---------- pace ----------
// The ladder is the same for everyone, but memories aren't. A kid's pace stretches or shrinks every gap so that
// a lantern coming due is one they can bring back about four times in five. It is learned from their own
// reviews: only lanterns that were truly due count, and never the first night.
export const newMind = () => ({ pace: 1, ema: 0.82, n: 0 });
export const gapDays = (step, mind) => (step === 0 ? 0 : Math.max(1, Math.round(GAPS[step] * (mind?.pace || 1))));
function notePace(mind, ok) {
  if (!mind) return;
  mind.ema = mind.ema * 0.9 + (ok ? 0.1 : 0);
  mind.n++;
  if (mind.n % 8) return;
  if (mind.ema < 0.76) mind.pace = Math.max(0.4, mind.pace * 0.85);
  else if (mind.ema > 0.9) mind.pace = Math.min(1.6, mind.pace * 1.1);
}

function setDue(l, now, mind) {
  l.last = now;
  l.due = l.step === 0 ? now + SAME_EVENING : dayStart(dayOf(now) + gapDays(l.step, mind));
}

// res: { ok, sure: 'sure'|'think'|'guess'|null, fast: bool, level }
// returns what happened, in words the game can show: { kind: 'up'|'up2'|'stay'|'early'|'down', owned: bool (newly) }
export function grade(l, res, now, mind = null) {
  const today = dayOf(now);
  const early = l.tries > 0 && wear(l, now) < EARLY;
  l.tries++;
  l.hist.push({ t: now, ok: res.ok ? 1 : 0, lv: res.level || l.lv, s: res.sure ? res.sure[0] : '', f: res.fast ? 1 : 0, e: early ? 1 : 0 });
  if (l.hist.length > 60) l.hist.shift();
  levelNote(l, res);
  if (early) return { kind: 'early', owned: false };
  if (l.step >= 1) notePace(mind, res.ok);

  let kind;
  if (!res.ok) {
    l.step = 0; kind = 'down';        // back tonight, then tomorrow: due again within two days (plan.md)
  } else {
    l.right++;
    if (!l.days.includes(today)) l.days.push(today);
    if (res.sure === 'guess') kind = 'stay';
    else if (res.sure === 'sure' && res.fast && l.step <= 2) { l.step = Math.min(GAPS.length - 1, l.step + 2); kind = 'up2'; }
    else { l.step = Math.min(GAPS.length - 1, l.step + 1); kind = 'up'; }
    if (l.step === 0) l.step = 1;
  }
  setDue(l, now, mind);
  let owned = false;
  if (!l.owned && l.days.length >= 3 && l.days[l.days.length - 1] - l.days[0] >= 7) { l.owned = true; l.ownedAt = now; owned = true; }
  return { kind, owned };
}

// ---------- the edge ----------
// Four levels of help per idea (1 story shown and mapped, 2 story named, 3 bare, 4 new form).
// Three right in a row moves up; two misses in the last three moves down. A staircase like this
// settles where the kid gets roughly four in five.
function levelNote(l, res) {
  const lv = res.level || l.lv;
  if (lv !== l.lv) { // a reach or an easy win: only a reach that lands counts
    if (lv > l.lv && res.ok) { l.lvRun.push(1); }
    return;
  }
  l.lvRun.push(res.ok ? 1 : 0);
  if (l.lvRun.length > 3) l.lvRun.shift();
  const sum = l.lvRun.reduce((a, b) => a + b, 0);
  if (l.lvRun.length === 3 && sum === 3 && l.lv < 4) { l.lv++; l.lvRun = []; }
  else if (l.lvRun.length >= 2 && l.lvRun.length - sum >= 2 && l.lv > 1) { l.lv--; l.lvRun = []; }
}

export function pickLevel(l, rnd = Math.random) {
  const r = rnd();
  if (r < 0.15 && l.lv < 4) return l.lv + 1;   // reach
  return l.lv;
}

// ---------- an evening round ----------
// Every due lantern, most overdue first, at most `cap`; then shuffled so that no two in a row share an
// idea family and the subject changes whenever it can. A third of the round is today's lesson when there is one.
export function buildRound(lanterns, ideas, now, { cap = 20, today = [], rnd = Math.random } = {}) {
  const due = Object.values(lanterns).filter((l) => isDue(l, now) && ideas[l.id]).sort((a, b) => wear(b, now) - wear(a, now));
  const isToday = (l) => today.includes(l.id);
  const fromToday = due.filter(isToday).slice(0, Math.ceil(cap / 3));
  const rest = due.filter((l) => !fromToday.includes(l)).slice(0, cap - fromToday.length);
  const pool = [...fromToday, ...rest];
  const out = [];
  while (pool.length) {
    const prev = out.length ? ideas[out[out.length - 1].id] : null;
    const score = (l) => {
      const i = ideas[l.id];
      let s = rnd() * 0.5;
      if (prev) { if (i.family === prev.family) s -= 5; if (i.subject !== prev.subject) s += 2; }
      return s;
    };
    let best = 0, bs = -1e9;
    pool.forEach((l, k) => { const s = score(l); if (s > bs) { bs = s; best = k; } });
    out.push(pool.splice(best, 1)[0]);
  }
  return out.map((l) => l.id);
}

export function census(lanterns, now) {
  const c = { all: 0, bright: 0, glow: 0, flicker: 0, ember: 0, owned: 0, due: 0 };
  for (const l of Object.values(lanterns)) { c.all++; c[stateOf(l, now)]++; if (l.owned) c.owned++; if (isDue(l, now)) c.due++; }
  return c;
}
