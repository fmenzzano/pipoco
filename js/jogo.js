{
const $ = id => document.getElementById(id), corpo = document.body;
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const num = n => n.toLocaleString('pt-BR');
const icones = n => [1, 2, 3].map(i => i <= n ? '<b>★</b>' : '★').join('');

// ---------- Progresso (fica neste aparelho) ----------
const CHAVE = 'pipoco.v1';
const prog = { moedas: 0, armas: ['estalinho'], arma: 'estalinho', dist: 0, mapa: 0, estrelas: {} };
try {
  const s = JSON.parse(localStorage.getItem(CHAVE)) || {};
  if (Number.isFinite(s.moedas) && s.moedas >= 0) prog.moedas = Math.floor(s.moedas);
  if (Array.isArray(s.armas)) prog.armas = ARMAS.filter(a => !a.preco || s.armas.includes(a.id)).map(a => a.id);
  if (prog.armas.includes(s.arma)) prog.arma = s.arma;
  if (DISTANCIAS[s.dist]) prog.dist = s.dist;
  if (MAPAS[s.mapa]) prog.mapa = s.mapa;
  for (const m of MAPAS) m.fases.forEach((_, i) => { const k = m.id + i, v = s.estrelas?.[k]; if (v >= 1 && v <= 3) prog.estrelas[k] = Math.floor(v); });
} catch {}
const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(prog)); } catch {} };
const total = () => Object.values(prog.estrelas).reduce((a, b) => a + b, 0);
const mapaAberto = i => !!MAPAS[i] && total() >= MAPAS[i].estrelas;
if (!mapaAberto(prog.mapa)) prog.mapa = 0;

// ---------- 3D ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('tela'), antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
const cam = new THREE.PerspectiveCamera(60, 1, .3, 1000);
cam.position.copy(OLHO); cam.rotation.order = 'YXZ';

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
  if (asp < 1) { camLoja.position.set(0, .1, Math.max(3.4, 2.35 / asp)); camLoja.setViewOffset(largura, altura, 0, altura * .24, largura, altura); }
  else { camLoja.position.set(0, .15, 2.9); camLoja.setViewOffset(largura, altura, largura * .24, 0, largura, altura); }
  camLoja.updateProjectionMatrix();
}
addEventListener('resize', ajustar); ajustar();

// ---------- Estado ----------
let mundo, iMapa = -1, tela = 'intro', voltarPara = 'mapas';
let arma, fis, modelo, mirando = false, abertura = 0, recarga = 0, combo = 0, coice = 0, coiceArma = 0;
let fase = Math.random() * 6, tempo = 0, yaw = 0, pitch = 0, voando = null, modeloLoja, idxLoja = 0;
let dist = prog.dist, vento = 0, lento = 0, chefe = null, zoomAtual = 1, desafio = null; // desafio = fase em andamento; null = treino livre
const tan = Math.tan, rad = Math.PI / 180;
const alvoAtual = () => chefe ? chefe.alvo : mundo.alvos[dist];
const porTiros = m => m === 'tiros' || m === 'moscas' || m === 'percurso';
const direcao = a => { const v = a.centro.clone().sub(OLHO); return [Math.atan2(-v.x, -v.z), Math.atan2(v.y, Math.hypot(v.x, v.z))]; };
const pedacos = [], geoConfete = new THREE.PlaneGeometry(1, .7);

function irPara(t) {
  if (t !== 'jogo') soltarMira();
  tela = t; corpo.dataset.tela = t; corpo.classList.toggle('emfase', !!desafio); placar();
}

function carregarMapa(i) {
  if (i === iMapa) return;
  limparTiro();
  if (mundo) { mundo.cena.remove(cam); mundo.descartar(); }
  iMapa = i; mundo = criarMundo(MAPAS[i]); mundo.cena.add(cam);
  renderer.shadowMap.needsUpdate = true; // sombras calculadas uma vez por mapa
}
function limparTiro() {
  if (chefe) { chefe.remover(); chefe = null; }
  if (voando) voando.balas.forEach(b => mundo.cena.remove(b.m)); voando = null;
  pedacos.forEach(p => mundo.cena.remove(p.m)); pedacos.length = 0;
}

