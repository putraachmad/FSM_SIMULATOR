/* Logika FSM: parser, validasi, dan simulasi. Tidak menyentuh DOM. */
(function (root) {
  'use strict';

  const EPS = '$'; // simbol epsilon di definisi teks
  const SECTIONS = ['states', 'initial', 'accepting', 'alphabet', 'transitions'];

  /* Teks definisi -> objek mesin. Melempar Error berisi daftar kesalahan. */
  function parse(text) {
    const data = {};
    const errors = [];
    let section = null;

    text.split(/\r?\n/).forEach((raw, i) => {
      const line = raw.trim();
      const no = i + 1;
      if (!line || line.startsWith('//')) return;
      if (line.startsWith('#')) {
        section = line.slice(1).trim().toLowerCase();
        if (!SECTIONS.includes(section)) errors.push(`Baris ${no}: bagian "${line}" tidak dikenal.`);
        else data[section] = data[section] || [];
        return;
      }
      if (!section) errors.push(`Baris ${no}: tulis judul bagian (mis. #states) terlebih dahulu.`);
      else if (data[section]) data[section].push({ line, no });
    });

    SECTIONS.forEach((s) => {
      if (!data[s]) errors.push(`Bagian #${s} belum ada.`);
    });
    if (errors.length) throw new Error(errors.join('\n'));

    const states = [];
    data.states.forEach(({ line, no }) => {
      if (/[\s:>,]/.test(line)) errors.push(`Baris ${no}: nama state tidak boleh memuat spasi, ":", ">" atau ",".`);
      else if (states.includes(line)) errors.push(`Baris ${no}: state "${line}" ditulis dua kali.`);
      else states.push(line);
    });
    if (!states.length) errors.push('Himpunan state masih kosong.');

    const alphabet = [];
    data.alphabet.forEach(({ line, no }) => {
      if ([...line].length !== 1) errors.push(`Baris ${no}: simbol input harus tepat satu karakter.`);
      else if (line === EPS) errors.push(`Baris ${no}: "${EPS}" dipakai untuk epsilon, jangan dimasukkan ke alfabet.`);
      else if (!alphabet.includes(line)) alphabet.push(line);
    });

    const known = (s, no) => {
      if (states.includes(s)) return true;
      errors.push(`Baris ${no}: state "${s}" tidak ada di #states.`);
      return false;
    };

    if (data.initial.length !== 1) errors.push('Bagian #initial harus berisi tepat satu state.');
    else known(data.initial[0].line, data.initial[0].no);

    const accepting = [];
    data.accepting.forEach(({ line, no }) => {
      if (known(line, no) && !accepting.includes(line)) accepting.push(line);
    });

    const transitions = [];
    data.transitions.forEach(({ line, no }) => {
      const m = line.match(/^([^:>]+):\s*(.+?)\s*>(.+)$/);
      if (!m) {
        errors.push(`Baris ${no}: format transisi harus asal:simbol>tujuan.`);
        return;
      }
      const from = m[1].trim();
      const symbol = m[2];
      if (!known(from, no)) return;
      if (symbol !== EPS && !alphabet.includes(symbol)) {
        errors.push(`Baris ${no}: simbol "${symbol}" tidak ada di #alphabet.`);
        return;
      }
      m[3].split(',').map((s) => s.trim()).forEach((to) => {
        if (!known(to, no)) return;
        const dup = transitions.some((t) => t.from === from && t.symbol === symbol && t.to === to);
        if (!dup) transitions.push({ from, symbol, to });
      });
    });

    if (errors.length) throw new Error(errors.join('\n'));
    return { states, alphabet, initial: data.initial[0].line, accepting, transitions };
  }

  function targets(m, from, symbol) {
    return m.transitions.filter((t) => t.from === from && t.symbol === symbol).map((t) => t.to);
  }

  /* Jenis mesin: DFA, DFA parsial, NFA, atau epsilon-NFA. */
  function type(m) {
    if (m.transitions.some((t) => t.symbol === EPS)) return 'ε-NFA';
    let missing = false;
    for (const s of m.states) {
      for (const a of m.alphabet) {
        const n = targets(m, s, a).length;
        if (n > 1) return 'NFA';
        if (n === 0) missing = true;
      }
    }
    return missing ? 'DFA (parsial)' : 'DFA';
  }

  /* Epsilon-closure: semua state yang bisa dicapai tanpa membaca simbol. */
  function closure(m, start) {
    const seen = new Set(start);
    const used = [];
    const stack = [...start];
    while (stack.length) {
      const s = stack.pop();
      for (const to of targets(m, s, EPS)) {
        used.push({ from: s, symbol: EPS, to });
        if (!seen.has(to)) {
          seen.add(to);
          stack.push(to);
        }
      }
    }
    return { states: m.states.filter((s) => seen.has(s)), used };
  }

  /* trace[i] = konfigurasi setelah i simbol dibaca. */
  function simulate(m, input) {
    const symbols = [...input];
    const bad = symbols.filter((c) => !m.alphabet.includes(c));
    if (bad.length) {
      throw new Error(`Simbol "${[...new Set(bad)].join('", "')}" tidak ada di alfabet {${m.alphabet.join(', ')}}.`);
    }
    const first = closure(m, [m.initial]);
    const trace = [{ symbol: null, states: first.states, used: first.used }];
    for (const symbol of symbols) {
      const moved = [];
      const next = new Set();
      for (const s of trace[trace.length - 1].states) {
        for (const to of targets(m, s, symbol)) {
          moved.push({ from: s, symbol, to });
          next.add(to);
        }
      }
      const c = closure(m, [...next]);
      trace.push({ symbol, states: c.states, used: moved.concat(c.used) });
    }
    return trace;
  }

  function isAccepted(m, states) {
    return states.some((s) => m.accepting.includes(s));
  }

  const api = { EPS, parse, targets, type, closure, simulate, isAccepted };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FSM = api;
})(this);
