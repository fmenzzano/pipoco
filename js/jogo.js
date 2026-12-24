{
const $ = id => document.getElementById(id);
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const num = n => n.toLocaleString('pt-BR');

// ---------- Progresso (fica neste aparelho) ----------
const CHAVE = 'pipoco.v1';
const prog = { moedas: 0, armas: ['estalinho'], arma: 'estalinho', dist: 0 };
try {
  const s = JSON.parse(localStorage.getItem(CHAVE)) || {};
  if (Number.isFinite(s.moedas) && s.moedas >= 0) prog.moedas = Math.floor(s.moedas);
  if (Array.isArray(s.armas)) prog.armas = ARMAS.filter(a => !a.preco || s.armas.includes(a.id)).map(a => a.id);
  if (prog.armas.includes(s.arma)) prog.arma = s.arma;
  if (DISTANCIAS[s.dist]) prog.dist = s.dist;
} catch {}
const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(prog)); } catch {} };

// ---------- 3D ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('tela'), antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; // sombras calculadas uma vez só
const mundo = criarMundo(), { cena, alvos } = mundo;
const cam = new THREE.PerspectiveCamera(60, 1, .3, 1000);
cam.position.copy(OLHO); cam.rotation.order = 'YXZ'; cena.add(cam);

const vitrine = new THREE.Scene(), camLoja = new THREE.PerspectiveCamera(42, 1, .1, 30);
vitrine.add(new THREE.HemisphereLight('#ffffff', '#a07a6a', .75));
const luzLoja = new THREE.DirectionalLight('#fff4d9', .7); luzLoja.position.set(-2, 4, 3); vitrine.add(luzLoja);
peca(vitrine, new THREE.CylinderGeometry(.85, .95, .16, 40), '#d9a066', [0, -.68, 0]);
peca(vitrine, new THREE.CylinderGeometry(.96, 1.04, .1, 40), '#3a1d2e', [0, -.8, 0]);

let baseFov = 60, largura = 1, altura = 1;
function ajustar() {
  largura = innerWidth || 1; altura = innerHeight || 1;
  const asp = largura / altura;
  renderer.setSize(largura, altura, false);
  baseFov = asp < 1 ? 60 : 44;
  cam.aspect = camLoja.aspect = asp;
  if (asp < 1) { camLoja.position.set(0, .1, Math.max(3.4, 2.35 / asp)); camLoja.clearViewOffset(); camLoja.setViewOffset(largura, altura, 0, altura * .22, largura, altura); }
  else { camLoja.position.set(0, .15, 2.9); camLoja.setViewOffset(largura, altura, largura * .24, 0, largura, altura); }
  camLoja.updateProjectionMatrix();
}
addEventListener('resize', ajustar); ajustar();

// ---------- Estado ----------
let arma, fis, modelo, mirando = false, abertura = 0, recarga = 0, combo = 0, coice = 0, coiceArma = 0;
let fase = Math.random() * 6, tempo = 0, yaw = 0, pitch = 0, voando = null, modeloLoja, idxLoja = 0, jogando = false;
const tan = Math.tan, rad = Math.PI / 180;
const direcao = a => { const v = a.centro.clone().sub(OLHO); return [Math.atan2(-v.x, -v.z), Math.atan2(v.y, Math.hypot(v.x, v.z))]; };

function equipar(id) {
  arma = ARMAS.find(a => a.id === id); fis = fisica(arma); prog.arma = id;
  if (modelo) cam.remove(modelo);
  modelo = criarArma(arma); modelo.scale.setScalar(.36); cam.add(modelo);
  $('luneta').style.setProperty('--retic', arma.retic);
  recarga = 0; salvar();
}