function equipar(id) {
  arma = ARMAS.find(a => a.id === id); fis = fisica(arma); prog.arma = id;
  if (modelo) cam.remove(modelo);
  modelo = criarArma(arma); modelo.scale.setScalar(.36); cam.add(modelo);
  $('luneta').style.setProperty('--retic', arma.retic);
  recarga = 0; salvar();
}

function escolher(i) {
  dist = i; if (!desafio) { prog.dist = i; salvar(); }
  [...$('distancias').children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
}
const pagar = v => Math.round(v * MAPAS[iMapa].premio * (arma.poder === 'cofre' ? 1.5 : 1));
function botoesDistancia() {
  $('distancias').innerHTML = DISTANCIAS.map(d => `<button>${d.m} m<small><i class="moeda"></i>${pagar(d.valor)}</small></button>`).join('');
  [...$('distancias').children].forEach((b, i) => b.addEventListener('click', () => { Som.ligar(); if (!voando) escolher(i); }));
  escolher(dist);
}

function sortearVento() {
  const v = MAPAS[iMapa].vento; $('vento').hidden = !v; if (!v) { vento = 0; return; }
  const n = 1 + Math.floor(Math.random() * 5), lado = Math.random() < .5 ? -1 : 1; vento = lado * n / 5;
  $('vento').firstElementChild.style.transform = lado < 0 ? 'scaleX(-1)' : ''; $('vForca').textContent = 'Vento ' + n;
}

const bonus = c => Math.min(50, Math.max(0, c - 1) * 10);
function placar() {
  $('moedas').textContent = num(prog.moedas);
  $('totalEstrelas').innerHTML = `<i>★</i><b>${total()}</b>`;
  $('combo').hidden = combo < 2; $('combo').textContent = `${combo}x +${bonus(combo)}%`;
  $('abrirLoja').classList.toggle('novo', ARMAS.some(a => !prog.armas.includes(a.id) && a.preco <= prog.moedas));
}

let tAviso;
function avisar(t, ms = 2600) { $('aviso').textContent = t; $('aviso').classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => $('aviso').classList.remove('on'), ms); }
function mostrarPremio(fala, valor) {
  const p = $('premio'); p.textContent = fala;
  if (valor) { const b = document.createElement('b'); b.textContent = '+' + num(valor); p.append(b); }
  p.classList.remove('on'); void p.offsetWidth; p.classList.add('on');
}

// ---------- Mapas e fases ----------
const faseAberta = (m, i) => mapaAberto(m) && (i === 0 || prog.estrelas[MAPAS[m].id + (i - 1)] > 0);
function mostrarMapa(i) {
  desafio = null; combo = 0; limparTiro(); carregarMapa((i + MAPAS.length) % MAPAS.length);
  const m = MAPAS[iMapa], aberto = mapaAberto(iMapa);
  if (aberto) { prog.mapa = iMapa; salvar(); }
  $('nomeMapa').textContent = m.nome;
  const falta = m.estrelas - total();
  $('textoMapa').textContent = m.mecanica + (aberto ? '' : ` Junte mais ${falta} ${falta === 1 ? 'estrela' : 'estrelas'} para abrir.`);
  $('fases').innerHTML = m.fases.map((f, k) => `<button ${faseAberta(iMapa, k) ? '' : 'disabled'} ${f[0] === 'chefe' ? 'class="chefe"' : ''} aria-label="Fase ${k + 1}, ${MODOS[f[0]].nome}, ${prog.estrelas[m.id + k] || 0} de 3 estrelas">${f[0] === 'chefe' ? 'Chefão' : k + 1}<small>${MODOS[f[0]].nome}</small><span class="est">${icones(prog.estrelas[m.id + k] || 0)}</span></button>`).join('');
  [...$('fases').children].forEach((b, k) => b.addEventListener('click', () => { Som.ligar(); iniciarFase(k); }));
  $('treino').disabled = !aberto; $('treino').textContent = aberto ? `Treino livre ×${m.premio.toLocaleString('pt-BR')}` : 'Mapa fechado';
  irPara('mapas');
}

