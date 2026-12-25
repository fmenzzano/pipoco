// Mapas: cores, cenário, mecânica e fases.
// Fase: [modo, distâncias, recurso, metas de 1, 2 e 3 estrelas, força da mecânica]
//   tiros    = some pontos com N tiros         relogio = some pontos em N segundos
//   moscas   = acerte o centro com N tiros     percurso = o alvo muda a cada tiro
//   semerrar = o alvo encolhe, errou acabou     chefe   = vida do Barão no recurso; estrelas = vidas que sobram
function pernas(corpo, placa, d, y) {
  for (const s of [-1, 1]) peca(corpo, caixa(.13 * d.raio, y * 1.5, .1), '#5f3320', [s * d.raio * .62, y * .7, -.22], [-.09, 0, s * .16]);
}
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const MAPAS = [
  {
    id: 'trigal', nome: 'Trigal da Feira', mecanica: 'Alvos parados. Só você, a mira e o tempo certo.', estrelas: 0, premio: 1,
    ceu: ['#ffdb9e', '#6bc7c7', '#1f879e'], nevoa: '#ffdca0', chao: '#eeb23c', mancha: '#c77f35', barraca: ['#e2391f', '#fff4d9', '#a55f33'],
    luz: { cima: '#fff1d0', baixo: '#c98a4a', ambiente: .72, sol: '#fff0cf', forca: .62 },
    altura: r => r + .75, suporte: pernas,
    fases: [
      ['tiros', [0], 6, [10, 16, 23], 1], ['tiros', [1], 6, [9, 14, 20], 1], ['relogio', [1], 25, [10, 18, 26], 1],
      ['moscas', [0], 8, [1, 3, 5], 1], ['percurso', [0, 1, 2, 3], 8, [8, 14, 20], 1], ['semerrar', [2], 0, [3, 6, 10], 1],
      ['chefe', [1], 24, [1, 2, 3], 0.9]
    ],
    montar({ cena, sorte, livre, espalhar, tufos, nuvens, morros, anim }) {
      tufos(1500, new THREE.ConeGeometry(.16, .8, 4), ['#f7c64d', '#e09a2b', '#ffd873'], .3);
      espalhar(26, 16, 146, 1.5, 4, (x, z, i) => {
        const g = new THREE.Group(), c = ['#2f7f5b', '#3f9a62', '#d9622b'][i % 3];
        peca(g, new THREE.CylinderGeometry(.18, .3, 2, 8), '#6b3a24', [0, 1, 0]);
        for (const [X, Y, Z, r] of [[0, 3, 0, 1.4], [.9, 2.5, .2, .95], [-.85, 2.6, .1, 1]]) peca(g, new THREE.IcosahedronGeometry(r, 1), c, [X, Y, Z]);
        g.position.set(x, 0, z); g.scale.setScalar(1 + sorte() * .9); cena.add(g);
      });
      for (const [x, z] of [[-6.5, -12], [7.5, -17], [-10, -24], [9, -31], [-9, -45]]) if (livre(x, z, .8)) peca(cena, new THREE.CylinderGeometry(.9, .9, 1.3, 20).rotateZ(Math.PI / 2), '#d98f28', [x, .9, z], [0, x, 0]);
      morros([[-150, -230, 95, '#c98b5e'], [40, -270, 120, '#b98a72'], [190, -240, 100, '#c98b5e'], [-60, -190, 48, '#8fa36a'], [95, -185, 55, '#a3a860']]);
      const moinho = new THREE.Group(), pas = new THREE.Group();
      peca(moinho, new THREE.CylinderGeometry(2, 3.2, 12, 10), '#fff4d9', [0, 6, 0]); peca(moinho, new THREE.ConeGeometry(2.7, 3, 10), '#e2391f', [0, 13.4, 0]);
      for (let i = 0; i < 4; i++) { const b = new THREE.Group(); b.rotation.z = i * Math.PI / 2; peca(b, caixa(.2, 7, .15), '#5f3320', [0, 3.5, 0]); peca(b, caixa(1.3, 5, .08), '#fff4d9', [.7, 4, 0]); pas.add(b); }
      pas.position.set(0, 11.5, 2.7); moinho.add(pas); moinho.position.set(26, 0, -118); moinho.rotation.y = -.2; cena.add(moinho);
      const baloes = [[-30, 34, -130, 7, '#e2391f'], [22, 48, -170, 8, '#17798a']].map(([x, y, z, r, c]) => {
        const g = new THREE.Group();
        for (let k = 0; k < 10; k++) peca(g, new THREE.SphereGeometry(r, 5, 18, k * Math.PI / 5, Math.PI / 5), k % 2 ? c : '#fff4d9').scale.y = 1.12;
        peca(g, caixa(r * .32, r * .26, r * .32), '#7a4526', [0, -r * 1.6, 0]); g.position.set(x, y, z); cena.add(g); return g;
      });
      nuvens(7, '#fff7e6', '#6b5a4a');
      anim.push((t, dt) => { pas.rotation.z -= dt * .5; baloes.forEach((b, i) => { b.position.y = [34, 48][i] + Math.sin(t * .4 + i * 2) * 1.5; }); });
    }
  },
  {
    id: 'baia', nome: 'Baía do Balanço', mecanica: 'Os alvos deslizam na maré. Atire onde eles vão cruzar a mira.', estrelas: 6, premio: 1.2,
    ceu: ['#fff0c4', '#7fd6e0', '#2b9fd0'], nevoa: '#d9f0df', chao: '#1c9db3', mancha: '#0f7f97', manchaOpaca: .7, barraca: ['#1779b0', '#ffffff', '#c98f56'],
    luz: { cima: '#ffffff', baixo: '#5fb7bf', ambiente: .75, sol: '#fff6dc', forca: .55 },
    altura: r => r + .85, alcance: .5, balanco: .8,
    mover: (f, r) => ({ dx: r * 1.05 * Math.sin(f * .9), dy: r * .16 * Math.sin(f * 1.7), giro: .13 * Math.sin(f * 1.3), escala: 1 }),
    suporte(corpo, placa, d, y) {
      peca(corpo, new THREE.CylinderGeometry(d.raio * .95, d.raio * .75, .5, 24), '#f07a2b', [0, .1, -.3]); peca(corpo, new THREE.CylinderGeometry(d.raio * .96, d.raio * .92, .16, 24), '#fff4d9', [0, .2, -.3]);
      peca(corpo, new THREE.CylinderGeometry(.07 * d.raio, .09 * d.raio, y, 10), '#fff4d9', [0, y / 2, -.25]);
    },
    fases: [
      ['tiros', [0], 7, [9, 15, 22], .8], ['tiros', [1], 7, [8, 14, 20], .9], ['relogio', [0], 25, [10, 18, 26], 1.1],
      ['percurso', [0, 1, 2], 8, [8, 14, 20], 1], ['moscas', [1], 10, [1, 2, 4], .9], ['semerrar', [1], 0, [3, 6, 9], 1],
      ['chefe', [1], 30, [1, 2, 3], 1]
    ],
    montar({ cena, sorte, espalhar, tufos, nuvens, anim }) {
      const espuma = tufos(420, new THREE.CylinderGeometry(.55, .55, .03, 10).scale(1.6, 1, .22), ['#7fdbe0', '#c9f3ee', '#4fbccb'], .03);
      const ilha = (x, z, r) => {
        const g = new THREE.Group(); peca(g, bola(r, 22), '#f4d48c').scale.y = .28; peca(g, bola(r * .7, 18), '#58a85c', [0, r * .09, 0]).scale.y = .32;
        for (let i = 0; i < 3; i++) {
          const p = new THREE.Group(), h = r * (.8 + i * .16);
          const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(h * .05, h * .6, 0), new THREE.Vector3(h * .3, h, 0));
          peca(p, new THREE.TubeGeometry(c, 8, r * .035, 7), '#8a5a32');
          for (let k = 0; k < 7; k++) { const f = new THREE.Group(); f.position.set(h * .3, h, 0); f.rotation.y = k * .9; peca(f, new THREE.ConeGeometry(r * .09, r * .55, 4).rotateX(Math.PI / 2).scale(1, .25, 1), k % 2 ? '#2f8f55' : '#46b066', [0, -r * .05, r * .26], [.45, 0, 0]); p.add(f); }
          p.position.set((i - 1) * r * .3, r * .2, (i % 2) * r * .2); p.rotation.y = i * 2.3; g.add(p);
        }
        g.position.set(x, 0, z); cena.add(g);
      };
      [[-26, -48, 6], [30, -66, 8], [-52, -110, 12], [62, -135, 15], [-120, -210, 30], [16, -190, 14]].forEach(a => ilha(...a));
      const farol = new THREE.Group();
      for (let i = 0; i < 5; i++) peca(farol, new THREE.CylinderGeometry(1.9 - i * .2, 2.1 - i * .2, 3.2, 16), i % 2 ? '#fff4d9' : '#e2391f', [0, 3 + i * 3.2, 0]);
      peca(farol, new THREE.CylinderGeometry(.9, .9, 1.6, 12), mat('#ffe58a', 100), [0, 18.4, 0]); peca(farol, new THREE.ConeGeometry(1.5, 1.6, 14), '#e2391f', [0, 20, 0]); peca(farol, bola(5), '#a88a78').scale.y = .5;
      farol.position.set(24, 0, -105); cena.add(farol);
      const barcos = [[-16, -72, '#ffc637'], [20, -45, '#fff4d9'], [-45, -150, '#f07a2b'], [40, -160, '#fff4d9']].map(([x, z, c], i) => {
        const g = new THREE.Group(), v = new THREE.Shape(); v.moveTo(0, 0); v.lineTo(0, 5); v.quadraticCurveTo(2.6, 2.4, 2.6, 0);
        peca(g, bola(1.6), i % 2 ? '#1b5f86' : '#a82413', [0, .1, 0]).scale.set(1.7, .45, .7); peca(g, new THREE.CylinderGeometry(.07, .07, 6, 8), '#7a4526', [0, 3.2, 0]);
        peca(g, new THREE.ShapeGeometry(v), new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }), [.15, 1.1, 0]);
        g.position.set(x, 0, z); g.traverse(o => { o.userData.semSombra = true; }); cena.add(g); return g;
      });
      nuvens(6, '#ffffff', '#5f7580');
      anim.push(t => { espuma.position.x = Math.sin(t * .35) * .8; barcos.forEach((b, i) => { b.rotation.z = Math.sin(t * .9 + i) * .07; b.position.y = Math.sin(t * 1.2 + i * 2) * .15; }); });
    }
  },
  {
    id: 'canion', nome: 'Cânion do Assopro', mecanica: 'O vento empurra o tiro e muda a cada disparo. Mire contra a seta.', estrelas: 15, premio: 1.5,
    ceu: ['#ffe2a6', '#ff9f68', '#c4476a'], nevoa: '#ffc58a', chao: '#e08a4a', mancha: '#b85a34', barraca: ['#7a2f5a', '#ffd98f', '#8a4a2c'],
    luz: { cima: '#ffe6c4', baixo: '#b0563a', ambiente: .7, sol: '#ffe0b0', forca: .6 },
    altura: r => r + .75, suporte: pernas, vento: true, formaY: .1,
    fases: [
      ['tiros', [1], 7, [8, 14, 21], .7], ['tiros', [2], 7, [8, 13, 19], .9], ['relogio', [1], 25, [10, 17, 25], 1],
      ['moscas', [1], 10, [1, 3, 5], 1], ['percurso', [1, 2, 3, 4], 9, [8, 14, 20], 1], ['semerrar', [2], 0, [3, 5, 8], 1.1],
      ['chefe', [1], 38, [1, 2, 3], 1.05]
    ],
    montar({ cena, sorte, espalhar, tufos, nuvens, anim }) {
      tufos(380, new THREE.DodecahedronGeometry(.16, 0), ['#c26a3a', '#f0a562', '#a84e30'], .05);
      const mesa = (x, z, r, h) => {
        const g = new THREE.Group(), cs = ['#a8432f', '#cf6238', '#e88a4c', '#b94f35', '#d97440'];
        cs.forEach((c, i) => peca(g, new THREE.CylinderGeometry(r * (1 - i * .07), r * (1.05 - i * .07), h / 5 + .1, 9), c, [0, h * (i + .5) / 5, 0], [0, i * .3, 0]));
        g.position.set(x, 0, z); cena.add(g);
      };
      [[-34, -70, 9, 24], [38, -88, 12, 32], [-60, -135, 20, 44], [74, -165, 24, 52], [-18, -210, 18, 36], [24, -230, 22, 46], [-130, -220, 40, 60]].forEach(a => mesa(...a));
      espalhar(24, 12, 120, .8, 1.6, (x, z, i) => {
        const g = new THREE.Group(), c = i % 2 ? '#3f8f5a' : '#2f7a55';
        peca(g, new THREE.CylinderGeometry(.3, .34, 2.6, 10), c, [0, 1.3, 0]); peca(g, bola(.3), c, [0, 2.6, 0]);
        for (const s of [-1, 1]) { const h = 1.2 + (s > 0) * .5; peca(g, new THREE.CylinderGeometry(.17, .17, .7, 8).rotateZ(Math.PI / 2), c, [s * .5, h, 0]); peca(g, new THREE.CylinderGeometry(.17, .17, .9, 8), c, [s * .8, h + .4, 0]); peca(g, bola(.17), c, [s * .8, h + .85, 0]); }
        if (i % 3 === 0) peca(g, bola(.16), '#ff6f8f', [0, 2.95, 0]);
        g.position.set(x, 0, z); g.rotation.y = sorte() - .5; g.scale.setScalar(.8 + sorte() * .7); cena.add(g);
      });
      peca(cena, new THREE.CircleGeometry(26, 40), new THREE.MeshBasicMaterial({ color: '#fff0b8', fog: false }), [-40, 62, -420]).userData.semSombra = true;
      const bolas = [-14, -28, -48, -75].map((z, i) => { const b = peca(cena, new THREE.IcosahedronGeometry(.55 + i * .16, 1), new THREE.MeshBasicMaterial({ color: '#8a5a2c', wireframe: true }), [i * 7 - 10, .6, z]); b.userData.semSombra = true; return b; });
      const po = Array.from({ length: 16 }, (_, i) => { const p = peca(cena, caixa(1.1 + i % 3 * .5, .025, .02), new THREE.MeshBasicMaterial({ color: '#fff0cf', transparent: true, opacity: .6 }), [sorte() * 40 - 20, .7 + sorte() * 5, -9 - sorte() * 26]); p.userData.semSombra = true; return p; });
      const biruta = new THREE.Group(), manga = new THREE.Group(); peca(biruta, new THREE.CylinderGeometry(.06, .08, 4, 8), '#fff4d9', [0, 2, 0]);
      for (let i = 0; i < 4; i++) peca(manga, new THREE.CylinderGeometry(.28 - i * .045, .32 - i * .045, .5, 12, 1, true).rotateZ(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: i % 2 ? '#fff4d9' : '#e2391f', side: THREE.DoubleSide }), [.3 + i * .5, 0, 0]);
      manga.position.y = 3.9; manga.traverse(o => { o.userData.semSombra = true; }); biruta.add(manga); biruta.position.set(.4, 0, -15); cena.add(biruta);
      nuvens(4, '#ffd9b0', '#7a4a4a');
      let v = 0;
      anim.push((t, dt, vento) => {
        v += (vento - v) * Math.min(1, dt * 4);
        const forte = Math.abs(v); manga.rotation.y = v < 0 ? Math.PI : 0; manga.rotation.z = (forte - 1) * 1.2 + Math.sin(t * 9) * .06 * forte;
        bolas.forEach(b => { b.position.x += v * dt * 7; b.rotation.z -= v * dt * 9; b.position.y = .6 + Math.abs(Math.sin(t * 3 + b.position.z)) * .5 * forte; if (Math.abs(b.position.x) > 26) b.position.x = -Math.sign(b.position.x) * 26; });
        po.forEach((p, i) => { p.position.x += v * dt * (13 + i % 4 * 3); p.material.opacity = .65 * forte; if (Math.abs(p.position.x) > 22) p.position.x = -Math.sign(p.position.x) * 22; });
      });
    }
  },
  {
    id: 'susto', nome: 'Parque do Susto', mecanica: 'Fantasmas somem com o alvo e voltam em outro lugar. Seja rápido.', estrelas: 26, premio: 1.8,
    ceu: ['#c86a8a', '#5a3a86', '#231a4a'], nevoa: '#6a4585', chao: '#4a3d73', mancha: '#2c2350', manchaOpaca: .55, barraca: ['#f07a2b', '#3a2a5c', '#5a3a4a'],
    luz: { cima: '#c9b6ff', baixo: '#4a3a6a', ambiente: .72, sol: '#ffd9e8', forca: .4, brilhoAlvo: .35 },
    altura: r => r * 1.25 + .75, placaY: -1.32, alcance: .4, balanco: .8,
    mover(f, r) { const n = Math.floor(f / 3.4), u = f / 3.4 - n; return { dx: r * 1.1 * Math.sin(n * 2.4 + 1), dy: r * .3 * Math.sin(n * 1.7) + r * .06 * Math.sin(f * 2), giro: .06 * Math.sin(f * 1.4), escala: suave(0, .1, u) * (1 - suave(.68, .8, u)) }; },
    suporte(corpo, placa, d) {
      const r = d.raio, m = fosco('#f3efff', { emissive: '#6a5f9a' });
      peca(placa, bola(r * 1.25, 24), m, [0, r * .32, -r * .75]).scale.z = .5;
      for (let i = -2; i <= 2; i++) peca(placa, new THREE.ConeGeometry(r * .3, r * .9, 10), m, [i * r * .48, -r * 1.05, -r * .75], [Math.PI, 0, 0]);
      for (const s of [-1, 1]) { peca(placa, bola(r * .2, 12), m, [s * r * 1.07, -r * .1, .05]); peca(placa, bola(r * .1, 10), '#231a4a', [s * r * .3, r * 1.24, -r * .42]); }
    },
    fases: [
      ['tiros', [0], 8, [9, 15, 21], .9], ['relogio', [1], 30, [7, 12, 18], 1], ['tiros', [2], 8, [8, 13, 19], 1],
      ['moscas', [1], 10, [1, 2, 4], 1], ['percurso', [0, 1, 2, 3], 10, [9, 15, 22], 1.1], ['semerrar', [1], 0, [2, 5, 8], 1.1],
      ['chefe', [1], 34, [1, 2, 3], 1.1]
    ],
    montar({ cena, sorte, espalhar, tufos, estrelas, morros, anim }) {
      estrelas(260);
      const lua = peca(cena, new THREE.CircleGeometry(30, 40), new THREE.MeshBasicMaterial({ color: '#fff0c4', fog: false }), [70, 130, -440]); lua.userData.semSombra = true;
      tufos(500, new THREE.ConeGeometry(.12, .55, 4), ['#5f4d94', '#3a3063', '#7a5aa0'], .2);
      morros([[-140, -230, 90, '#4a3570'], [60, -260, 110, '#553d7c'], [200, -240, 90, '#4a3570']]);
      espalhar(18, 14, 120, .9, 3, (x, z) => {
        const g = new THREE.Group(), c = '#2a1c3c'; peca(g, new THREE.CylinderGeometry(.14, .34, 3.4, 7), c, [0, 1.7, 0], [0, 0, .08]);
        for (let i = 0; i < 6; i++) { const b = new THREE.Group(); b.position.y = 1.7 + i * .3; b.rotation.set(0, i * 2.2, 0); peca(b, new THREE.CylinderGeometry(.03, .1, 1.7, 5), c, [.55, .5, 0], [0, 0, -.85]); g.add(b); }
        g.position.set(x, 0, z); g.scale.setScalar(1 + sorte() * .8); cena.add(g);
      });
      espalhar(20, 8, 75, .6, 1, (x, z, i) => {
        const g = new THREE.Group();
        if (i % 2) { peca(g, caixa(.8, .9, .2), '#9a8fb8', [0, .4, 0]); peca(g, new THREE.CylinderGeometry(.4, .4, .2, 18).rotateX(Math.PI / 2), '#9a8fb8', [0, .85, 0]); g.rotation.z = (sorte() - .5) * .25; }
        else { for (let k = 0; k < 6; k++) peca(g, bola(.32, 12), '#f07a2b', [Math.sin(k * 1.05) * .2, .3, Math.cos(k * 1.05) * .2]); peca(g, new THREE.CylinderGeometry(.05, .08, .25, 6), '#4aa85a', [0, .68, 0]); for (const s of [-1, 1]) peca(g, new THREE.CircleGeometry(.1, 3), new THREE.MeshBasicMaterial({ color: '#ffe58a' }), [s * .17, .38, .525], [0, 0, .5]); }
        g.position.set(x, 0, z); cena.add(g);
      });
      const roda = new THREE.Group(), giro = new THREE.Group(), luz = c => new THREE.MeshBasicMaterial({ color: c });
      for (const z of [-.8, .8]) peca(giro, new THREE.TorusGeometry(11, .18, 6, 40), luz('#ff9ec0'), [0, 0, z]);
      const cabines = []; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; peca(giro, caixa(.14, 22, .14), '#8f6fc0', [0, 0, 0], [0, 0, a]); const c = peca(giro, caixa(1.7, 1.6, 1.5), luz(['#ffc637', '#f07a2b', '#8fe3ea'][i % 3]), [Math.sin(a) * 11, Math.cos(a) * 11, 0]); cabines.push(c); }
      giro.position.y = 14; roda.add(giro); for (const s of [-1, 1]) peca(roda, caixa(.5, 16, .5), '#5a3f86', [s * 3.4, 7, 0], [0, 0, s * .45]);
      roda.position.set(27, 0, -100); cena.add(roda);
      const morcegos = Array.from({ length: 6 }, (_, i) => { const g = new THREE.Group(); for (const s of [-1, 1]) { const w = new THREE.Group(); peca(w, new THREE.CircleGeometry(.7, 3), new THREE.MeshBasicMaterial({ color: '#1c1233', side: THREE.DoubleSide }), [s * .5, 0, 0]); g.add(w); } g.traverse(o => { o.userData.semSombra = true; }); cena.add(g); return g; });
      anim.push((t, dt) => { giro.rotation.z += dt * .12; cabines.forEach(c => { c.rotation.z = -giro.rotation.z; }); morcegos.forEach((m, i) => { m.position.set(Math.sin(t * .3 + i) * 22, 11 + i * 1.7 + Math.sin(t + i), -45 - i * 7); m.children.forEach((w, k) => { w.rotation.y = (k ? 1 : -1) * Math.sin(t * 11 + i) * .9; }); }); });
    }
  },
  {
    id: 'lua', nome: 'Lua de Queijo', mecanica: 'Alvos em órbita e meteoros que bloqueiam o tiro. Ache a brecha.', estrelas: 38, premio: 2.2,
    ceu: ['#3f3a7a', '#1d1f4d', '#0e1030'], nevoa: '#4d467e', chao: '#f0c64e', mancha: '#a87a24', manchaOpaca: .45, barraca: ['#d8e2ea', '#e2564a', '#6a7088'],
    luz: { cima: '#fff6dc', baixo: '#a88a50', ambiente: .62, sol: '#ffffff', forca: .62, brilhoAlvo: .12 },
    altura: r => r * 1.9 + .7, alcance: .4, balanco: .75, voa: true, meteoros: 2,
    mover: (f, r) => ({ dx: r * .7 * Math.cos(f * .85), dy: r * .7 * Math.sin(f * .85), giro: .1 * Math.sin(f), escala: 1 }),
    meteoro: (f, i, r) => { const u = ((f * .3 + i * .5) % 1 + 1) % 1; return { x: (i ? -1 : 1) * (u * 7 - 3.5) * r, y: (i ? .55 : -.45) * r }; },
    suporte(corpo, placa, d, y) {
      const r = d.raio; peca(corpo, new THREE.CylinderGeometry(r * .5, r * .75, r * .22, 20), '#d8e2ea', [0, y - r * 1.2, -.3], [], 90); peca(corpo, bola(r * .12), '#e2564a', [0, y - r * 1.34, -.3]);
      peca(corpo, new THREE.ConeGeometry(r * .26, r * .6, 12), new THREE.MeshBasicMaterial({ color: '#8fe3ea', transparent: true, opacity: .75 }), [0, y - r * 1.6, -.3], [Math.PI, 0, 0]);
    },
    fases: [
      ['tiros', [0], 8, [8, 13, 18], .8], ['tiros', [1], 8, [8, 13, 19], .9], ['relogio', [1], 30, [8, 14, 20], 1],
      ['percurso', [0, 1, 2, 3], 10, [9, 15, 23], 1], ['moscas', [2], 12, [1, 2, 4], .9], ['semerrar', [1], 0, [2, 5, 8], 1.1],
      ['chefe', [1], 42, [1, 2, 3], 1.2]
    ],
    montar({ cena, sorte, espalhar, tufos, estrelas, anim }) {
      estrelas(420);
      tufos(260, new THREE.DodecahedronGeometry(.17, 0), ['#d9a83a', '#ffe08a', '#b9862c'], .05);
      espalhar(34, 8, 130, 1, 1.5, (x, z) => { const r = .7 + sorte() * 2.2; for (const [k, c, y] of [[1.18, '#ffdd7a', .035], [1, '#c4912f', .05], [.72, '#a87a24', .065]]) { const m = peca(cena, new THREE.CircleGeometry(r * k, 26).rotateX(-Math.PI / 2), fosco(c), [x, y, z]); m.scale.z = .8; m.userData.semSombra = true; } });
      const queijo = (x, z, e, g0) => {
        const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(5, 0); s.lineTo(0, 3);
        const g = new THREE.Group(); peca(g, new THREE.ExtrudeGeometry(s, { depth: 2.6, bevelEnabled: false }), '#ffd85e', [-2, 0, -1.3]);
        for (const [X, Y, r] of [[-1.2, .9, .38], [.2, .6, .28], [-1.3, 2, .22], [1.5, .4, .2]]) peca(g, new THREE.CircleGeometry(r, 18), '#c4912f', [X, Y, 1.31]);
        g.position.set(x, 0, z); g.scale.setScalar(e); g.rotation.y = g0; cena.add(g);
      };
      [[-9, -26, .8, .4], [14, -40, 1.3, -.4], [-24, -62, 2.2, .3], [40, -95, 4, -.3], [-62, -140, 7, .3], [24, -190, 7, -.2]].forEach(a => queijo(...a));
      const f = new THREE.Group(), p = [[0, 9], [.9, 7.6], [1.5, 5.4], [1.5, 2.6], [1, 1.2], [0, 1.2]].map(([r, y]) => new THREE.Vector2(r, y));
      peca(f, new THREE.LatheGeometry(p, 24), new THREE.MeshPhongMaterial({ color: '#f4f0ea', side: THREE.DoubleSide, shininess: 80 })); peca(f, new THREE.ConeGeometry(.95, 1.7, 20), '#e2564a', [0, 8.6, 0]);
      peca(f, new THREE.CylinderGeometry(.55, .55, .2, 20).rotateX(Math.PI / 2), '#8fe3ea', [0, 5, 1.45], [], 100); for (let i = 0; i < 3; i++) { const b = new THREE.Group(); b.rotation.y = i * 2.09; peca(b, caixa(.2, 2.4, 1.6), '#e2564a', [0, 1.3, 1.6], [.35, 0, 0]); f.add(b); }
      f.position.set(16, 0, -62); f.scale.setScalar(1.6); cena.add(f);
      const terra = new THREE.Group(), lig = c => fosco(c, { fog: false, emissive: c, emissiveIntensity: .3 });
      peca(terra, bola(26, 32), lig('#2f8fd6')); for (const [x, y, z, r] of [[-10, 9, 19, 9], [9, -4, 21, 10], [-6, -14, 18, 7], [14, 14, 14, 6]]) peca(terra, bola(r, 14), lig('#58b06a'), [x, y, z]).scale.z = .45;
      terra.position.set(-75, 125, -400); terra.traverse(o => { o.userData.semSombra = true; }); cena.add(terra);
      const disco = new THREE.Group(); peca(disco, bola(2.6, 24), '#b8a4e0', [], [], 100).scale.y = .28; peca(disco, bola(1.2, 18), '#8fe3ea', [0, .5, 0], [], 110); for (let i = 0; i < 8; i++) peca(disco, bola(.18, 8), new THREE.MeshBasicMaterial({ color: '#ffe58a' }), [Math.sin(i * .785) * 2.2, -.25, Math.cos(i * .785) * 2.2]);
      disco.traverse(o => { o.userData.semSombra = true; }); cena.add(disco);
      anim.push((t, dt) => { terra.rotation.y = Math.sin(t * .05) * .3; disco.position.set(Math.sin(t * .22) * 24, 17 + Math.sin(t * .9) * 1.5, -65); disco.rotation.y += dt; });
    }
  }
];

const MODOS = {
  tiros: { nome: 'Pontaria', explica: n => `Some pontos com ${n} tiros. Quanto mais no meio, mais pontos.` },
  relogio: { nome: 'Relógio', explica: n => `Some pontos em ${n} segundos. Tiros à vontade.` },
  moscas: { nome: 'Só mosca', explica: n => `Só vale o centro amarelo. Você tem ${n} tiros.` },
  percurso: { nome: 'Percurso', explica: n => `A distância muda a cada tiro. São ${n} tiros.` },
  semerrar: { nome: 'Sem errar', explica: () => 'O alvo encolhe a cada acerto. Errou, acabou.' },
  chefe: { nome: 'Barão Milhão', explica: () => 'Acerte o ponto fraco e derrube as pipocas que ele atira. Você tem 3 vidas.' }
};
