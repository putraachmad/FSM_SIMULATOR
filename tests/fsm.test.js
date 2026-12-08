// Jalankan: node tests/fsm.test.js
const assert = require('assert');
const FSM = require('../fsm.js');
const EXAMPLES = require('../examples.js');

// Semua string atas {a,b} sampai panjang 9.
let words = [''];
for (let i = 0, from = 0; i < 9; i++) {
  const next = words.slice(from).flatMap((w) => [w + 'a', w + 'b']);
  from = words.length;
  words = words.concat(next);
}

const expected = [
  (w) => (w.split('a').length - 1) % 2 === 0,
  (w) => w.includes('aabb'),
  (w) => w.endsWith('abb'),
  (w) => /^a*b*$/.test(w),
];
const types = ['DFA', 'DFA', 'NFA', 'ε-NFA'];

EXAMPLES.forEach((ex, i) => {
  const m = FSM.parse(ex.text);
  assert.strictEqual(FSM.type(m), types[i], ex.name);
  for (const w of words) {
    const t = FSM.simulate(m, w);
    assert.strictEqual(t.length, w.length + 1);
    assert.strictEqual(FSM.isAccepted(m, t[t.length - 1].states), expected[i](w), `${ex.name}: "${w}"`);
  }
});

const base = '#states\nq0\n#initial\nq0\n#accepting\n#alphabet\na\n#transitions\n';
assert.throws(() => FSM.parse(base + 'q0:a>qx'), /tidak ada di #states/);
assert.throws(() => FSM.parse(base + 'q0:z>q0'), /tidak ada di #alphabet/);
assert.throws(() => FSM.parse(base + 'q0-a-q0'), /format transisi/);
assert.throws(() => FSM.parse('#states\nq0'), /belum ada/);
assert.throws(() => FSM.simulate(FSM.parse(base), 'b'), /tidak ada di alfabet/);
assert.strictEqual(FSM.type(FSM.parse(base)), 'DFA (parsial)');
// Siklus epsilon tidak boleh membuat loop tak berhingga.
const cyc = FSM.parse('#states\np\nq\n#initial\np\n#accepting\nq\n#alphabet\na\n#transitions\np:$>q\nq:$>p');
assert.deepStrictEqual(FSM.simulate(cyc, '')[0].states, ['p', 'q']);
assert.deepStrictEqual(FSM.simulate(cyc, 'a')[1].states, []);

console.log(`OK: ${words.length} string x ${EXAMPLES.length} contoh, plus tes kesalahan input`);
