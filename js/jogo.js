{
const $ = id => document.getElementById(id), corpo = document.body;
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const num = n => n.toLocaleString('pt-BR');
const icones = n => [1, 2, 3].map(i => i <= n ? '<b>★</b>' : '★').join('');

// ---------- Progresso (fica neste aparelho) ----------
const CHAVE = 'pipoco.v1';
const prog = { moedas: 0, armas: ['estalinho'], arma: 'estalinho', dist: 0, xp: 0, fases: {} };
try {
  const s = JSON.parse(localStorage.getItem(CHAVE)) || {};
  if (Number.isFinite(s.moedas) && s.moedas >= 0) prog.moedas = Math.floor(s.moedas);
  if (Array.isArray(s.armas)) prog.armas = ARMAS.filter(a => !a.preco || s.armas.includes(a.id)).map(a => a.id);
  if (prog.armas.includes(s.arma)) prog.arma = s.arma;
  if (DISTANCIAS[s.dist]) prog.dist = s.dist;
  if (Number.isFinite(s.xp) && s.xp >= 0) prog.xp = Math.floor(s.xp);
  const guardar = (n, v) => { if (v >= 1 && v <= 3) prog.fases[n] = Math.floor(v); };
  if (s.fases) FASES.forEach(f => guardar(f.n, s.fases[f.n]));
  else if (s.estrelas) MAPAS.forEach((m, i) => { for (let k = 0; k < 7; k++) guardar(i * 10 + (k === 6 ? 10 : k + 1), s.estrelas[m.id + k]); }); // versão com 6 fases por mapa
} catch {}
const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(prog)); } catch {} };
const aberta = n => n === 1 || !!prog.fases[n - 1] || !!prog.fases[n];
const atual = () => (FASES.find(f => aberta(f.n) && !prog.fases[f.n]) || FASES[FASES.length - 1]).n;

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
let mundo, iMapa = -1, tela = 'intro', voltarPara = 'trilha', faseVista = null;
let arma, fis, modelo, mirando = false, abertura = 0, recarga = 0, combo = 0, coice = 0, coiceArma = 0;
let fase = Math.random() * 6, tempo = 0, yaw = 0, pitch = 0, voando = null, modeloLoja, idxLoja = 0;
let dist = prog.dist, vento = 0, lento = 0, chefe = null, zoomAtual = 1, desafio = null; // desafio = fase em andamento; null = treino livre
const tan = Math.tan, rad = Math.PI / 180;
const alvoAtual = () => chefe ? chefe.alvo : mundo.alvos[dist];
const direcao = a => { const v = a.centro.clone().sub(OLHO); return [Math.atan2(-v.x, -v.z), Math.atan2(v.y, Math.hypot(v.x, v.z))]; };
const pedacos = [], geoConfete = new THREE.PlaneGeometry(1, .7);