function escolher(i) {
  prog.dist = i; salvar();
  [...$('distancias').children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
}
$('distancias').innerHTML = DISTANCIAS.map(d => `<button>${d.m} m<small><i class="moeda"></i>${d.valor}</small></button>`).join('');
[...$('distancias').children].forEach((b, i) => b.addEventListener('click', () => { Som.ligar(); escolher(i); }));

function placar() {
  $('moedas').textContent = num(prog.moedas);
  $('combo').hidden = combo < 2; $('combo').textContent = `${combo} seguidos +${bonus(combo)}%`;
  $('abrirLoja').textContent = ARMAS.some(a => !prog.armas.includes(a.id) && a.preco <= prog.moedas) ? 'Loja: dá pra comprar' : 'Loja';
}
const bonus = c => Math.min(50, Math.max(0, c - 1) * 10);

let tAviso;
function avisar(t, ms = 2600) { $('aviso').textContent = t; $('aviso').classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => $('aviso').classList.remove('on'), ms); }
function mostrarPremio(fala, valor) {
  const p = $('premio'); p.textContent = fala;
  if (valor) { const b = document.createElement('b'); b.textContent = '+' + num(valor); p.append(b); }
  p.classList.remove('on'); void p.offsetWidth; p.classList.add('on');
}

// ---------- Mirar e atirar ----------
function mirar(v = !mirando) {
  if (!jogando || !$('loja').hidden) return;
  mirando = v; if (v) { fase = Math.random() * 6; Som.mira(); }
  document.body.classList.toggle('mirando', v);
  $('mirar').textContent = v ? 'Soltar' : 'Mirar'; $('mirar').classList.toggle('on', v);
}

const caixinha = new THREE.Vector3();
function atirar() {
  if (!jogando || !$('loja').hidden || recarga > 0 || voando) return;
  if (!mirando) return avisar('Toque em Mirar primeiro');
  if (abertura < .85) return;
  Som.tiro(arma.id); try { navigator.vibrate?.(25); } catch {}
  recarga = fis.recarga; coice = 1; coiceArma = 1;

  // O tiro vai exatamente para onde a cruz aponta, mais o desvio da arma.
  const alvo = alvos[prog.dist], g = Math.random() * 7, r = Math.sqrt(Math.random()) * fis.desvio;
  cam.updateMatrixWorld(true);
  const dir = new THREE.Vector3(Math.cos(g) * r, Math.sin(g) * r, -1).normalize().transformDirection(cam.matrixWorld);
  const inv = alvo.grupo.matrixWorld.clone().invert();
  const o = OLHO.clone().applyMatrix4(inv), d = dir.clone().transformDirection(inv);
  const k = (.08 - o.z) / d.z, local = o.addScaledVector(d, k); local.y -= alvo.y;
  const dist = Math.hypot(local.x, local.y) / alvo.raio;
  const anelAcertado = ANEIS.find(a => dist <= a.r);
  const fim = OLHO.clone().addScaledVector(dir, anelAcertado ? k : alvo.m * 1.25);
  if (fim.y < 0) fim.copy(OLHO).addScaledVector(dir, -OLHO.y / dir.y);

  const bala = peca(cena, bola(.07 + alvo.m * .0022, 10), arma.municao, [], [], 90);
  const ini = cam.localToWorld(caixinha.set(.05, -.28, -.7).clone());
  bala.position.copy(ini);
  voando = { bala, ini, fim, t: 0, dur: .07 + alvo.m * .0026, alvo, anel: anelAcertado, local };
}

function chegar({ bala, fim, alvo, anel: a, local }) {
  cena.remove(bala); bala.geometry.dispose();
  if (!a) { combo = 0; Som.erro(); mostrarPremio('Passou longe'); confete(fim, ['#c77f35', '#e09a2b'], 10, alvo); placar(); return; }
  combo++;
  const ganho = Math.round(alvo.valor * a.x * (1 + bonus(combo) / 100));
  prog.moedas += ganho; salvar(); placar();
  Som.acerto(a.x); try { navigator.vibrate?.(a.x === 5 ? [30, 40, 60] : 15); } catch {}
  mostrarPremio(a.fala, ganho);
  alvo.balanca = .16;
  const marca = new THREE.Mesh(new THREE.CircleGeometry(alvo.raio * .045, 14), new THREE.MeshBasicMaterial({ color: '#3a1d2e' }));
  marca.position.set(local.x, local.y, .09 + alvo.marcas.length * .0004); alvo.placa.add(marca); alvo.marcas.push(marca);
  if (alvo.marcas.length > 10) { const m = alvo.marcas.shift(); alvo.placa.remove(m); m.geometry.dispose(); m.material.dispose(); alvo.marcas.forEach((m, i) => { m.position.z = .09 + i * .0004; }); }
  confete(fim, a.x === 5 ? ['#ffc637', '#e2391f', '#fff4d9', '#17798a'] : [arma.municao, '#fff4d9'], a.x === 5 ? 46 : 8 + a.x * 4, alvo);
}

