/* Contoh mesin siap pakai. */
(function (root) {
  'use strict';
  const make = (states, initial, accepting, alphabet, transitions) =>
    ['#states', ...states, '#initial', initial, '#accepting', ...accepting,
      '#alphabet', ...alphabet, '#transitions', ...transitions].join('\n');

  const EXAMPLES = [
    {
      name: 'DFA: jumlah huruf a genap',
      input: 'abab',
      text: make(['q0', 'q1'], 'q0', ['q0'], ['a', 'b'],
        ['q0:a>q1', 'q0:b>q0', 'q1:a>q0', 'q1:b>q1']),
    },
    {
      name: 'DFA: mengandung "aabb"',
      input: 'abaabba',
      text: make(['q0', 'q1', 'q2', 'q3', 'q4'], 'q0', ['q4'], ['a', 'b'],
        ['q0:a>q1', 'q0:b>q0', 'q1:a>q2', 'q1:b>q0', 'q2:a>q2', 'q2:b>q3',
          'q3:a>q1', 'q3:b>q4', 'q4:a>q4', 'q4:b>q4']),
    },
    {
      name: 'NFA: berakhiran "abb"',
      input: 'aababb',
      text: make(['q0', 'q1', 'q2', 'q3'], 'q0', ['q3'], ['a', 'b'],
        ['q0:a>q0,q1', 'q0:b>q0', 'q1:b>q2', 'q2:b>q3']),
    },
    {
      name: 'ε-NFA: a* diikuti b*',
      input: 'aaabb',
      text: make(['q0', 'q1'], 'q0', ['q1'], ['a', 'b'],
        ['q0:a>q0', 'q0:$>q1', 'q1:b>q1']),
    },
  ];

  if (typeof module !== 'undefined' && module.exports) module.exports = EXAMPLES;
  else root.EXAMPLES = EXAMPLES;
})(this);
