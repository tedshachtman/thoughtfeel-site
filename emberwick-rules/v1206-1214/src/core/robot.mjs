// The playtest robot's hand. Whatever is on screen and waiting for the kid registers one function here;
// GAME.auto() calls it. Passing `right` false makes the robot answer wrong on purpose.
let live = null;
export const setLive = (fn) => { live = fn; };
export const getLive = () => live;
export const robot = (right = true) => { if (!live) return false; const l = live; live = null; l(right); return true; };