function irPara(t) {
  $('aviso').classList.remove('on'); if (t !== 'jogo') soltarMira();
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
  const nv = nivelDe(prog.xp); $('nivel').firstElementChild.textContent = 'Nível ' + nv.nivel; $('xpBarra').style.width = nv.tem / nv.pede * 100 + '%';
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

// ---------- Trilha ----------
const PASSO_NO = 84, PE = 172, ALT = 1010; // altura de cada mapa na trilha
const noX = n => 50 + 29 * Math.sin(n * 1.05), noY = i => ALT - PE - i * PASSO_NO;
function desenharTrilha() {
  const eu = atual();
  $('faixas').innerHTML = MAPAS.map((m, k) => {
    const n0 = k * 10 + 1, livre = aberta(n0), pts = [[noX(n0 - 1), ALT + 82], ...Array.from({ length: 10 }, (_, i) => [noX(n0 + i), noY(i)]), [noX(n0 + 10), -PE]];
    if (!k) pts.shift(); if (k === MAPAS.length - 1) pts.pop();
    const enfeites = [1, 3, 5, 7].map(i => { const x = noX(n0 + i) > 50 ? 4 : 72; return `<svg class="enfeite" viewBox="0 0 100 100" style="left:${x}%;top:${noY(i) - 46}px" aria-hidden="true">${ENFEITES[k]}</svg>`; }).join('');
    const nos = FASES.slice(n0 - 1, n0 + 9).map((f, i) => {
      const e = prog.fases[f.n] || 0, ab = aberta(f.n);
      return `<button data-n="${f.n}" class="no${f.chefe ? ' chefao' : ''}${e ? ' feita' : ab ? ' vez' : ' presa'}" style="left:${noX(f.n)}%;top:${noY(i)}px" aria-label="Fase ${f.n}${f.chefe ? ', chefão' : ''}, ${e ? e + ' de 3 estrelas' : ab ? 'aberta' : 'fechada'}">${f.n}${f.chefe ? '<small>Chefão</small>' : ''}${e ? `<span class="est">${icones(e)}</span>` : ''}</button>`;
    }).join('');
    return `<section class="faixa" style="height:${ALT}px;background:linear-gradient(to top,${m.chao} 0 150px,${m.ceu[0]} 150px,${m.ceu[1]} 55%,${m.ceu[2]})">
      <svg class="caminho" viewBox="0 0 100 ${ALT}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts.map(p => p.map(v => v.toFixed(1)).join()).join(' ')}"/></svg>${enfeites}${nos}
      <div class="placaMapa"><h2>${m.nome}</h2><p>${livre ? m.mecanica : `Vença o chefão da fase ${n0 - 1} para abrir.`}</p>${livre ? `<button data-treino="${k}">Treino livre ×${m.premio.toLocaleString('pt-BR')}</button>` : ''}</div></section>`;
  }).reverse().join('');
  return eu;
}
function posicao(n) { const f = FASES[n - 1]; return [noX(n), (MAPAS.length - 1 - f.mapa) * ALT + noY(f.i)]; }
function porPino(n) { const [x, y] = posicao(n); $('pino').style.left = x + '%'; $('pino').style.top = y + 'px'; }
let tAvanco;
function mostrarTrilha(de) {
  clearTimeout(tAvanco); desafio = null; combo = 0; limparTiro();
  const eu = desenharTrilha(), rola = $('trilha'); irPara('trilha');
  $('pino').style.transition = 'none'; porPino(de || eu); void $('pino').offsetWidth; $('pino').style.transition = '';
  rola.scrollTop = 90 + posicao(de || eu)[1] - rola.clientHeight * .55;
  if (de && de !== eu) { // o pino sobe para a fase nova e ela abre sozinha
    tAvanco = setTimeout(() => { porPino(eu); rola.scrollTo({ top: 90 + posicao(eu)[1] - rola.clientHeight * .55, behavior: calmo ? 'auto' : 'smooth' }); tAvanco = setTimeout(() => verFase(eu), 1300); }, 350);
  }
}
$('trilha').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; Som.ligar(); clearTimeout(tAvanco);
  if (b.dataset.treino) { limparTiro(); carregarMapa(+b.dataset.treino); return treino(); }
  const n = +b.dataset.n; if (aberta(n)) verFase(n); else avisar(`Passe a fase ${n - 1} para abrir esta`);
});