// ---------- Confete ----------
const pedacos = [], geoConfete = new THREE.PlaneGeometry(1, .7);
function confete(p, cores, n, alvo) {
  if (calmo) n = Math.min(n, 6);
  const e = alvo.raio;
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(geoConfete, new THREE.MeshBasicMaterial({ color: cores[i % cores.length], side: THREE.DoubleSide }));
    m.scale.setScalar(e * (.06 + Math.random() * .07)); m.position.copy(p);
    const a = Math.random() * 7, v = e * (1 + Math.random() * 3);
    pedacos.push({ m, v: new THREE.Vector3(Math.cos(a) * v, Math.sin(a) * v + e * 1.5, Math.random() * e * 2), vida: .7 + Math.random() * .6, g: e * 6 }); cena.add(m);
  }
}

// ---------- Loja ----------
function vitrineArma(i) {
  idxLoja = (i + ARMAS.length) % ARMAS.length;
  const a = ARMAS[idxLoja], tem = prog.armas.includes(a.id), usa = prog.arma === a.id;
  if (modeloLoja) vitrine.remove(modeloLoja);
  modeloLoja = criarArma(a); modeloLoja.rotation.y = 1.1; vitrine.add(modeloLoja);
  vitrine.background = new THREE.Color(a.fundo);
  $('nomeArma').textContent = a.nome; $('textoArma').textContent = a.texto;
  $('atributos').innerHTML = [['Mira', a.mira], ['Firmeza', a.firmeza], ['Precisão', a.precisao], ['Velocidade', a.velocidade]]
    .map(([n, v]) => `<dt>${n}</dt><dd role="img" aria-label="${v} de 10"><i style="width:${v * 10}%"></i></dd>`).join('');
  const b = $('comprar'); b.disabled = usa || (!tem && prog.moedas < a.preco);
  b.textContent = usa ? 'Em uso' : tem ? 'Usar esta' : prog.moedas >= a.preco ? `Comprar por ${num(a.preco)}` : `Faltam ${num(a.preco - prog.moedas)} moedas`;
}
function loja(abrir) {
  if (abrir && voando) return;
  if (abrir) { mirar(false); vitrineArma(ARMAS.findIndex(a => a.id === prog.arma)); }
  $('loja').hidden = !abrir; document.body.classList.toggle('loja', abrir); placar();
}
$('abrirLoja').addEventListener('click', () => { Som.ligar(); loja(true); });
$('fecharLoja').addEventListener('click', () => loja(false));
$('anterior').addEventListener('click', () => vitrineArma(idxLoja - 1));
$('proxima').addEventListener('click', () => vitrineArma(idxLoja + 1));
$('comprar').addEventListener('click', () => {
  const a = ARMAS[idxLoja];
  if (!prog.armas.includes(a.id)) { if (prog.moedas < a.preco) return; prog.moedas -= a.preco; prog.armas.push(a.id); Som.compra(); }
  equipar(a.id); vitrineArma(idxLoja); placar();
});

