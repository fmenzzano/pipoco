// Armas: atributos de 1 a 10 e modelos 3D feitos de formas simples (cano aponta para -Z).
const mats = {};
const mat = (cor, brilho = 40) => mats[cor + '_' + brilho] ||= new THREE.MeshPhongMaterial({ color: cor, shininess: brilho, specular: brilho > 50 ? 0x888888 : 0x222222 });

function peca(pai, geo, cor, [x = 0, y = 0, z = 0] = [], [rx = 0, ry = 0, rz = 0] = [], brilho) {
  const m = new THREE.Mesh(geo, cor.isMaterial ? cor : mat(cor, brilho));
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  pai.add(m);
  return m;
}
const tubo = (r1, r2, c, n = 20) => new THREE.CylinderGeometry(r1, r2, c, n).rotateX(-Math.PI / 2); // r1 = ponta
const bola = (r, n = 18) => new THREE.SphereGeometry(r, n, Math.round(n * .7));
const caixa = (a, b, c) => new THREE.BoxGeometry(a, b, c);
const anel = (r, g) => new THREE.TorusGeometry(r, g, 10, 26);

function cabo(g, cor, z = .3) { peca(g, new THREE.CylinderGeometry(.07, .09, .36, 14), cor, [0, -.26, z], [.3, 0, 0]); peca(g, bola(.095), cor, [0, -.43, z - .055]); peca(g, anel(.075, .016), '#3a1d2e', [0, -.15, z - .16], [0, Math.PI / 2, 0]); }
function luneta(g, cor, y, tam = 1) {
  peca(g, tubo(.055 * tam, .045 * tam, .34 * tam), cor, [0, y, .05], [], 80);
  peca(g, anel(.056 * tam, .013), '#3a1d2e', [0, y, .05 - .17 * tam]);
  peca(g, tubo(.046 * tam, .046 * tam, .01), '#8fe3ea', [0, y, .05 - .172 * tam], [], 90);
  peca(g, caixa(.03, .1, .06), '#3a1d2e', [0, y - .08, .05]);
}