function entrar() {
  limparTiro(); combo = 0; recarga = 0; mundo.alvos.forEach(a => { a.encolhe = 1; });
  sortearVento(); if (desafio?.modo === 'chefe') { chefe = criarChefe(mundo, desafio.resta, desafio.forca); Som.chefe(); }
  irPara('jogo'); [yaw, pitch] = direcao(alvoAtual());
}
function treino() { desafio = null; dist = prog.dist; botoesDistancia(); entrar(); avisar('Abra a mira, espere o centro passar pela cruz e atire', 3800); }

function iniciarFase(k) {
  if (!faseAberta(iMapa, k)) return;
  const [modo, dists, recurso, metas, forca] = MAPAS[iMapa].fases[k];
  desafio = { k, modo, dists, metas, forca, resta: recurso, pontos: 0, passo: 0, ganho: 0, valendo: false, acabou: false, espera: 0 };
  dist = dists[0]; entrar(); atualizarMissao();
  $('mMetas').innerHTML = chefe ? '' : metas.map(m => `<em style="left:${m / metas[2] * 100}%">★</em>`).join(''); atualizarMissao();
  avisar(MODOS[modo].explica(recurso), 5000);
}
function atualizarMissao() {
  $('missao').classList.toggle('luta', !!chefe);
  if (chefe) {
    $('mNome').textContent = CHEFE; $('mResta').innerHTML = [1, 2, 3].map(i => `<i class="vida${i > chefe.vidas ? ' foi' : ''}"></i>`).join('');
    $('mResta').setAttribute('aria-label', chefe.vidas + ' vidas'); $('mBarra').style.width = chefe.vida / chefe.max * 100 + '%'; return;
  }
  const d = desafio, un = d.modo === 'moscas' ? 'moscas' : d.modo === 'semerrar' ? 'acertos' : 'pontos';
  $('mNome').textContent = `Fase ${d.k + 1}: ${d.pontos} ${un}`;
  $('mResta').textContent = d.modo === 'relogio' ? Math.ceil(d.resta) + ' s' : d.modo === 'semerrar' ? 'Não erre' : `${d.resta} ${d.resta === 1 ? 'tiro' : 'tiros'}`;
  $('mBarra').style.width = Math.min(100, d.pontos / d.metas[2] * 100) + '%';
  [...$('mMetas').children].forEach((e, i) => e.classList.toggle('ok', d.pontos >= d.metas[i]));
}
function depoisDoTiro(x) {
  const d = desafio; if (!d || d.acabou || chefe) return;
  if (d.modo === 'moscas') d.pontos += x === 5; else if (d.modo === 'semerrar') { d.pontos += x > 0; mundo.alvos[dist].encolhe *= x ? .9 : 1; } else d.pontos += x;
  if (d.modo === 'percurso') { d.passo++; dist = d.dists[d.passo % d.dists.length]; }
  if (d.modo === 'semerrar' ? !x || d.pontos >= d.metas[2] : d.resta <= 0) { d.acabou = true; d.espera = .9; }
  atualizarMissao();
}
// ---------- Chefão ----------
function golpeNoChefe(x, naPipoca) {
  if (desafio.acabou) return;
  if (naPipoca) return chefe.pararPipoca();
  const mudou = chefe.ferir(x); atualizarMissao();
  if (chefe.morto) {
    desafio.pontos = chefe.vidas; desafio.acabou = true; desafio.espera = 2.4; Som.fim(3); mostrarPremio('Virou pipoca!');
    for (const y of [2, 5, 8]) confete(new THREE.Vector3(0, y, -22), ['#fff6d6', '#ffd873', '#e2391f', '#ffc637'], 40, { raio: 2.2 });
  } else if (mudou) { Som.chefe(); avisar(chefe.etapa === 1 ? 'O ponto fraco agora troca de lugar!' : 'O Barão ficou furioso!'); }
}
function eventoDoChefe(ev) {
  if (ev === 'preparou') { Som.chefe(); avisar('Lá vem pipoca! Atire nela', 1800); }
  if (ev === 'atingiu') {
    chefe.vidas--; combo = 0; coice = 2; Som.dano(); try { navigator.vibrate?.(120); } catch {}
    const f = $('dano'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
    mostrarPremio('Levou pipocada!'); placar(); atualizarMissao();
    if (!chefe.vidas) { desafio.pontos = 0; desafio.acabou = true; desafio.espera = 1.1; }
  }
}
function terminar() {
  const d = desafio, m = MAPAS[iMapa], chave = m.id + d.k, antes = prog.estrelas[chave] || 0, n = d.metas.filter(x => d.pontos >= x).length;
  const abertosAntes = MAPAS.filter((_, i) => mapaAberto(i)).length;
  const lutou = d.modo === 'chefe', extra = Math.max(0, n - antes) * 100 * (iMapa + 1) + (lutou && n && !antes ? 1000 * (iMapa + 1) : 0);
  if (n > antes) prog.estrelas[chave] = n;
  prog.moedas += extra; salvar();
  const novo = MAPAS.filter((_, i) => mapaAberto(i)).length > abertosAntes ? MAPAS[abertosAntes] : null;
  $('fimTitulo').textContent = ['Quase!', 'Passou!', 'Mandou bem!', 'Fase perfeita!'][n];
  if (lutou) $('fimTitulo').textContent = n ? `${CHEFE} derrotado!` : 'O Barão venceu';
  $('fimEstrelas').innerHTML = icones(n); $('fimEstrelas').setAttribute('aria-label', n + ' de 3 estrelas');
  $('fimTexto').textContent = (n ? `Você ganhou ${num(d.ganho + extra)} moedas${extra ? `, sendo ${num(extra)} ${lutou && !antes ? 'pela primeira vitória' : 'pelas estrelas novas'}` : ''}.` : (lutou ? 'Derrube as pipocas antes que cheguem em você.' : `Fez ${d.pontos}, precisava de ${d.metas[0]}.`) + ` Você ficou com ${num(d.ganho)} moedas.`) + (novo ? ` Mapa novo aberto: ${novo.nome}!` : '');
  const b = $('fimProxima'), prox = d.k + 1;
  const seguinte = novo || (lutou && n && mapaAberto(iMapa + 1) ? MAPAS[iMapa + 1] : null);
  b.hidden = !seguinte && !(prox < m.fases.length && faseAberta(iMapa, prox)); b.textContent = novo ? 'Ver mapa novo' : seguinte ? 'Próximo mapa' : 'Próxima fase';
  b.onclick = () => seguinte ? mostrarMapa(MAPAS.indexOf(seguinte)) : iniciarFase(prox);
  $('fimRepetir').onclick = () => iniciarFase(d.k);
  if (n) Som.fim(n); else Som.erro();
  irPara('fim');
}

// ---------- Mirar e atirar ----------
function soltarMira() { mirando = false; corpo.classList.remove('mirando'); $('mirar').textContent = 'Mirar'; $('mirar').classList.remove('on'); }
function mirar(v = !mirando) {
  if (tela !== 'jogo') return;
  if (!v) return soltarMira();
  $('aviso').classList.remove('on'); mirando = true; fase = Math.random() * 6; Som.mira(); lento = arma.poder === 'lento' ? 2 : 0;
  if (desafio) desafio.valendo = true;
  corpo.classList.add('mirando'); $('mirar').textContent = 'Soltar'; $('mirar').classList.add('on');
}

// Onde a linha de tiro cruza um plano paralelo ao alvo, em coordenadas do alvo
function cruzar(alvo, dir, z) {
  const inv = alvo.grupo.matrixWorld.clone().invert(), o = OLHO.clone().applyMatrix4(inv), d = dir.clone().transformDirection(inv);
  return o.addScaledVector(d, (z - o.z) / d.z);
}
function avaliar(alvo, dir) {
  const p = cruzar(alvo, dir, .08), pesado = arma.poder === 'pesado', cy = alvo.y + alvo.dy;
  if (!pesado) p.x += vento * alvo.raio * (.4 + .1 * alvo.i) * (desafio ? desafio.forca : 1);
  if (!pesado) for (const m of alvo.pedras) if (m.visible) { const q = cruzar(alvo, dir, m.position.z); if (Math.hypot(q.x - m.position.x, q.y - m.position.y) < alvo.raio * .42) return { bateu: true, local: q, d: 9 }; }
  let x = p.x - alvo.dx, y = p.y - cy, d = Math.hypot(x, y) / (alvo.raio * Math.max(.02, alvo.escala));
  if (arma.poder === 'ima' && d < 1.25) { x *= .6; y *= .6; d *= .6; }
  return { d: alvo.escala < .25 ? 9 : d, sumiu: alvo.escala < .25, local: p, x, y };
}

function atirar() {
  if (tela !== 'jogo' || recarga > 0 || voando || desafio && (desafio.acabou || desafio.modo !== 'semerrar' && desafio.resta <= 0)) return;
  if (!mirando) return avisar('Toque em Mirar primeiro');
  if (abertura < .85) return;
  Som.tiro(arma.id); try { navigator.vibrate?.(25); } catch {}
  recarga = fis.recarga; coice = 1; coiceArma = 1;

  // O tiro vai exatamente para onde a cruz aponta, mais o desvio da arma e o vento.
  const alvo = alvoAtual(); cam.updateMatrixWorld(true); mundo.cena.updateMatrixWorld();
  const tiros = Array.from({ length: arma.poder === 'triplo' ? 3 : 1 }, (_, i) => {
    const g = Math.random() * 7, r = Math.sqrt(Math.random()) * (fis.desvio + (i ? .3 * alvo.raio / alvo.m : 0));
    return avaliar(alvo, new THREE.Vector3(Math.cos(g) * r, Math.sin(g) * r, -1).normalize().transformDirection(cam.matrixWorld));
  });
  const melhor = tiros.reduce((a, b) => b.d < a.d ? b : a);
  const balas = tiros.map((r, i) => {
    const m = peca(mundo.cena, bola(.07 + alvo.m * .0022, 10), arma.municao, [], [], 90); m.castShadow = false;
    const ini = cam.localToWorld(new THREE.Vector3(.05 + i * .05, -.28, -.7)), acertou = r.d <= 1;
    const fim = alvo.grupo.localToWorld(acertou ? new THREE.Vector3(alvo.dx + r.x, alvo.y + alvo.dy + r.y, .1) : r.local.clone());
    if (!acertou && !r.bateu) { fim.sub(OLHO).multiplyScalar(1.25).add(OLHO); if (fim.y < 0) fim.lerp(OLHO, -fim.y / (OLHO.y - fim.y)); }
    m.position.copy(ini); return { m, ini, fim, r, acertou };
  });
  voando = { balas, t: 0, dur: .07 + alvo.m * .0026, alvo, melhor };
  if (desafio && porTiros(desafio.modo)) { desafio.resta--; atualizarMissao(); }
}

function chegar({ balas, alvo, melhor }) {
  for (const b of balas) { mundo.cena.remove(b.m); b.m.geometry.dispose(); if (b.acertou && !alvo.semMarca) marcar(alvo, b.r); }
  // A pipoca pode ter chegado, ou o alvo mudado, com o tiro no ar
  if (chefe && alvo !== chefe.alvo) return;
  const a = ANEIS.find(n => melhor.d <= n.r), fim = balas.find(b => b.r === melhor).fim;
  if (!a) {
    combo = arma.poder === 'sequencia' ? Math.floor(combo / 2) : 0; Som.erro();
    mostrarPremio(melhor.bateu ? 'Bateu no meteoro' : melhor.sumiu ? 'O alvo sumiu!' : 'Passou longe');
    confete(fim, melhor.bateu ? ['#9a7f9f', '#d8cce0'] : [MAPAS[iMapa].mancha, MAPAS[iMapa].chao], 10, alvo);
  } else {
    combo++;
    const ganho = Math.round(pagar(alvo.valor * a.x) * (1 + bonus(combo) / 100));
    prog.moedas += ganho; if (desafio) desafio.ganho += ganho; salvar();
    Som.acerto(a.x); try { navigator.vibrate?.(a.x === 5 ? [30, 40, 60] : 15); } catch {}
    mostrarPremio(a.fala, ganho); alvo.balanca = .16;
    confete(fim, a.x === 5 ? ['#ffc637', '#e2391f', '#fff4d9', '#17798a'] : [arma.municao, '#fff4d9'], a.x === 5 ? 46 : 8 + a.x * 4, alvo);
  }
  if (chefe && a) golpeNoChefe(a.x, alvo === chefe.pipoca);
  placar(); depoisDoTiro(a ? a.x : 0); sortearVento();
}
function marcar(alvo, r) {
  const marca = new THREE.Mesh(new THREE.CircleGeometry(alvo.raio * .045, 14), new THREE.MeshBasicMaterial({ color: '#3a1d2e' })), e = Math.max(.25, alvo.escala), giro = alvo.placa.rotation.z;
  marca.position.set((r.x * Math.cos(giro) + r.y * Math.sin(giro)) / e, (r.y * Math.cos(giro) - r.x * Math.sin(giro)) / e, .09); alvo.placa.add(marca); alvo.marcas.push(marca);
  if (alvo.marcas.length > 10) { const m = alvo.marcas.shift(); alvo.placa.remove(m); m.geometry.dispose(); m.material.dispose(); }
  alvo.marcas.forEach((m, i) => { m.position.z = .09 + i * .0004; });
}

function confete(p, cores, n, alvo) {
  if (calmo) n = Math.min(n, 6);
  const e = alvo.raio;
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(geoConfete, new THREE.MeshBasicMaterial({ color: cores[i % cores.length], side: THREE.DoubleSide }));
    m.scale.setScalar(e * (.06 + Math.random() * .07)); m.position.copy(p);
    const a = Math.random() * 7, v = e * (1 + Math.random() * 3);
    pedacos.push({ m, v: new THREE.Vector3(Math.cos(a) * v, Math.sin(a) * v + e * 1.5, Math.random() * e * 2), vida: .7 + Math.random() * .6, g: e * 6 }); mundo.cena.add(m);
  }
}

