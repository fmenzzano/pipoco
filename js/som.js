// Sons sintetizados: nenhum arquivo de áudio.
const Som = (() => {
  let ctx;
  const nota = (f0, f1, dur, tipo = 'sine', vol = .2, atraso = 0) => {
    if (!ctx) return;
    const t = ctx.currentTime + atraso, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
  };
  const tiros = {
    estalinho: () => nota(520, 90, .12, 'triangle', .5),
    ervilha: () => nota(900, 240, .07, 'square', .12),
    bananuda: () => nota(240, 620, .14, 'triangle', .45),
    soda: () => { nota(300, 1100, .12, 'sine', .35); nota(700, 1500, .09, 'sine', .15, .07); },
    trombone: () => { nota(233, 233, .3, 'sawtooth', .13); nota(350, 350, .3, 'sawtooth', .1); },
    chinelo: () => { nota(700, 120, .05, 'square', .2); nota(180, 60, .12, 'triangle', .5, .03); },
    pipocador: () => [0, .05, .1].forEach(d => nota(800, 200, .05, 'square', .13, d)),
    abacaxi: () => nota(170, 45, .28, 'triangle', .6),
    cuco: () => { nota(784, 784, .1, 'sine', .3); nota(622, 622, .16, 'sine', .3, .11); },
    porquinho: () => { nota(320, 620, .08, 'sawtooth', .12); nota(1300, 1300, .12, 'triangle', .2, .07); },
    ima: () => { nota(120, 480, .2, 'sawtooth', .1); nota(240, 960, .2, 'sine', .25); }
  };
  return {
    ligar() { try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume().catch(() => {}); } catch { ctx = null; } },
    tiro: id => tiros[id](),
    acerto(x) { nota(160, 70, .12, 'square', .14); for (let i = 0; i < x; i++) nota(660 * 1.19 ** i, 660 * 1.19 ** i, .13, 'triangle', .22, .05 + i * .065); },
    erro: () => nota(200, 90, .28, 'sawtooth', .08),
    mira: () => nota(420, 700, .06, 'sine', .12),
    fim: n => [523, 659, 784, 1047].slice(0, n + 1).forEach((f, i) => nota(f, f, .22, 'triangle', .28, i * .16)),
    chefe: () => { nota(95, 55, .5, 'sawtooth', .22); nota(142, 70, .5, 'square', .08, .05); },
    dano: () => { nota(260, 40, .4, 'square', .22); nota(90, 40, .3, 'sawtooth', .2); },
    compra: () => [523, 659, 784, 1047].forEach((f, i) => nota(f, f, .16, 'triangle', .25, i * .08))
  };
})();