const ARMAS = [
  {
    id: 'estalinho', nome: 'Estalinho', preco: 0, texto: 'Rolha, mola e fé. Treme um bocado.',
    mira: 2, firmeza: 2, precisao: 3, velocidade: 3, municao: '#b9824a', fundo: '#e88b3a', retic: '#ff8a3c',
    montar(g) {
      peca(g, tubo(.11, .13, .75), '#f07a2b', [0, 0, -.12]);
      for (const z of [-.42, -.12, .18]) peca(g, anel(.128, .022), '#fff4d9', [0, 0, z]);
      peca(g, tubo(.075, .095, .16), '#b9824a', [0, 0, -.55], [], 5);
      peca(g, bola(.14), '#a82413', [0, 0, .27]);
      cabo(g, '#7a4526');
      peca(g, tubo(.02, .02, .1), '#ffc637', [.17, 0, .1], [0, Math.PI / 2, 0], 90);
      peca(g, anel(.05, .017), '#ffc637', [.25, .045, .1], [0, 0, 0], 90); peca(g, anel(.05, .017), '#ffc637', [.25, -.045, .1], [0, 0, 0], 90);
      luneta(g, '#17798a', .23, .85);
    }
  },
  {
    id: 'ervilha', nome: 'Sopra-Ervilha', preco: 500, texto: 'Recarrega num piscar. Fresquinha da horta.',
    mira: 3, firmeza: 3, precisao: 4, velocidade: 9, municao: '#7bc043', fundo: '#c9d25a', retic: '#8fdc4b',
    montar(g) {
      peca(g, bola(.17, 24), '#3f8f3a', [0, -.02, 0]).scale.set(.85, .9, 3.1);
      for (let i = 0; i < 5; i++) peca(g, bola(.085 - Math.abs(i - 2) * .009), '#a6e05a', [0, .1, -.3 + i * .14], [], 90);
      for (const x of [-.055, .055]) { peca(g, tubo(.045, .035, .3), '#2b6a34', [x, -.02, -.56]); peca(g, anel(.046, .014), '#ffc637', [x, -.02, -.71]); }
      peca(g, new THREE.ConeGeometry(.05, .22, 10), '#2b6a34', [0, .08, .55], [1.1, 0, 0]);
      cabo(g, '#2b6a34', .2);
      luneta(g, '#e2391f', .32, .9);
    }
  },
  {
    id: 'bananuda', nome: 'Bananuda', preco: 2500, texto: 'Torta por fora, certeira por dentro.',
    mira: 5, firmeza: 6, precisao: 7, velocidade: 5, municao: '#fff0a8', fundo: '#2f9fa9', retic: '#ffe14d',
    montar(g) {
      const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, .02, -.62), new THREE.Vector3(0, .16, .1), new THREE.Vector3(0, -.28, .5));
      peca(g, new THREE.TubeGeometry(c, 26, .115, 7), '#ffd22e');
      peca(g, tubo(.05, .115, .14, 7), '#e8b414', [0, -.015, -.67], [-.2, 0, 0]);
      peca(g, tubo(.052, .052, .04), '#5a3517', [0, -.03, -.75], [-.2, 0, 0]);
      peca(g, new THREE.ConeGeometry(.115, .2, 7), '#5a3517', [0, -.34, .57], [2.35, 0, 0]);
      for (const [x, r] of [[-.11, .5], [.11, -.5]]) peca(g, new THREE.ConeGeometry(.075, .34, 5), '#fff0a8', [x, -.12, .22], [2.9, 0, r]);
      cabo(g, '#8a4f22', .22);
      luneta(g, '#e2391f', .28);
    }
  },
  {
    id: 'soda', nome: 'Sodão Borbulhante', preco: 8000, texto: 'Chacoalhe bem. Enxerga longe pra caramba.',
    mira: 8, firmeza: 7, precisao: 8, velocidade: 6, municao: '#ff7fb0', fundo: '#f3a5b9', retic: '#ff7fb0',
    montar(g) {
      const vidro = new THREE.MeshPhongMaterial({ color: '#ff5c93', transparent: true, opacity: .62, shininess: 120, specular: 0xffffff });
      const perfil = [[0, .42], [.15, .42], [.17, .36], [.17, .1], [.14, 0], [.165, -.12], [.13, -.28], [.06, -.42], [.055, -.62]].map(([r, z]) => new THREE.Vector2(r, z));
      for (let i = 0; i < 12; i++) peca(g, bola(.018 + (i % 4) * .008, 10), '#fff4d9', [Math.sin(i * 2.4) * .08, Math.cos(i * 1.7) * .08, .32 - i * .055]);
      peca(g, new THREE.LatheGeometry(perfil, 26).rotateX(Math.PI / 2), vidro);
      peca(g, tubo(.172, .172, .17, 26), '#fff4d9', [0, 0, .23]);
      peca(g, tubo(.174, .174, .06, 26), '#e2391f', [0, 0, .23]);
      peca(g, tubo(.075, .075, .07, 12), '#17798a', [0, 0, -.63], [], 90);
      cabo(g, '#17798a', .28);
      luneta(g, '#17798a', .3, 1.25);
    }
  },
  {
    id: 'trombone', nome: 'Trombone Cósmico', preco: 25000, texto: 'Toca uma nota só: na mosca.',
    mira: 10, firmeza: 9, precisao: 10, velocidade: 8, municao: '#ffe14d', fundo: '#5b3f8f', retic: '#c9a2ff',
    montar(g) {
      const sino = [[.05, .3], [.055, -.25], [.08, -.42], [.14, -.54], [.25, -.63], [.27, -.64]].map(([r, z]) => new THREE.Vector2(r, z));
      const latao = new THREE.MeshPhongMaterial({ color: '#f2b32c', shininess: 110, specular: 0xffe9a8, side: THREE.DoubleSide });
      peca(g, new THREE.LatheGeometry(sino, 30).rotateX(Math.PI / 2), latao);
      for (const x of [-.1, .1]) peca(g, tubo(.024, .024, .6), latao, [x, -.06, .12]);
      peca(g, new THREE.TorusGeometry(.1, .024, 10, 20, Math.PI), latao, [0, -.06, .42], [Math.PI / 2, 0, 0]);
      peca(g, bola(.15, 24), '#6b3fa8', [0, 0, .12], [], 100).scale.set(1, 1, 1.35);
      peca(g, anel(.21, .017), '#8fe3ea', [0, 0, .12], [1.2, .3, 0], 100);
      const s = new THREE.Shape();
      for (let i = 0; i < 10; i++) { const r = i % 2 ? .035 : .08, a = i * Math.PI / 5; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
      peca(g, new THREE.ExtrudeGeometry(s, { depth: .03, bevelEnabled: false }), '#ffe14d', [0, .44, .1], [], 90);
      cabo(g, '#4a2a7a', .3);
      luneta(g, '#4a2a7a', .27, 1.2);
    }
  },
  {
    id: 'chinelo', nome: 'Chinelão da Vó', preco: 1200, texto: 'Ninguém escapa duas vezes.',
    poder: 'sequencia', poderTexto: 'Errar só corta a sequência pela metade, em vez de zerar.',
    mira: 3, firmeza: 5, precisao: 4, velocidade: 5, municao: '#2f8fd6', fundo: '#7cc4d8', retic: '#4fb4ff',
    montar(g) {
      const sola = new THREE.Shape();
      sola.moveTo(-.1, -.36); sola.bezierCurveTo(-.13, -.1, -.17, .1, -.15, .3); sola.bezierCurveTo(-.12, .46, .12, .46, .15, .3); sola.bezierCurveTo(.17, .1, .13, -.1, .1, -.36); sola.bezierCurveTo(.08, -.46, -.08, -.46, -.1, -.36);
      const geo = (d) => new THREE.ExtrudeGeometry(sola, { depth: d, bevelEnabled: false }).rotateX(-Math.PI / 2);
      peca(g, geo(.05), '#fff4d9', [0, .02, -.18]); peca(g, geo(.05), '#2f8fd6', [0, -.03, -.18]);
      for (const s of [-1, 1]) { const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, .06, -.42), new THREE.Vector3(s * .06, .2, -.28), new THREE.Vector3(s * .14, .05, -.08)); peca(g, new THREE.TubeGeometry(c, 14, .022, 8), '#2f8fd6'); }
      peca(g, bola(.032), '#2f8fd6', [0, .07, -.43]);
      peca(g, caixa(.12, .1, .4), '#7a4526', [0, -.08, .14]);
      for (const x of [-.13, .13]) { peca(g, tubo(.02, .02, .34), '#e2391f', [x, -.05, .12]); peca(g, bola(.035), '#ffc637', [x, -.05, .3]); }
      cabo(g, '#7a4526', .22); luneta(g, '#e2391f', .27, .9);
    }
  },
  {
    id: 'pipocador', nome: 'Pipocador', preco: 4500, texto: 'Estoura três de uma vez. Com manteiga.',
    poder: 'triplo', poderTexto: 'Atira três pipocas e vale a melhor.',
    mira: 4, firmeza: 4, precisao: 5, velocidade: 6, municao: '#fff6d6', fundo: '#e2564a', retic: '#ffd34d',
    montar(g) {
      for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; peca(g, new THREE.CylinderGeometry(.2, .14, .5, 3, 1, false, a, Math.PI / 5).rotateX(-Math.PI / 2), i % 2 ? '#e2391f' : '#fff4d9', [0, 0, .02]); }
      peca(g, tubo(.135, .135, .02), '#a82413', [0, 0, .27]);
      for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .045 * Math.sqrt(i); peca(g, new THREE.IcosahedronGeometry(.062, 0), i % 3 ? '#fff6d6' : '#ffd873', [Math.cos(a) * r, Math.sin(a) * r, -.27 - (.18 - r) * .4], [i, i, 0]); }
      for (const a of [0, 2.1, 4.2]) peca(g, tubo(.045, .04, .3), '#c98309', [Math.sin(a) * .09, Math.cos(a) * .09, -.42], [], 90);
      cabo(g, '#a82413', .2); luneta(g, '#17798a', .34);
    }
  },
  {
    id: 'abacaxi', nome: 'Abacaxi Brabo', preco: 12000, texto: 'Pesado, espinhudo e teimoso.',
    poder: 'pesado', poderTexto: 'Ignora o vento e atravessa meteoros.',
    mira: 6, firmeza: 8, precisao: 7, velocidade: 4, municao: '#e8a020', fundo: '#5cb8a0', retic: '#ffb52e',
    montar(g) {
      peca(g, bola(.19, 20), '#e8a020', [0, 0, 0]).scale.set(1, 1, 1.75);
      for (let j = -3; j <= 3; j++) { const z = j * .085, r = .19 * Math.sqrt(1 - (z / .3325) ** 2); for (let i = 0; i < 9; i++) { const a = (i + (j & 1) / 2) * Math.PI * 2 / 9; peca(g, new THREE.OctahedronGeometry(.026, 0), '#9a5a14', [Math.sin(a) * r, Math.cos(a) * r, z]); } }
      for (let i = 0; i < 9; i++) { const a = i * Math.PI * 2 / 9; peca(g, new THREE.ConeGeometry(.04, .32, 5).rotateX(Math.PI / 2), i % 2 ? '#2b7a45' : '#4aa85a', [Math.sin(a) * .06, Math.cos(a) * .06, .42], [-Math.cos(a) * .4, Math.sin(a) * .4, 0]); }
      peca(g, tubo(.075, .1, .34), '#2b6a34', [0, 0, -.42]); peca(g, anel(.08, .02), '#ffc637', [0, 0, -.59], [], 90);
      cabo(g, '#2b6a34', .16); luneta(g, '#a82413', .3);
    }
  },
  {
    id: 'cuco', nome: 'Relógio Cuco', preco: 17000, texto: 'O tempo passa quando ele quer.',
    poder: 'lento', poderTexto: 'Ao abrir a mira, 2 segundos de câmera lenta.',
    mira: 8, firmeza: 6, precisao: 8, velocidade: 7, municao: '#5fb0e8', fundo: '#a8c46a', retic: '#8ff0c0',
    montar(g) {
      peca(g, caixa(.3, .26, .34), '#8a4f22', [0, 0, .06]);
      for (const s of [-1, 1]) peca(g, caixa(.24, .035, .42), '#a82413', [s * .09, .18, .05], [0, 0, -s * .7]);
      for (const s of [-1, 1]) {
        peca(g, new THREE.CylinderGeometry(.105, .105, .02, 24).rotateZ(Math.PI / 2), '#fff4d9', [s * .155, 0, .06]);
        peca(g, caixa(.012, .08, .014), '#3a1d2e', [s * .17, .035, .06]); peca(g, caixa(.012, .014, .06), '#3a1d2e', [s * .17, 0, .035]);
      }
      peca(g, tubo(.05, .06, .42), '#c98309', [0, -.02, -.3], [], 90); peca(g, anel(.055, .018), '#ffc637', [0, -.02, -.5], [], 90);
      peca(g, bola(.055), '#5fb0e8', [0, .1, -.17]); peca(g, new THREE.ConeGeometry(.022, .06, 8).rotateX(-Math.PI / 2), '#ffc637', [0, .1, -.24]);
      for (const x of [-.07, .07]) { peca(g, new THREE.CylinderGeometry(.006, .006, .2, 6), '#3a1d2e', [x, -.22, -.04]); peca(g, new THREE.ConeGeometry(.03, .1, 8), '#6b8f3a', [x, -.34, -.04], [Math.PI, 0, 0]); }
      cabo(g, '#6b3a24', .24); luneta(g, '#2b6a34', .4);
    }
  },
  {
    id: 'porquinho', nome: 'Porquinho Blindado', preco: 32000, texto: 'Cospe moeda e guarda o troco.',
    poder: 'cofre', poderTexto: 'Todo acerto paga 50% a mais.',
    mira: 8, firmeza: 8, precisao: 9, velocidade: 9, municao: '#ffc637', fundo: '#8fd0c4', retic: '#ff9ec0',
    montar(g) {
      peca(g, bola(.2, 24), '#ff9ec0', [0, 0, .04], [], 90).scale.set(1, .95, 1.3);
      peca(g, tubo(.085, .1, .16), '#f07aa5', [0, 0, -.27]); for (const x of [-.032, .032]) peca(g, tubo(.018, .018, .02), '#8a2f52', [x, 0, -.355]);
      peca(g, tubo(.045, .045, .2), '#ffc637', [0, -.06, -.4], [], 100);
      for (const s of [-1, 1]) {
        peca(g, new THREE.ConeGeometry(.06, .12, 4), '#f07aa5', [s * .11, .2, -.08], [-.3, 0, -s * .4]);
        peca(g, bola(.022), '#3a1d2e', [s * .105, .08, -.17]);
        for (const z of [-.1, .2]) peca(g, new THREE.CylinderGeometry(.045, .05, .12, 10), '#f07aa5', [s * .11, -.2, z]);
      }
      peca(g, caixa(.02, .012, .12), '#8a2f52', [0, .19, .12]); peca(g, new THREE.CylinderGeometry(.06, .06, .016, 20).rotateZ(Math.PI / 2), '#ffc637', [0, .235, .12], [], 100);
      peca(g, new THREE.TorusGeometry(.045, .013, 8, 16, 5), '#f07aa5', [0, .06, .32], [0, 1, 0]);
      cabo(g, '#c94f7c', .12); luneta(g, '#8a2f52', .32, 1.1);
    }
  },
  {
    id: 'ima', nome: 'Imã Danado', preco: 45000, texto: 'O alvo é que vem até você.',
    poder: 'ima', poderTexto: 'Puxa o tiro para mais perto do centro.',
    mira: 9, firmeza: 9, precisao: 9, velocidade: 9, municao: '#d8e2ea', fundo: '#39507a', retic: '#ff6a5a',
    montar(g) {
      peca(g, new THREE.TorusGeometry(.17, .065, 14, 26, Math.PI).rotateX(-Math.PI / 2).rotateY(Math.PI), '#e2391f', [0, 0, 0], [], 90);
      for (const x of [-.17, .17]) { peca(g, tubo(.065, .065, .28), '#e2391f', [x, 0, -.14], [], 90); peca(g, tubo(.066, .066, .15), '#d8e2ea', [x, 0, -.35], [], 110); }
      for (let i = 0; i < 3; i++) peca(g, new THREE.TorusGeometry(.1, .012, 8, 20), '#8fe3ea', [0, 0, -.2 - i * .1], [], 100);
      peca(g, bola(.075), '#ffc637', [0, 0, -.06], [], 110); peca(g, tubo(.05, .07, .34), '#39405a', [0, 0, .3], [], 80); peca(g, bola(.09), '#17798a', [0, 0, .47], [], 90);
      cabo(g, '#39405a', .32); luneta(g, '#17798a', .27, 1.15);
    }
  }
];

ARMAS.sort((a, b) => a.preco - b.preco);

function criarArma(a) { const g = new THREE.Group(); a.montar(g); return g; }

// Converte notas de 1 a 10 em física. Ângulos em radianos, tempo em segundos.
function fisica(a) {
  const f = (min, max, n) => min + (max - min) * (n - 1) / 9;
  return { zoom: f(2, 8, a.mira), balanco: f(.072, .02, a.firmeza), ritmo: f(1.6, 1, a.firmeza), desvio: f(.008, .0004, a.precisao), recarga: f(1.8, .35, a.velocidade) };
}