// ---------- Loja ----------
function vitrineArma(i) {
  idxLoja = (i + ARMAS.length) % ARMAS.length;
  const a = ARMAS[idxLoja], tem = prog.armas.includes(a.id), usa = prog.arma === a.id;
  if (modeloLoja) { vitrine.remove(modeloLoja); modeloLoja.traverse(o => o.geometry?.dispose()); }
  modeloLoja = criarArma(a); modeloLoja.rotation.y = 1.1; vitrine.add(modeloLoja);
  vitrine.background = new THREE.Color(a.fundo);
  $('nomeArma').textContent = a.nome; $('textoArma').textContent = a.texto; $('contaArma').textContent = `${idxLoja + 1} de ${ARMAS.length}`;
  $('poderArma').hidden = !a.poder; $('poderArma').textContent = a.poderTexto || '';
  $('atributos').innerHTML = [['Mira', a.mira], ['Firmeza', a.firmeza], ['Precisão', a.precisao], ['Velocidade', a.velocidade]]
    .map(([n, v]) => `<dt>${n}</dt><dd role="img" aria-label="${v} de 10"><i style="width:${v * 10}%"></i></dd>`).join('');
  const b = $('comprar'); b.disabled = usa || (!tem && prog.moedas < a.preco);
  b.textContent = usa ? 'Em uso' : tem ? 'Usar esta' : prog.moedas >= a.preco ? `Comprar por ${num(a.preco)}` : `Faltam ${num(a.preco - prog.moedas)} moedas`;
}
$('abrirLoja').addEventListener('click', () => { if (voando) return; Som.ligar(); voltarPara = tela; vitrineArma(ARMAS.findIndex(a => a.id === prog.arma)); irPara('loja'); });
$('fecharLoja').addEventListener('click', () => { if (voltarPara === 'jogo') botoesDistancia(); irPara(voltarPara); });
$('anterior').addEventListener('click', () => vitrineArma(idxLoja - 1));
$('proxima').addEventListener('click', () => vitrineArma(idxLoja + 1));
$('comprar').addEventListener('click', () => {
  const a = ARMAS[idxLoja];
  if (!prog.armas.includes(a.id)) { if (prog.moedas < a.preco) return; prog.moedas -= a.preco; prog.armas.push(a.id); Som.compra(); }
  equipar(a.id); vitrineArma(idxLoja); placar();
});
$('mapaAnterior').addEventListener('click', () => mostrarMapa(iMapa - 1));
$('mapaProximo').addEventListener('click', () => mostrarMapa(iMapa + 1));
$('treino').addEventListener('click', () => { Som.ligar(); treino(); });
$('sair').addEventListener('click', () => mostrarMapa(iMapa));
$('fimMapas').addEventListener('click', () => mostrarMapa(iMapa));

