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
  }
];

function criarArma(a) { const g = new THREE.Group(); a.montar(g); return g; }

// Converte notas de 1 a 10 em física. Ângulos em radianos, tempo em segundos.
function fisica(a) {
  const f = (min, max, n) => min + (max - min) * (n - 1) / 9;
  return { zoom: f(2, 8, a.mira), balanco: f(.072, .02, a.firmeza), ritmo: f(1.6, 1, a.firmeza), desvio: f(.008, .0004, a.precisao), recarga: f(1.8, .35, a.velocidade) };
}
