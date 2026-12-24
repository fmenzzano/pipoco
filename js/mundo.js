// Cenário: feira num trigal, com cinco alvos em distâncias reais.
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

const sorte = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

function texturaAlvo() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const x = c.getContext('2d');
  [...ANEIS].reverse().forEach(a => { x.fillStyle = a.cor; x.beginPath(); x.arc(256, 256, 256 * a.r, 0, 7); x.fill(); x.lineWidth = 5; x.strokeStyle = '#3a1d2e'; x.stroke(); });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
function texturaPlaca(txt) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 112;
  const x = c.getContext('2d');
  x.fillStyle = '#3a1d2e'; x.fillRect(0, 0, 256, 112); x.fillStyle = '#fff4d9'; x.fillRect(8, 8, 240, 96);
  x.fillStyle = '#3a1d2e'; x.font = '900 72px Nunito,Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 128, 60);
  return new THREE.CanvasTexture(c);
}

function criarMundo() {
  const cena = new THREE.Scene();
  cena.fog = new THREE.Fog('#ffdca0', 95, 420);

  const ceu = new THREE.Mesh(new THREE.SphereGeometry(700, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 p;void main(){float h=normalize(p).y;vec3 a=vec3(1.,.86,.62),b=vec3(.42,.78,.78),c=vec3(.12,.53,.62);gl_FragColor=vec4(mix(mix(a,b,smoothstep(0.,.22,h)),c,smoothstep(.2,.75,h)),1.);}'
  }));
  cena.add(ceu);

  cena.add(new THREE.HemisphereLight('#fff1d0', '#c98a4a', .72));
  const sol = new THREE.DirectionalLight('#fff0cf', .62);
  sol.position.set(-45, 60, 20); sol.target.position.set(0, 0, -50);
  sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -.0015;
  Object.assign(sol.shadow.camera, { left: -65, right: 65, top: 65, bottom: -65, near: 1, far: 220 });
  cena.add(sol, sol.target);

  const chao = new THREE.Mesh(new THREE.CircleGeometry(420, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#eeb23c' }));
  chao.receiveShadow = true; cena.add(chao);

  // Alvos
  const face = new THREE.MeshLambertMaterial({ map: texturaAlvo() });
  const alvos = DISTANCIAS.map(d => {
    const a = -d.graus * Math.PI / 180, g = new THREE.Group(), y = d.raio + .75;
    g.position.set(Math.sin(-a) * d.m, 0, -Math.cos(a) * d.m); g.lookAt(0, 0, 0);
    const placa = new THREE.Group(); placa.position.y = y; g.add(placa);
    peca(placa, new THREE.CylinderGeometry(d.raio * 1.07, d.raio * 1.07, .14, 44).rotateX(Math.PI / 2), '#7a4526', [0, 0, -.06]);
    const f = new THREE.Mesh(new THREE.CircleGeometry(d.raio, 48), face); f.position.z = .08; placa.add(f);
    for (const s of [-1, 1]) peca(g, caixa(.13 * d.raio, y * 1.5, .1), '#5f3320', [s * d.raio * .62, y * .7, -.22], [-.09, 0, s * .16]);
    const t = new THREE.Mesh(new THREE.PlaneGeometry(1.15 * d.raio, .5 * d.raio), new THREE.MeshBasicMaterial({ map: texturaPlaca(d.m + ' m') }));
    t.position.set(0, y + d.raio * 1.36, 0); g.add(t);
    // Caminho de terra até o alvo
    const trilha = new THREE.Mesh(new THREE.CircleGeometry(d.raio * 2.1, 28).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#c77f35' }));
    trilha.scale.z = .6; trilha.position.y = .02; trilha.receiveShadow = true; g.add(trilha);
    cena.add(g); g.updateMatrixWorld(true);
    return { ...d, grupo: g, placa, centro: new THREE.Vector3(g.position.x, y, g.position.z), y, balanca: 0, marcas: [] };
  });

  // Livre = não tapa a linha de tiro de nenhum alvo
  const livre = (x, z, folga) => alvos.every(a => {
    const t = Math.min(1.05, Math.max(0, (x * a.centro.x + z * a.centro.z) / (a.m * a.m)));
    return Math.hypot(x - a.centro.x * t, z - a.centro.z * t) > folga + a.raio * t;
  });

  // Trigo
  const n = 1500, trigo = new THREE.InstancedMesh(new THREE.ConeGeometry(.16, .8, 4), new THREE.MeshLambertMaterial({ color: '#ffffff' }), n);
  const o = new THREE.Object3D(), tons = ['#f7c64d', '#e09a2b', '#ffd873'].map(c => new THREE.Color(c));
  for (let i = 0; i < n;) {
    const z = -5 - sorte() * 125, x = (sorte() - .5) * (24 + -z * 1.1);
    if (!livre(x, z, .5)) continue;
    const e = .7 + sorte() * .8;
    o.position.set(x, .3 * e, z); o.rotation.set((sorte() - .5) * .4, sorte() * 3, (sorte() - .5) * .4); o.scale.setScalar(e); o.updateMatrix();
    trigo.setMatrixAt(i, o.matrix); trigo.setColorAt(i, tons[i % 3]); i++;
  }
  cena.add(trigo);

  // Árvores redondas
  for (let i = 0, t = 0; i < 26 && t < 900; t++) {
    const z = -16 - sorte() * 130, x = (sorte() - .5) * (30 + -z * 1.5);
    if (!livre(x, z, 4)) continue;
    const g = new THREE.Group(), e = 1 + sorte() * .9, c = ['#2f7f5b', '#3f9a62', '#d9622b'][i % 3];
    peca(g, new THREE.CylinderGeometry(.18, .3, 2, 8), '#6b3a24', [0, 1, 0]);
    for (const [X, Y, Z, r] of [[0, 3, 0, 1.4], [.9, 2.5, .2, .95], [-.85, 2.6, .1, 1]]) peca(g, new THREE.IcosahedronGeometry(r, 1), c, [X, Y, Z]);
    g.position.set(x, 0, z); g.scale.setScalar(e); cena.add(g); i++;
  }

  // Fardos de feno
  for (const [x, z] of [[-6.5, -12], [7.5, -17], [-10, -24], [9, -31], [-9, -45]]) if (livre(x, z, .8)) peca(cena, new THREE.CylinderGeometry(.9, .9, 1.3, 20).rotateZ(Math.PI / 2), '#d98f28', [x, .9, z], [0, x, 0]);

  // Morros em camadas
  [[-150, -230, 95, '#c98b5e'], [40, -270, 120, '#b98a72'], [190, -240, 100, '#c98b5e'], [-60, -190, 48, '#8fa36a'], [95, -185, 55, '#a3a860']]
    .forEach(([x, z, r, c]) => { const m = peca(cena, new THREE.SphereGeometry(r, 28, 14), new THREE.MeshLambertMaterial({ color: c }), [x, -r * .55, z]); m.scale.y = .85; });

  // Moinho
  const moinho = new THREE.Group(), pas = new THREE.Group();
  peca(moinho, new THREE.CylinderGeometry(2, 3.2, 12, 10), '#fff4d9', [0, 6, 0]);
  peca(moinho, new THREE.ConeGeometry(2.7, 3, 10), '#e2391f', [0, 13.4, 0]);
  for (let i = 0; i < 4; i++) { const b = new THREE.Group(); b.rotation.z = i * Math.PI / 2; peca(b, caixa(.2, 7, .15), '#5f3320', [0, 3.5, 0]); peca(b, caixa(1.3, 5, .08), '#fff4d9', [.7, 4, 0]); pas.add(b); }
  pas.position.set(0, 11.5, 2.7); moinho.add(pas); moinho.position.set(26, 0, -118); moinho.rotation.y = -.2; cena.add(moinho);

  // Balões
  const baloes = [[-30, 34, -130, 7, '#e2391f'], [22, 48, -170, 8, '#17798a']].map(([x, y, z, r, c], i) => {
    const g = new THREE.Group();
    for (let k = 0; k < 10; k++) peca(g, new THREE.SphereGeometry(r, 5, 18, k * Math.PI / 5, Math.PI / 5), k % 2 ? c : '#fff4d9').scale.y = 1.12;
    peca(g, caixa(r * .32, r * .26, r * .32), '#7a4526', [0, -r * 1.6, 0]);
    g.position.set(x, y, z); g.userData = { y, i }; cena.add(g); return g;
  });

  // Nuvens
  const nuvens = [];
  for (let i = 0; i < 7; i++) {
    const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: '#fff7e6', emissive: '#6b5a4a', fog: false });
    [[0, 0, 7], [7, -1, 5], [-7, -1.5, 5], [2, 3, 5]].forEach(([x, y, r]) => peca(g, bola(r, 14), m, [x, y, 0]).scale.set(1.3, .7, .7));
    g.position.set(-150 + i * 52, 55 + (i * 37) % 48, -230 - (i % 3) * 30); cena.add(g); nuvens.push(g);
  }

  // Barraca: balcão embaixo, toldo listrado em cima
  const barraca = new THREE.Group();
  peca(barraca, caixa(9, .12, .7), '#a55f33', [0, .72, -1.75]);
  for (let i = -9; i <= 9; i++) peca(barraca, caixa(.47, .8, .08), i % 2 ? '#e2391f' : '#fff4d9', [i * .48, .3, -2.05]);
  for (let i = -9; i <= 9; i++) {
    const c = i % 2 ? '#e2391f' : '#fff4d9';
    peca(barraca, caixa(.48, .05, 1.4), c, [i * .48, 3.72, -2], [.32, 0, 0]);
    peca(barraca, new THREE.CylinderGeometry(.24, .24, .05, 16, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), c, [i * .48, 3.5, -2.66]);
  }
  for (const x of [-3.2, 3.2]) peca(barraca, new THREE.CylinderGeometry(.09, .09, 4, 12), '#fff4d9', [x, 1.8, -2.3]);
  barraca.position.y = -.3; barraca.children.slice(0, 20).forEach(p => { p.position.y += .3; }); cena.add(barraca);

  cena.traverse(m => { if (m.isMesh && m !== ceu && m !== chao && m.parent !== barraca && !nuvens.includes(m.parent)) m.castShadow = m.position.z > -140 && !m.isInstancedMesh; });

  return {
    cena, alvos,
    animar(t, dt) {
      pas.rotation.z -= dt * .5;
      baloes.forEach(b => { b.position.y = b.userData.y + Math.sin(t * .4 + b.userData.i * 2) * 1.5; });
      nuvens.forEach(n => { n.position.x += dt * .8; if (n.position.x > 230) n.position.x = -230; });
      alvos.forEach(a => {
        a.balanca *= Math.exp(-dt * 3.5);
        a.placa.rotation.x = Math.sin(t * 17) * a.balanca;
      });
    }
  };
}