// ---------- Entradas: pointerdown para não atrasar o tiro ----------
$('atirar').addEventListener('pointerdown', e => { e.preventDefault(); Som.ligar(); atirar(); });
$('mirar').addEventListener('pointerdown', e => { e.preventDefault(); Som.ligar(); mirar(); });
for (const [id, f] of [['atirar', atirar], ['mirar', () => mirar()]]) $(id).addEventListener('click', e => { if (e.detail === 0) f(); }); // teclado e leitor de tela
addEventListener('keydown', e => {
  if (e.repeat || e.target.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return;
  if (e.key === ' ') atirar(); if (e.key === 'm') mirar(); if (e.key === 'Escape') loja(false);
});
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('pointerup', () => Som.ligar()); // iOS só libera som no fim do toque
$('jogar').addEventListener('click', () => {
  Som.ligar(); jogando = true; document.body.classList.remove('intro');
  avisar('Abra a mira, espere o centro passar pela cruz e atire', 4500);
});

// ---------- Laço ----------
function passo(dt) {
  tempo += dt; mundo.animar(tempo, dt);
  recarga = Math.max(0, recarga - dt);
  $('atirar').style.setProperty('--carga', recarga / fis.recarga);
  abertura += ((mirando ? 1 : 0) - abertura) * (1 - Math.exp(-dt * 13)); if (abertura < .002) abertura = 0;
  coice *= Math.exp(-dt * 6); coiceArma *= Math.exp(-dt * 9);

  const alvo = alvos[prog.dist], [ty, tp] = direcao(alvo), q = 1 - Math.exp(-dt * 6);
  yaw += (ty - yaw) * q; pitch += (tp - pitch) * q;

  // Balanço em "oito": cruza o centro duas vezes por volta, com pequenas variações para não virar decoreba.
  fase += dt * fis.ritmo * (1 + .25 * Math.sin(tempo * .7));
  const A = fis.balanco * abertura * (1 + .15 * Math.sin(tempo * .9));
  const sx = A * Math.sin(fase) + A * .07 * Math.sin(tempo * 2.3);
  const sy = A * .62 * Math.sin(fase * 2 + .35 * Math.sin(tempo * .5)) + A * .07 * Math.cos(tempo * 1.9);
  const solto = (1 - abertura) * (calmo ? 0 : .006);
  cam.rotation.set(pitch + sy + Math.sin(tempo * 1.1) * solto + coice * .035 * abertura - (1 - abertura) * .035, yaw + sx + Math.sin(tempo * .8) * solto, 0);

  // Zoom da arma, limitado para o alvo caber na luneta
  const meia = tan(baseFov * rad / 2), raioTela = meia * Math.min(largura * .47, altura * .33) / (altura / 2);
  const zoom = Math.max(1, Math.min(fis.zoom, raioTela * .92 / (alvo.raio / alvo.m)));
  cam.fov = 2 * Math.atan(meia / (1 + (zoom - 1) * abertura)) / rad; cam.updateProjectionMatrix();

  $('luneta').style.opacity = Math.min(1, Math.max(0, (abertura - .55) / .35));
  modelo.visible = abertura < .75 && jogando;
  modelo.position.set(.13 * (1 - abertura), -.2 + abertura * .06 + Math.sin(tempo * 1.6) * .004, -.95 + coiceArma * .12);
  modelo.rotation.set(.12 + coiceArma * .3, .3 * (1 - abertura), 0);

  if (voando) {
    voando.t += dt; const k = Math.min(1, voando.t / voando.dur);
    voando.bala.position.lerpVectors(voando.ini, voando.fim, k);
    if (k === 1) { const v = voando; voando = null; chegar(v); }
  }
  for (let i = pedacos.length; i--;) {
    const p = pedacos[i]; p.vida -= dt;
    if (p.vida <= 0) { cena.remove(p.m); p.m.material.dispose(); pedacos.splice(i, 1); continue; }
    p.v.y -= p.g * dt; p.m.position.addScaledVector(p.v, dt); p.m.rotation.x += dt * 9; p.m.rotation.y += dt * 7;
  }
}
let antes = performance.now();
function quadro(t) {
  requestAnimationFrame(quadro);
  const dt = Math.min(.05, Math.max(0, (t - antes) / 1000)); antes = t;
  passo(dt);
  if ($('loja').hidden) renderer.render(cena, cam);
  else { modeloLoja.rotation.y += dt * .7; renderer.render(vitrine, camLoja); }
}

equipar(prog.arma); escolher(prog.dist); placar();
[yaw, pitch] = direcao(alvos[prog.dist]);
$('carregando').hidden = true; $('jogar').hidden = false;
requestAnimationFrame(quadro);

window.pipoco = { prog, cam, alvos, renderer, atirar, mirar, passo }; // para testes no console
}
