// Barão Milhão: chefão do fim de cada mapa. Os pontos fracos e a pipoca têm o mesmo formato dos alvos comuns,
// então mira, vento, meteoros e poderes das armas funcionam igual.
const CHEFE = 'Barão Milhão';

function criarChefe(mundo, vida, forca) {
  const { cena, mapa } = mundo, Z = -24, [cor] = mapa.barraca;
  const raiz = new THREE.Group(), corpo = new THREE.Group(), tronco = new THREE.Group(), milho = new THREE.Group();
  raiz.position.set(0, 0, Z); cena.add(raiz); raiz.add(corpo); corpo.add(tronco); tronco.add(milho);
  const luz = mapa.luz.brilhoAlvo ? .22 : 0, pele = fosco('#ffcf3a', { emissive: '#ffcf3a', emissiveIntensity: luz }), escuro = '#3a1d2e';

  // Balde de pipoca com rodas
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; peca(tronco, new THREE.CylinderGeometry(2.5, 1.9, 3, 3, 1, false, a, Math.PI / 8), fosco(i % 2 ? '#e2391f' : '#fff4d9', { emissive: i % 2 ? '#e2391f' : '#fff4d9', emissiveIntensity: luz, side: THREE.DoubleSide }), [0, 1.9, -2.4]); }
  for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9; peca(tronco, new THREE.IcosahedronGeometry(.52, 0), i % 3 ? '#fff6d6' : '#ffd873', [Math.sin(a) * 2.15, 3.4 + (i % 2) * .2, -2.4 + Math.cos(a) * 2.15], [i, i, 0]); }
  for (const s of [-1, 1]) { peca(corpo, new THREE.CylinderGeometry(.75, .75, .35, 20).rotateZ(Math.PI / 2), escuro, [s * 2.1, .75, -1.7]); peca(corpo, new THREE.CylinderGeometry(.3, .3, .4, 14).rotateZ(Math.PI / 2), '#ffc637', [s * 2.12, .75, -1.7]); }

  // Espiga: grãos em uma única malha
  peca(milho, bola(1.7, 24), fosco('#e09a1c'), [0, 5.4, -2.4]).scale.set(1, 1.65, 1);
  const graos = new THREE.InstancedMesh(bola(.27, 7), pele, 240), o = new THREE.Object3D(); let n = 0;
  for (let j = 0; j < 15; j++) for (let i = 0; i < 16; i++) { const h = -.93 + j * .133, r = Math.sqrt(1 - h * h) * 1.72, a = (i + j % 2 / 2) * Math.PI / 8; o.position.set(Math.sin(a) * r, 5.4 + h * 2.8, -2.4 + Math.cos(a) * r); o.scale.setScalar(.55 + r * .32); o.updateMatrix(); graos.setMatrixAt(n++, o.matrix); }
  milho.add(graos);
  for (let i = 0; i < 7; i++) { const a = Math.PI * .5 + i * Math.PI / 6; peca(milho, new THREE.ConeGeometry(.75, 3.4, 5).scale(1, 1, .3), i % 2 ? '#3f8f3a' : '#58a84a', [Math.sin(a) * 1.75, 4.6, -2.4 + Math.cos(a) * 1.75], [0, a, 0]); }

  // Rosto
  const olhos = [];
  for (const s of [-1, 1]) {
    peca(milho, bola(.42, 16), '#ffffff', [s * .62, 6.35, -.98]); olhos.push(peca(milho, bola(.19, 12), escuro, [s * .55, 6.3, -.6]));
    peca(milho, caixa(.95, .2, .2), escuro, [s * .64, 6.88, -.75], [0, 0, s * .38]);
    const b = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 5.5, -.42), new THREE.Vector3(s * .9, 5.1, -.4), new THREE.Vector3(s * 1.45, 5.95, -.75)); peca(milho, new THREE.TubeGeometry(b, 14, .15, 8), '#7a3b1e');
  }
  peca(milho, anel(.52, .07), '#ffc637', [.62, 6.35, -.7], [], 110);
  peca(milho, new THREE.CylinderGeometry(1.75, 1.75, .18, 28), cor, [0, 7.65, -2.4]); peca(milho, new THREE.CylinderGeometry(1.25, 1.1, 1.9, 28), cor, [0, 8.6, -2.4]); peca(milho, new THREE.CylinderGeometry(1.17, 1.14, .4, 28), '#ffc637', [0, 7.95, -2.4]);

  // Braços e luvas
  const luvas = [-1, 1].map(s => {
    const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(s * 1.5, 5, -2.2), new THREE.Vector3(s * 3.4, 3.4, -2), new THREE.Vector3(s * 3.5, 4.7, -.9)); peca(tronco, new THREE.TubeGeometry(c, 14, .24, 8), '#3f8f3a');
    const g = new THREE.Group(); g.position.set(s * 3.5, 4.9, -.75); peca(g, bola(.85, 18), '#ffffff').scale.z = .7; for (let k = -1; k <= 1; k++) peca(g, bola(.3, 10), '#ffffff', [k * .5, .8, 0]); peca(g, bola(.3, 10), '#ffffff', [-s * .85, 0, 0]); tronco.add(g); return g;
  });

  const sombra = peca(raiz, new THREE.CircleGeometry(3.6, 32).rotateX(-Math.PI / 2), fosco(mapa.mancha, { transparent: true, opacity: .6 }), [0, .06, -2.2]); sombra.scale.z = .6;

  // Ponto fraco: um alvo que troca de lugar
  const RAIO = 1.15, LUGARES = [[0, 2.1], [-3.5, 4.9], [3.5, 4.9], [0, 8.6]];
  const face = fosco('#ffffff', { map: texAlvo, emissive: '#ffffff', emissiveMap: texAlvo, emissiveIntensity: .3 });
  const placa = new THREE.Group(); raiz.add(placa);
  peca(placa, new THREE.CylinderGeometry(RAIO * 1.1, RAIO * 1.1, .16, 40).rotateX(Math.PI / 2), '#ffc637', [0, 0, -.06], [], 90);
  const f = new THREE.Mesh(new THREE.CircleGeometry(RAIO, 44), face); f.position.z = .08; placa.add(f);
  const pedras = Array.from({ length: mapa.meteoros || 0 }, () => peca(raiz, new THREE.DodecahedronGeometry(RAIO * .45, 1), fosco('#9a7f9f', { flatShading: true })));
  const fraco = { raio: RAIO, m: 24, i: 2, valor: 30, grupo: raiz, placa, pedras, y: 0, dx: 0, dy: 2.1, escala: 1, balanca: 0, marcas: [], centro: new THREE.Vector3(0, 2.1, Z) };

  // Pipoca gigante que voa até o jogador
  const pip = new THREE.Group(), miolo = new THREE.Group(); pip.add(miolo); pip.visible = false; cena.add(pip);
  for (let i = 0; i < 8; i++) { const a = i * 2.4, h = 1 - i / 3.5, r = Math.sqrt(Math.max(0, 1 - h * h)); peca(miolo, new THREE.IcosahedronGeometry(.42, 1), fosco(i % 3 ? '#fff6d6' : '#ffd873', { emissive: '#8a6a3a', flatShading: true }), [Math.cos(a) * r * .42, h * .42, Math.sin(a) * r * .42]); }
  peca(pip, anel(.8, .055), new THREE.MeshBasicMaterial({ color: '#e2391f' }));
  const pipoca = { raio: .8, m: 24, i: 0, valor: 30, grupo: pip, placa: pip, pedras: [], y: 0, dx: 0, dy: 0, escala: 1, balanca: 0, marcas: [], centro: new THREE.Vector3(), semMarca: true };

  // Limpa a frente: esconde alvos comuns e enfeites no caminho
  const escondidos = cena.children.filter(c => c !== raiz && c !== pip && c.visible && (mundo.alvos.some(a => a.grupo === c) || c.position.z < -4 && c.position.z > -31 && Math.abs(c.position.x) < 7.5));
  escondidos.forEach(c => { c.visible = false; });

  const ini = new THREE.Vector3(), chegada = new THREE.Vector3(0, 1.55, -1.3);
  const e = {
    vida, max: vida, vidas: 3, morto: 0, voo: -1, fraco, pipoca,
    get etapa() { return e.vida > e.max * 2 / 3 ? 0 : e.vida > e.max / 3 ? 1 : 2; },
    get alvo() { return e.voo >= 0 ? pipoca : fraco; }
  };
  let relogio = 5.5, prepara = 0, lugar = 0, troca = 6, tranco = 0, fase = 0, raiva = 0, durVoo = 4, seguidas = 0;
  const mudar = () => { if (e.etapa) { lugar = (lugar + 1 + Math.floor(Math.random() * 3)) % 4; } troca = 7 - e.etapa * 1.5; };

  // Devolve 'preparou', 'lancou' ou 'atingiu' quando algo acontece
  e.atualizar = (dt, t, lutando) => {
    let evento = null; fase += dt * forca; tranco *= Math.exp(-dt * 5); raiva += (e.etapa / 2 - raiva) * Math.min(1, dt * 2);
    const m = mapa.mover ? mapa.mover(fase, 1.25) : { dx: 0, dy: 0, giro: 0, escala: 1 }, extra = e.etapa === 2 ? 1.1 * Math.sin(fase * 1.1) : 0;
    const x = m.dx + extra, y = mapa.voa ? m.dy + 1.1 : m.dy * .5;
    if (e.morto) {
      e.morto += dt; corpo.rotation.z = Math.min(1.45, e.morto ** 2 * .9); corpo.position.y -= dt * 1.2; placa.visible = false; pedras.forEach(p => { p.visible = false; });
    } else {
      corpo.position.set(x, y, 0); sombra.position.x = x;
      tronco.scale.y = 1 + Math.sin(t * 4) * .012 - prepara * .09; tronco.rotation.x = -tranco * .13 + prepara * .12; milho.rotation.z = Math.sin(t * 2.2) * .02;
      luvas.forEach((g, i) => { g.rotation.z = Math.sin(t * 5 + i * 3) * .12; });
      pele.color.setRGB(1, .81 - raiva * .36, .23 - raiva * .08); pele.emissive.copy(pele.color); pele.emissiveIntensity = luz + tranco * .5;
      const [lx, ly] = LUGARES[lugar], q = Math.min(1, dt * 7);
      e.lx = (e.lx ?? lx) + (lx - (e.lx ?? lx)) * q; e.ly = (e.ly ?? ly) + (ly - (e.ly ?? ly)) * q;
      fraco.dx = x + e.lx; fraco.dy = y + e.ly; fraco.escala = m.escala; fraco.centro.set(e.lx, e.ly + (mapa.voa ? 1.1 : 0), Z);
      placa.position.set(fraco.dx, fraco.dy, 0); placa.scale.setScalar(Math.max(.001, m.escala)); fraco.balanca *= Math.exp(-dt * 3.5); placa.rotation.x = Math.sin(t * 17) * fraco.balanca;
      pedras.forEach((p, i) => { const r = mapa.meteoro(fase, i, RAIO); p.position.set(e.lx + r.x, fraco.centro.y + r.y, 1.2); p.rotation.set(fase, fase * .7, i); });
      olhos.forEach((g, i) => { g.position.x = (i ? .55 : -.55) + Math.sin(t * .9) * .08; });
    }
    if (!lutando || e.morto) return null;

    if (e.voo >= 0) {
      e.voo += dt / durVoo; const k = Math.min(1, e.voo);
      pip.position.lerpVectors(ini, chegada, k); pip.position.y += Math.sin(k * Math.PI) * 1.1; pip.lookAt(OLHO); miolo.rotation.set(t * 3, t * 2, 0);
      pipoca.centro.copy(pip.position); pipoca.m = Math.max(1.3, pip.position.distanceTo(OLHO));
      if (k === 1) { e.pararPipoca(); evento = 'atingiu'; }
    } else if (prepara > 0) {
      prepara += dt * 1.25;
      if (prepara >= 1) { prepara = 0; durVoo = 3.7 - forca * .6 - e.etapa * .3; ini.set((Math.random() - .5) * 6 + corpo.position.x, 6.5, Z + 1.5); pip.position.copy(ini); pipoca.centro.copy(ini); pipoca.m = 24; pip.visible = true; e.voo = 0; evento = 'lancou'; }
    } else {
      if ((troca -= dt) <= 0) mudar();
      if ((relogio -= dt) <= 0) { prepara = .01; relogio = 7 - e.etapa; if (e.etapa === 2 && !seguidas) { seguidas = 1; relogio = .7; } else seguidas = 0; evento = 'preparou'; }
    }
    return evento;
  };
  e.pararPipoca = () => { e.voo = -1; pip.visible = false; };
  e.ferir = x => { const antes = e.etapa; e.vida = Math.max(0, e.vida - x); tranco = 1; if (!e.vida) { e.morto = .001; e.pararPipoca(); } else if (antes !== e.etapa || x >= 3) mudar(); return e.etapa !== antes; };
  e.remover = () => { cena.remove(raiz, pip); for (const g of [raiz, pip]) g.traverse(c => c.geometry?.dispose()); escondidos.forEach(c => { c.visible = true; }); };
  e.atualizar(0, 0, false);
  return e;
}