// Cartão da fase: o que fazer, com que arma e quanto precisa
function verFase(n) {
  clearTimeout(tAvanco); limparTiro(); desafio = null; combo = 0;
  const f = faseVista = FASES[n - 1], m = MAPAS[f.mapa]; carregarMapa(f.mapa); dist = f.dists[0];
  $('pTitulo').textContent = f.chefe ? `Fase ${n}: chefão ${CHEFE}` : `Fase ${n}`;
  $('pMapa').textContent = `${m.nome}. ${m.mecanica}`;
  $('pMeta').innerHTML = f.chefe ? '<b>Zere a vida dele</b><span>Derrube as pipocas que ele atira. Você tem 3 vidas.</span>' : `<b>Faça ${f.metas[0]} pontos</b><span>com ${TIROS} tiros para passar de fase</span>`;
  $('pAneis').hidden = !!f.chefe;
  const ms = f.dists.map(i => DISTANCIAS[i].m); $('pDist').textContent = f.chefe ? '24 m' : ms.length > 1 ? `${ms[0]} a ${ms[ms.length - 1]} m, muda a cada tiro` : ms[0] + ' m';
  $('pVel').style.width = Math.min(100, (f.vel - .6) / .8 * 100) + '%';
  const a = ARMAS.find(x => x.id === f.arma), tem = prog.armas.includes(a.id), usa = prog.arma === a.id, melhor = ARMAS.findIndex(x => x.id === prog.arma) > ARMAS.indexOf(a), b = $('pArma');
  $('pArmaNome').textContent = a.nome; b.disabled = usa || melhor;
  b.textContent = usa ? 'Em uso' : melhor ? 'A sua é melhor' : tem ? 'Usar' : prog.moedas >= a.preco ? 'Comprar por ' + num(a.preco) : `Faltam ${num(a.preco - prog.moedas)}`;
  b.onclick = () => { if (tem) { equipar(a.id); verFase(n); } else abrirLoja(a.id); };
  irPara('preparo');
}

