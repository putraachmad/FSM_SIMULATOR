/* Penghubung antarmuka dengan logika (fsm.js) dan diagram (graph.js). */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const graph = Graph.create($('diagram'));
  const STORE = 'fsm-simulator-definition';

  let machine = null;
  let trace = null; // null = simulasi belum dimulai
  let step = 0;
  let timer = null;

  const show = (s) => (s.length ? `{${s.join(', ')}}` : '∅');

  function stopPlay() {
    clearInterval(timer);
    timer = null;
    $('play').textContent = 'Animasikan';
  }

  function build() {
    stopPlay();
    trace = null;
    step = 0;
    $('error').textContent = '';
    $('input-error').textContent = '';
    try {
      machine = FSM.parse($('definition').value);
      try { localStorage.setItem(STORE, $('definition').value); } catch (e) { /* diabaikan */ }
    } catch (e) {
      machine = null;
      $('error').textContent = e.message;
    }
    $('type').textContent = machine ? FSM.type(machine) : '-';
    graph.load(machine);
    renderTable();
    render();
  }

  function start() {
    stopPlay();
    $('input-error').textContent = '';
    if (!machine) return false;
    try {
      trace = FSM.simulate(machine, $('input').value);
    } catch (e) {
      trace = null;
      $('input-error').textContent = e.message;
    }
    step = 0;
    render();
    return !!trace;
  }

  function reset() {
    stopPlay();
    trace = null;
    step = 0;
    $('input-error').textContent = '';
    render();
  }

  function go(to) {
    if (!trace && !start()) return;
    step = Math.max(0, Math.min(trace.length - 1, to));
    render();
  }

  function render() {
    const done = !!trace && step === trace.length - 1;
    const current = trace ? trace[step] : null;
    const result = done ? (FSM.isAccepted(machine, current.states) ? 'accepted' : 'rejected') : null;

    graph.highlight({
      states: current ? current.states : [],
      used: current ? current.used : [],
      result,
    });

    const tape = $('tape');
    tape.textContent = '';
    [...$('input').value].forEach((c, i) => {
      const span = document.createElement('span');
      span.textContent = c;
      if (trace && i < step) span.className = i === step - 1 ? 'current' : 'read';
      tape.appendChild(span);
    });

    const status = $('status');
    status.className = result || (trace ? 'running' : '');
    if (result) status.textContent = result.toUpperCase();
    else if (trace) status.textContent = `Langkah ${step} dari ${trace.length - 1}`;
    else status.textContent = 'Belum dimulai';

    $('active').textContent = current ? `State aktif: ${show(current.states)}` : '';

    const log = $('log');
    log.textContent = '';
    if (trace) {
      trace.slice(0, step + 1).forEach((t, i) => {
        const li = document.createElement('li');
        li.textContent = i === 0
          ? `Mulai di ${show(t.states)}`
          : `Baca "${t.symbol}": ${show(trace[i - 1].states)} → ${show(t.states)}`;
        log.appendChild(li);
      });
      log.scrollTop = log.scrollHeight;
    }

    $('start').disabled = !machine;
    $('reset').disabled = !trace;
    $('back').disabled = !trace || step === 0;
    $('forward').disabled = !machine || done;
    $('run').disabled = !machine || done;
    $('play').disabled = !machine;

    document.querySelectorAll('#table tbody tr').forEach((tr) => {
      tr.classList.toggle('on', !!current && current.states.includes(tr.dataset.state));
    });
  }

  function renderTable() {
    const table = $('table');
    table.textContent = '';
    if (!machine) return;
    const symbols = [...machine.alphabet];
    if (machine.transitions.some((t) => t.symbol === FSM.EPS)) symbols.push(FSM.EPS);
    const row = (parent, tag, cells) => {
      const tr = parent.insertRow();
      cells.forEach((c) => {
        const cell = document.createElement(tag);
        cell.textContent = c;
        tr.appendChild(cell);
      });
      return tr;
    };
    row(table.createTHead(), 'th', ['δ', ...symbols.map((s) => (s === FSM.EPS ? 'ε' : s))]);
    const body = table.createTBody();
    machine.states.forEach((s) => {
      const name = (s === machine.initial ? '→ ' : '') + (machine.accepting.includes(s) ? '* ' : '') + s;
      const cells = symbols.map((a) => {
        const to = FSM.targets(machine, s, a);
        if (!to.length) return '∅';
        return to.length === 1 ? to[0] : `{${to.join(', ')}}`;
      });
      row(body, 'td', [name, ...cells]).dataset.state = s;
    });
  }

  function play() {
    if (timer) return stopPlay();
    if (!trace || step === trace.length - 1) {
      if (!start()) return;
    }
    if (step === trace.length - 1) return;
    $('play').textContent = 'Jeda';
    timer = setInterval(() => {
      go(step + 1);
      if (step === trace.length - 1) stopPlay();
    }, 700);
  }

  function loadExample(i) {
    $('definition').value = EXAMPLES[i].text;
    $('input').value = EXAMPLES[i].input;
    build();
  }

  EXAMPLES.forEach((ex, i) => $('examples').add(new Option(ex.name, i)));
  $('examples').addEventListener('change', (e) => {
    if (e.target.value !== '') loadExample(Number(e.target.value));
  });
  $('build').addEventListener('click', build);
  // Definisi diubah: mesin lama tidak berlaku lagi, bangun ulang setelah jeda mengetik.
  let typing = null;
  $('definition').addEventListener('input', () => {
    $('examples').value = '';
    clearTimeout(typing);
    typing = setTimeout(build, 600);
  });
  $('input').addEventListener('input', reset);
  $('input').addEventListener('keydown', (e) => { if (e.key === 'Enter') start(); });
  $('start').addEventListener('click', start);
  $('reset').addEventListener('click', reset);
  $('back').addEventListener('click', () => { stopPlay(); go(step - 1); });
  $('forward').addEventListener('click', () => { stopPlay(); go(trace ? step + 1 : 1); });
  $('run').addEventListener('click', () => { stopPlay(); if (trace || start()) go(trace.length - 1); });
  $('play').addEventListener('click', play);
  $('zoom-in').addEventListener('click', () => graph.zoom(1 / 1.2));
  $('zoom-out').addEventListener('click', () => graph.zoom(1.2));
  $('relayout').addEventListener('click', () => { graph.relayout(); render(); });

  let saved = null;
  try { saved = localStorage.getItem(STORE); } catch (e) { /* diabaikan */ }
  if (saved) {
    $('definition').value = saved;
    build();
  } else {
    $('examples').value = '0';
    loadExample(0);
  }
})();
