// Base comum dos mapas: alvos, luz, céu e barraca. O que muda de um mapa para outro está em mapas.js.
const OLHO = new THREE.Vector3(0, 1.75, 0);
const DISTANCIAS = [
  { m: 10, valor: 10, raio: 1, graus: 14 },
  { m: 20, valor: 20, raio: 1.2, graus: -11 },
  { m: 35, valor: 30, raio: 1.5, graus: 3 },
  { m: 60, valor: 50, raio: 1.6, graus: -4.5 },
  { m: 100, valor: 100, raio: 1.7, graus: -.6 }
];
// Do centro para fora: fração do raio, multiplicador e fala.
const ANEIS = [
  { r: .18, x: 5, fala: 'Na mosca!', cor: '#ffc637' },
  { r: .42, x: 3, fala: 'Quase lá!', cor: '#e2391f' },
  { r: .7, x: 2, fala: 'Boa!', cor: '#fff4d9' },
  { r: 1, x: 1, fala: 'Raspou!', cor: '#e2391f' }
];

const criarSorte = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

const texAlvo = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const x = c.getContext('2d');
  [...ANEIS].reverse().forEach(a => { x.fillStyle = a.cor; x.beginPath(); x.arc(256, 256, 256 * a.r, 0, 7); x.fill(); x.lineWidth = 5; x.strokeStyle = '#3a1d2e'; x.stroke(); });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
})();
function texturaPlaca(txt) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 112;
  const x = c.getContext('2d');
  x.fillStyle = '#3a1d2e'; x.fillRect(0, 0, 256, 112); x.fillStyle = '#fff4d9'; x.fillRect(8, 8, 240, 96);
  x.fillStyle = '#3a1d2e'; x.font = '900 72px Nunito,Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 128, 60);
  return new THREE.CanvasTexture(c);
}
const fosco = (cor, mais) => new THREE.MeshLambertMaterial({ color: cor, ...mais });