function entrar() {
  limparTiro(); combo = 0; recarga = 0; sortearVento();
  if (desafio?.chefe) { chefe = criarChefe(mundo, desafio.vida, desafio.vel); Som.chefe(); }
  irPara('jogo'); [yaw, pitch] = direcao(alvoAtual());
}
function treino() { desafio = null; dist = prog.dist; botoesDistancia(); entrar(); avisar('Junte moedas à vontade. Aqui não se perde fase.', 3800); }
function iniciarFase(n) {
  if (!aberta(n)) return;
  const f = FASES[n - 1]; carregarMapa(f.mapa);
  desafio = { ...f, resta: TIROS, pontos: 0, passo: 0, ganho: 0, valendo: false, acabou: false, espera: 0 };
  dist = f.dists[0]; entrar();
  const topo = f.metas[2]; $('mMetas').innerHTML = chefe ? '' : f.metas.map((m, i) => `<em class="${i ? '' : 'min'}" style="left:${m / topo * 100}%">${i ? '★' : ''}</em>`).join('');
  atualizarMissao();
  avisar(chefe ? 'Acerte o ponto fraco e derrube as pipocas' : `Faça ${f.metas[0]} pontos em ${TIROS} tiros`, 4000);
}
function atualizarMissao() {
  $('missao').classList.toggle('luta', !!chefe);
  if (chefe) {
    $('mNome').textContent = CHEFE; $('mResta').innerHTML = [1, 2, 3].map(i => `<i class="vida${i > chefe.vidas ? ' foi' : ''}"></i>`).join('');
    $('mResta').setAttribute('aria-label', chefe.vidas + ' vidas'); $('mBarra').style.width = chefe.vida / chefe.max * 100 + '%'; return;
  }
  const d = desafio, passou = d.pontos >= d.metas[0]; $('mResta').removeAttribute('aria-label');
  $('mNome').textContent = passou ? `Fase ${d.n}: passou! ${d.pontos} pontos` : `Fase ${d.n}: ${d.pontos} de ${d.metas[0]} pontos`;
  $('mResta').textContent = `${d.resta} ${d.resta === 1 ? 'tiro' : 'tiros'}`;
  $('missao').classList.toggle('passou', passou);
  $('mBarra').style.width = Math.min(100, d.pontos / d.metas[2] * 100) + '%';
  [...$('mMetas').children].forEach((e, i) => e.classList.toggle('ok', d.pontos >= d.metas[i]));
}
function depoisDoTiro(x) {
  const d = desafio; if (!d || d.acabou || chefe) return;
  d.pontos += x; d.passo++; dist = d.dists[d.passo % d.dists.length];
  if (d.resta <= 0) { d.acabou = true; d.espera = .9; }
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
  const d = desafio, antes = prog.fases[d.n] || 0, n = d.metas.filter(x => d.pontos >= x).length, lutou = d.chefe, passou = n > 0, novo = passou && !antes;
  const bonusFase = Math.max(0, n - antes) * 60 * (d.mapa + 1) + (novo ? (lutou ? 1500 : 150) * (d.mapa + 1) : 0);
  const xp = lutou ? (passou ? 250 : 20) : d.pontos * 2 + (passou ? 40 : 0), nv0 = nivelDe(prog.xp).nivel;
  prog.xp += xp; const nv = nivelDe(prog.xp), subiu = nv.nivel > nv0, presente = subiu ? nv.nivel * 100 : 0;
  if (n > antes) prog.fases[d.n] = n;
  prog.moedas += bonusFase + presente; salvar();
  $('fimTitulo').textContent = lutou ? (passou ? `${CHEFE} derrotado!` : 'O Barão venceu') : passou ? `Passou da fase ${d.n}!` : 'Não foi desta vez';
  $('fimEstrelas').innerHTML = icones(n); $('fimEstrelas').setAttribute('aria-label', n + ' de 3 estrelas');
  const falta = d.metas[0] - d.pontos, prox = FASES[d.n];
  $('fimTexto').textContent = lutou ? (passou ? (novo && prox ? `Cenário novo aberto: ${MAPAS[prox.mapa].nome}!` : 'O Barão virou pipoca de novo.') : 'Derrube as pipocas antes que cheguem em você. Tente outra vez.')
    : passou ? `Você fez ${d.pontos} pontos. O mínimo era ${d.metas[0]}.` : `Você fez ${d.pontos} de ${d.metas[0]} pontos. ${falta === 1 ? 'Faltou 1' : 'Faltaram ' + falta}: repita a fase para continuar.`;
  $('fimGanhos').innerHTML = `<span><i class="moeda"></i>+${num(d.ganho + bonusFase + presente)}</span><span>+${xp} de experiência</span>`;
  $('fimNivel').textContent = subiu ? `Subiu para o nível ${nv.nivel}! Ganhou ${num(presente)} moedas` : `Nível ${nv.nivel}: faltam ${nv.pede - nv.tem} para o próximo`;
  $('fimXp').style.width = nv.tem / nv.pede * 100 + '%';
  const b = $('fimProxima'), outro = $('fimRepetir');
  b.textContent = !passou ? 'Repetir a fase' : prox ? `Ir para a fase ${prox.n}` : 'Ver a trilha';
  b.onclick = () => !passou ? iniciarFase(d.n) : novo && prox ? mostrarTrilha(d.n) : prox ? verFase(prox.n) : mostrarTrilha();
  outro.textContent = passou ? 'Repetir' : 'Trocar arma'; outro.onclick = () => passou ? iniciarFase(d.n) : verFase(d.n);
  if (passou) Som.fim(n); else Som.erro();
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
  if (!pesado) p.x += vento * alvo.raio * (.4 + .1 * alvo.i) * (desafio ? desafio.vel : 1);
  if (!pesado) for (const m of alvo.pedras) if (m.visible) { const q = cruzar(alvo, dir, m.position.z); if (Math.hypot(q.x - m.position.x, q.y - m.position.y) < alvo.raio * .42) return { bateu: true, local: q, d: 9 }; }
  let x = p.x - alvo.dx, y = p.y - cy, d = Math.hypot(x, y) / (alvo.raio * Math.max(.02, alvo.escala));
  if (arma.poder === 'ima' && d < 1.25) { x *= .6; y *= .6; d *= .6; }
  return { d: alvo.escala < .25 ? 9 : d, sumiu: alvo.escala < .25, local: p, x, y };
}