// ---------- Entradas: pointerdown para não atrasar o tiro ----------
$('atirar').addEventListener('pointerdown', e => { e.preventDefault(); Som.ligar(); atirar(); });
$('mirar').addEventListener('pointerdown', e => { e.preventDefault(); Som.ligar(); mirar(); });
for (const [id, f] of [['atirar', atirar], ['mirar', () => mirar()]]) $(id).addEventListener('click', e => { if (e.detail === 0) f(); }); // teclado e leitor de tela
addEventListener('keydown', e => {
  if (e.repeat || e.target.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return;
  if (e.key === ' ') atirar(); if (e.key === 'm') mirar(); if (e.key === 'Escape' && tela === 'loja') $('fecharLoja').click();
});
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('pointerup', () => Som.ligar()); // iOS só libera som no fim do toque
$('jogar').addEventListener('click', () => { Som.ligar(); mostrarMapa(iMapa); });

// ---------- Laço ----------
function passo(dt) {
  const mapa = MAPAS[iMapa], jogando = tela === 'jogo', d = desafio;
  tempo += dt;
  if (d && jogando) {
    if (d.modo === 'relogio' && d.valendo && d.resta > 0) { const s = Math.ceil(d.resta); d.resta = Math.max(0, d.resta - dt); if (Math.ceil(d.resta) !== s) atualizarMissao(); if (d.resta === 0 && !voando) { d.acabou = true; d.espera = .5; } }
    if (d.acabou && (d.espera -= dt) <= 0) return terminar();
  }
  // Poder do Relógio Cuco: mira e alvo em câmera lenta, cronômetro não
  if (lento > 0) lento -= dt;
  const dj = lento > 0 ? dt * .45 : dt;
  mundo.animar(tempo, dj, jogando && !chefe ? dist : -1, d ? d.forca : 1, vento, d && d.modo === 'semerrar' ? .9 ** d.pontos : 1);
  if (chefe) { const ev = chefe.atualizar(dj, tempo, jogando && d && d.valendo && !d.acabou); if (ev) eventoDoChefe(ev); }
  if (recarga > 0) { recarga = Math.max(0, recarga - dt); $('atirar').style.setProperty('--carga', recarga / fis.recarga); }
  abertura += ((mirando ? 1 : 0) - abertura) * (1 - Math.exp(-dt * 13)); if (abertura < .002) abertura = 0;
  coice *= Math.exp(-dt * 6); coiceArma *= Math.exp(-dt * 9);

  const alvo = alvoAtual(), q = 1 - Math.exp(-dt * 6);
  let [ty, tp] = direcao(alvo);
  if (tela === 'mapas') { ty = Math.sin(tempo * .15) * .16; tp = largura < altura ? -.26 : 0; if (largura >= altura) ty -= .2; }
  yaw += (ty - yaw) * q; pitch += (tp - pitch) * q;

  // Balanço em "oito": cruza o centro duas vezes por volta, com pequenas variações para não virar decoreba.
  fase += dj * fis.ritmo * (1 + .25 * Math.sin(tempo * .7));
  const A = fis.balanco * (mapa.balanco || 1) * abertura * (1 + .15 * Math.sin(tempo * .9));
  const sx = A * Math.sin(fase) + A * .07 * Math.sin(tempo * 2.3);
  const sy = A * (mapa.formaY || .62) * Math.sin(fase * 2 + .35 * Math.sin(tempo * .5)) + A * (mapa.formaY ? .02 : .07) * Math.cos(tempo * 1.9);
  const solto = (1 - abertura) * (calmo ? 0 : .006);
  cam.rotation.set(pitch + sy + Math.sin(tempo * 1.1) * solto + coice * .035 * abertura - (jogando ? (1 - abertura) * .035 : 0), yaw + sx + Math.sin(tempo * .8) * solto, 0);

  // Zoom da arma, limitado para o alvo caber na luneta
  const meia = tan(baseFov * rad / 2), raioTela = meia * Math.min(largura * .47, altura * .33) / (altura / 2);
  const zoom = Math.max(1, Math.min(fis.zoom, raioTela * .92 / (alvo.raio * (1 + (mapa.alcance || 0)) / alvo.m)));
  zoomAtual += (zoom - zoomAtual) * (abertura < .1 ? 1 : 1 - Math.exp(-dt * 9));
  cam.fov = 2 * Math.atan(meia / (1 + (zoomAtual - 1) * abertura)) / rad; cam.updateProjectionMatrix();

  $('luneta').style.opacity = Math.min(1, Math.max(0, (abertura - .55) / .35));
  modelo.visible = abertura < .75 && jogando;
  modelo.position.set(.13 * (1 - abertura), -.2 + abertura * .06 + Math.sin(tempo * 1.6) * .004, -.95 + coiceArma * .12);
  modelo.rotation.set(.12 + coiceArma * .3, .3 * (1 - abertura), 0);

  if (voando) {
    voando.t += dt; const k = Math.min(1, voando.t / voando.dur);
    voando.balas.forEach(b => b.m.position.lerpVectors(b.ini, b.fim, k));
    if (k === 1) { const v = voando; voando = null; chegar(v); }
  }
  for (let i = pedacos.length; i--;) {
    const p = pedacos[i]; p.vida -= dt;
    if (p.vida <= 0) { mundo.cena.remove(p.m); p.m.material.dispose(); pedacos.splice(i, 1); continue; }
    p.v.y -= p.g * dt; p.m.position.addScaledVector(p.v, dt); p.m.rotation.x += dt * 9; p.m.rotation.y += dt * 7;
  }
}
// Se o aparelho não acompanha, baixa a resolução aos poucos em vez de travar
let nitidez = renderer.getPixelRatio(), somaQ = 0, nQ = 0;
function regular(ms) {
  if (ms > 100 || nitidez <= 1) return;
  somaQ += ms; if (++nQ < 90) return;
  if (somaQ / nQ > 24) { nitidez = Math.max(1, nitidez - .35); renderer.setPixelRatio(nitidez); ajustar(); }
  somaQ = nQ = 0;
}
let antes = performance.now();
function quadro(t) {
  requestAnimationFrame(quadro);
  regular(t - antes);
  const dt = Math.min(.05, Math.max(0, (t - antes) / 1000)); antes = t;
  passo(dt);
  if (tela !== 'loja') renderer.render(mundo.cena, cam);
  else { modeloLoja.rotation.y += dt * .7; renderer.render(vitrine, camLoja); }
}

carregarMapa(prog.mapa); equipar(prog.arma); botoesDistancia(); placar();
[yaw, pitch] = direcao(mundo.alvos[dist]);
$('carregando').hidden = true; $('jogar').hidden = false;
requestAnimationFrame(quadro);

// Para testes no console
window.pipoco = { prog, cam, renderer, atirar, mirar, passo, equipar, mostrarMapa, iniciarFase, treino, avaliar, get mundo() { return mundo; }, get dist() { return dist; }, get alvo() { return alvoAtual(); }, get chefe() { return chefe; }, get desafio() { return desafio; }, get tela() { return tela; }, get pronto() { return recarga <= 0 && !voando && abertura > .9; } };
}