function criarMundo(mapa) {
  const cena = new THREE.Scene(), sorte = criarSorte(7), anim = [], l = mapa.luz;
  cena.fog = new THREE.Fog(mapa.nevoa, 95, 420);

  const ceu = new THREE.Mesh(new THREE.SphereGeometry(700, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: Object.fromEntries(['a', 'b', 'c'].map((k, i) => [k, { value: new THREE.Color(mapa.ceu[i]) }])),
    vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 p;uniform vec3 a,b,c;void main(){float h=normalize(p).y;gl_FragColor=vec4(mix(mix(a,b,smoothstep(0.,.22,h)),c,smoothstep(.2,.75,h)),1.);}'
  }));
  ceu.userData.semSombra = true; cena.add(ceu);

  cena.add(new THREE.HemisphereLight(l.cima, l.baixo, l.ambiente));
  const sol = new THREE.DirectionalLight(l.sol, l.forca);
  sol.position.set(-45, 60, 20); sol.target.position.set(0, 0, -50);
  sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -.0015;
  Object.assign(sol.shadow.camera, { left: -65, right: 65, top: 65, bottom: -65, near: 1, far: 220 });
  cena.add(sol, sol.target);

  const chao = new THREE.Mesh(new THREE.CircleGeometry(420, 48).rotateX(-Math.PI / 2), fosco(mapa.chao));
  chao.receiveShadow = true; chao.userData.semSombra = true; cena.add(chao);

  // grupo (fixo, virado para o jogador) > corpo (anda) > placa (balança, encolhe)
  const face = fosco('#ffffff', { map: texAlvo, emissive: '#ffffff', emissiveMap: texAlvo, emissiveIntensity: l.brilhoAlvo || 0 });
  const alvos = DISTANCIAS.map((d, i) => {
    const a = d.graus * Math.PI / 180, grupo = new THREE.Group(), corpo = new THREE.Group(), y = mapa.altura(d.raio);
    grupo.position.set(Math.sin(a) * d.m, 0, -Math.cos(a) * d.m); grupo.lookAt(0, 0, 0); grupo.add(corpo);
    const placa = new THREE.Group(); placa.position.y = y; corpo.add(placa);
    peca(placa, new THREE.CylinderGeometry(d.raio * 1.07, d.raio * 1.07, .14, 44).rotateX(Math.PI / 2), '#7a4526', [0, 0, -.06]);
    const f = new THREE.Mesh(new THREE.CircleGeometry(d.raio, 48), face); f.position.z = .08; placa.add(f);
    const t = new THREE.Mesh(new THREE.PlaneGeometry(1.15 * d.raio, .5 * d.raio), new THREE.MeshBasicMaterial({ map: texturaPlaca(d.m + ' m') }));
    t.position.y = y + d.raio * (mapa.placaY || 1.36); corpo.add(t);
    const base = new THREE.Mesh(new THREE.CircleGeometry(d.raio * 2.1, 28).rotateX(-Math.PI / 2), fosco(mapa.mancha, { transparent: true, opacity: mapa.manchaOpaca || 1 }));
    base.scale.z = .6; base.position.y = .03; base.receiveShadow = true; base.userData.semSombra = true; corpo.add(base);
    mapa.suporte(corpo, placa, d, y);
    if (mapa.mover) corpo.traverse(o => { o.userData.semSombra = true; });
    const pedras = Array.from({ length: mapa.meteoros || 0 }, () => {
      const p = peca(grupo, new THREE.DodecahedronGeometry(d.raio * .42, 1), fosco('#9a7f9f', { flatShading: true })); p.userData.semSombra = true; p.visible = false; return p;
    });
    cena.add(grupo); grupo.updateMatrixWorld(true);
    return { ...d, i, grupo, corpo, placa, pedras, y, centro: new THREE.Vector3(grupo.position.x, y, grupo.position.z), balanca: 0, marcas: [], fase: i * 1.7, ativo: 0, encolhe: 1, dx: 0, dy: 0, escala: 1 };
  });

  // Livre = não tapa a linha de tiro de nenhum alvo
  const livre = (x, z, folga) => alvos.every(a => {
    const t = Math.min(1.05, Math.max(0, (x * a.centro.x + z * a.centro.z) / (a.m * a.m)));
    return Math.hypot(x - a.centro.x * t, z - a.centro.z * t) > folga + a.raio * (1 + (mapa.alcance || 0)) * t;
  });
  const espalhar = (n, z0, z1, abre, folga, criar) => {
    for (let i = 0, t = 0; i < n && t < n * 40; t++) {
      const z = -z0 - sorte() * (z1 - z0), x = (sorte() - .5) * (24 - z * abre);
      if (livre(x, z, folga)) criar(x, z, i++);
    }
  };
  const tufos = (n, geo, tons, y = 0, z1 = 130) => {
    const m = new THREE.InstancedMesh(geo, fosco('#ffffff'), n), o = new THREE.Object3D(), cs = tons.map(c => new THREE.Color(c));
    let feitos = 0;
    espalhar(n, 5, z1, 1.1, .5, (x, z, i) => {
      const e = .7 + sorte() * .8;
      o.position.set(x, y * e, z); o.rotation.set((sorte() - .5) * .4, sorte() * 3, (sorte() - .5) * .4); o.scale.setScalar(e); o.updateMatrix();
      m.setMatrixAt(i, o.matrix); m.setColorAt(i, cs[i % cs.length]); feitos = i + 1;
    });
    m.count = feitos; m.userData.semSombra = true; cena.add(m); return m;
  };
  const nuvens = (n, cor, brilho) => {
    const lista = [], m = fosco(cor, { emissive: brilho, fog: false });
    for (let i = 0; i < n; i++) {
      const g = new THREE.Group();
      [[0, 0, 7], [7, -1, 5], [-7, -1.5, 5], [2, 3, 5]].forEach(([x, y, r]) => { const b = peca(g, bola(r, 14), m, [x, y, 0]); b.scale.set(1.3, .7, .7); b.userData.semSombra = true; });
      g.position.set(-150 + i * 52, 55 + (i * 37) % 48, -230 - (i % 3) * 30); cena.add(g); lista.push(g);
    }
    anim.push((t, dt) => lista.forEach(g => { g.position.x += dt * .8; if (g.position.x > 230) g.position.x = -230; }));
  };
  const estrelas = n => {
    const p = [];
    for (let i = 0; i < n; i++) { const a = sorte() * 7, h = .04 + sorte() * .9, r = Math.sqrt(1 - h * h); p.push(Math.cos(a) * r * 640, h * 640, Math.sin(a) * r * 640); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    cena.add(new THREE.Points(g, new THREE.PointsMaterial({ color: '#fff4d9', size: 2.6, sizeAttenuation: false, fog: false })));
  };
  const morros = lista => lista.forEach(([x, z, r, c]) => { const m = peca(cena, new THREE.SphereGeometry(r, 28, 14), fosco(c), [x, -r * .55, z]); m.scale.y = .85; m.userData.semSombra = true; });

  mapa.montar({ cena, alvos, sorte, livre, espalhar, tufos, nuvens, estrelas, morros, anim });

  // Barraca: balcão embaixo, toldo listrado em cima
  const barraca = new THREE.Group(), [c1, c2, madeira] = mapa.barraca;
  peca(barraca, caixa(9, .12, .7), madeira, [0, .72, -1.75]);
  for (let i = -9; i <= 9; i++) {
    const c = i % 2 ? c1 : c2;
    peca(barraca, caixa(.47, .8, .08), c, [i * .48, .3, -2.05]);
    peca(barraca, caixa(.48, .05, 1.4), c, [i * .48, 3.42, -2], [.32, 0, 0]);
    peca(barraca, new THREE.CylinderGeometry(.24, .24, .05, 16, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), c, [i * .48, 3.2, -2.66]);
  }
  barraca.traverse(o => { o.userData.semSombra = true; }); cena.add(barraca);
  cena.traverse(m => { if (m.isMesh) m.castShadow = !m.userData.semSombra; });

  // Move um alvo. Só o alvo da vez se mexe para valer; os outros quase param para não atrapalhar.
  function moverAlvo(a, dt, forca) {
    a.fase += dt * forca;
    const m = mapa.mover ? mapa.mover(a.fase, a.raio) : { dx: 0, dy: 0, giro: 0, escala: 1 }, k = Math.max(a.ativo, mapa.repouso ?? .12);
    a.dx = m.dx * k; a.dy = m.dy * k; a.escala = (1 - a.ativo * (1 - m.escala)) * a.encolhe;
    a.corpo.position.set(a.dx, mapa.voa ? a.dy : 0, 0);
    a.placa.position.y = a.y + (mapa.voa ? 0 : a.dy); a.placa.rotation.z = m.giro * k;
    a.placa.visible = a.escala > .02; a.placa.scale.setScalar(Math.max(.001, a.escala));
    a.pedras.forEach((p, i) => {
      p.visible = a.ativo > .5;
      const q = mapa.meteoro(a.fase, i, a.raio); p.position.set(q.x, a.y + q.y, a.raio * .9); p.rotation.set(a.fase, a.fase * .7, i);
    });
  }

  return {
    cena, alvos, mapa,
    animar(t, dt, alvoAtual, forca, vento, encolhe) {
      anim.forEach(f => f(t, dt, vento));
      alvos.forEach(a => {
        const q = 1 - Math.exp(-dt * 8);
        a.ativo += ((a.i === alvoAtual ? 1 : 0) - a.ativo) * q;
        a.encolhe += ((a.i === alvoAtual ? encolhe : 1) - a.encolhe) * q;
        moverAlvo(a, dt, forca);
        a.balanca *= Math.exp(-dt * 3.5); a.placa.rotation.x = Math.sin(t * 17) * a.balanca;
      });
    },
    descartar() {
      cena.traverse(o => {
        o.geometry?.dispose();
        if (o.material) { if (o.material.map && o.material.map !== texAlvo) o.material.map.dispose(); o.material.dispose(); }
        if (o.isLight && o.shadow?.map) { o.shadow.map.dispose(); o.shadow.map = null; }
      });
    }
  };
}
