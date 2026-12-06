// Which content this page plays. The class's Emberwick is 'class'. Ted's own copy, where his lanterns are the
// reasoning rules he is learning, is 'rules' (Ted, 12/6: "build my key value learning system for myself,
// essentially in a subset of Emberwick, so I can test out what it's like to learn and play Emberwick").
// The page sets window.EMBERWICK_PACK before the game loads; on the test server ?pack=rules works too.
const q = new URLSearchParams(location.search);
export const PACK = globalThis.EMBERWICK_PACK || q.get('pack') || 'class';
export const RULES = PACK === 'rules';
