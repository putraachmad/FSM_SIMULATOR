# FSM Simulator

Tugas Mata Kuliah Teori Bahasa dan Otomata: simulator visual DFA, NFA, dan ε-NFA.
Terinspirasi dari [FSM Simulator karya Ivan Zuzak](https://ivanzuzak.info/noam/webapps/fsm_simulator/);
kode di repositori ini ditulis terpisah dengan HTML, CSS, dan JavaScript tanpa library.

**Demo online:** https://USERNAME.github.io/fsm-simulator/

## Fitur
- Definisi mesin lewat teks (Q, q0, F, Σ, δ) dengan pesan kesalahan per baris
- Deteksi otomatis DFA / DFA parsial / NFA / ε-NFA
- Diagram SVG interaktif (geser node, pan, zoom)
- Start, Reset, Step Forward, Step Backward, Run All, dan animasi
- Sorotan state dan transisi aktif, status ACCEPTED / REJECTED
- Tabel transisi dan riwayat langkah

## Format definisi
```
#states
q0
q1
#initial
q0
#accepting
q1
#alphabet
a
b
#transitions
q0:a>q0,q1
q0:$>q1
q1:b>q1
```
`$` berarti ε. Setiap simbol input harus satu karakter.

## Cara kerja simulasi
Himpunan state aktif awal adalah ε-closure(q0). Untuk setiap simbol `a`,
himpunan berikutnya adalah ε-closure dari gabungan δ(q, a) untuk semua state aktif q.
String diterima jika setelah simbol terakhir ada state aktif yang termasuk F.

## Struktur
| Berkas | Isi |
|---|---|
| `index.html`, `style.css` | Tampilan |
| `fsm.js` | Parser dan simulasi |
| `graph.js` | Diagram SVG |
| `app.js` | Penghubung antarmuka |
| `examples.js` | Contoh mesin |
| `tests/fsm.test.js` | Tes (`node tests/fsm.test.js`) |

## Menjalankan
Buka `index.html` di browser.