function atirar() {
  if (tela !== 'jogo' || recarga > 0 || voando || desafio && (desafio.acabou || desafio.resta <= 0)) return;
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
  if (desafio && !desafio.chefe) { desafio.resta--; atualizarMissao(); }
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
function abrirLoja(id) { if (voando) return; Som.ligar(); clearTimeout(tAvanco); voltarPara = tela; vitrineArma(ARMAS.findIndex(a => a.id === id)); irPara('loja'); }
$('abrirLoja').addEventListener('click', () => abrirLoja(prog.arma));
$('fecharLoja').addEventListener('click', () => { if (voltarPara === 'preparo') return verFase(faseVista.n); if (voltarPara === 'jogo') botoesDistancia(); irPara(voltarPara); });
$('anterior').addEventListener('click', () => vitrineArma(idxLoja - 1));
$('proxima').addEventListener('click', () => vitrineArma(idxLoja + 1));
$('comprar').addEventListener('click', () => {
  const a = ARMAS[idxLoja];
  if (!prog.armas.includes(a.id)) { if (prog.moedas < a.preco) return; prog.moedas -= a.preco; prog.armas.push(a.id); Som.compra(); }
  equipar(a.id); vitrineArma(idxLoja); placar();
});
$('sair').addEventListener('click', () => mostrarTrilha());
$('fimMapas').addEventListener('click', () => mostrarTrilha());
$('pJogar').addEventListener('click', () => { Som.ligar(); iniciarFase(faseVista.n); });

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
$('jogar').addEventListener('click', () => { Som.ligar(); mostrarTrilha(); });

// ---------- Laço ----------
function passo(dt) {
  const mapa = MAPAS[iMapa], jogando = tela === 'jogo', d = desafio;
  tempo += dt;
  if (d && jogando) {
    if (d.acabou && (d.espera -= dt) <= 0) return terminar();
  }
  // Poder do Relógio Cuco: mira e alvo em câmera lenta, cronômetro não
  if (lento > 0) lento -= dt;
  const dj = lento > 0 ? dt * .45 : dt;
  mundo.animar(tempo, dj, jogando && !chefe ? dist : -1, d ? d.vel : 1, vento);
  if (chefe) { const ev = chefe.atualizar(dj, tempo, jogando && d && d.valendo && !d.acabou); if (ev) eventoDoChefe(ev); }
  if (recarga > 0) { recarga = Math.max(0, recarga - dt); $('atirar').style.setProperty('--carga', recarga / fis.recarga); }
  abertura += ((mirando ? 1 : 0) - abertura) * (1 - Math.exp(-dt * 13)); if (abertura < .002) abertura = 0;
  coice *= Math.exp(-dt * 6); coiceArma *= Math.exp(-dt * 9);

  const alvo = alvoAtual(), q = 1 - Math.exp(-dt * 6);
  let [ty, tp] = direcao(alvo);
  if (tela === 'preparo') { ty = Math.sin(tempo * .15) * .16; tp = largura < altura ? -.26 : 0; if (largura >= altura) ty -= .2; }
  yaw += (ty - yaw) * q; pitch += (tp - pitch) * q;

  // Balanço em "oito": cruza o centro duas vezes por volta, com pequenas variações para não virar decoreba.
  fase += dj * fis.ritmo * (d ? d.vel : 1) * (1 + .25 * Math.sin(tempo * .7));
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
  if (tela === 'trilha') return; // a trilha cobre a tela toda
  if (tela !== 'loja') renderer.render(mundo.cena, cam);
  else { modeloLoja.rotation.y += dt * .7; renderer.render(vitrine, camLoja); }
}

carregarMapa(FASES[atual() - 1].mapa); equipar(prog.arma); botoesDistancia(); placar();
[yaw, pitch] = direcao(mundo.alvos[dist]);
$('carregando').hidden = true; $('jogar').hidden = false;
requestAnimationFrame(quadro);

// Para testes no console
window.pipoco = { prog, cam, renderer, atirar, mirar, passo, equipar, mostrarTrilha, verFase, iniciarFase, treino, avaliar, get mundo() { return mundo; }, get dist() { return dist; }, get alvo() { return alvoAtual(); }, get chefe() { return chefe; }, get desafio() { return desafio; }, get tela() { return tela; }, get pronto() { return recarga <= 0 && !voando && abertura > .9; } };
}
