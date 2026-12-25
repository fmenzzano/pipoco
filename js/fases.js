// Trilha: 50 fases, 10 por mapa. A 10ª de cada mapa é o chefão.
// Fase comum: 10 tiros. [distâncias (posição em DISTANCIAS), velocidade, [mínimo para passar, 2 estrelas, 3 estrelas], arma recomendada]
// Se tem mais de uma distância, ela muda a cada tiro. Chefão: { vida, vel, arma }
const TIROS = 10;
const TABELA = [
  [ // Trigal da Feira
    [[0], .8, [15, 30, 44], 'estalinho'], [[0], 1, [15, 27, 38], 'estalinho'], [[1], .9, [15, 25, 34], 'estalinho'],
    [[0, 1], 1, [19, 29, 38], 'ervilha'], [[1], 1.15, [17, 25, 32], 'ervilha'], [[2], 1, [16, 22, 27], 'ervilha'],
    [[1, 2], 1.1, [21, 28, 34], 'chinelo'], [[2], 1.2, [19, 25, 31], 'chinelo'], [[0, 1, 2, 3], 1.2, [22, 28, 34], 'chinelo'],
    { vida: 24, vel: .9, arma: 'chinelo' }
  ],
  [ // Baía do Balanço
    [[0], .9, [22, 32, 41], 'chinelo'], [[1], .9, [20, 28, 35], 'chinelo'], [[0, 1], 1, [21, 30, 38], 'bananuda'],
    [[1], 1.1, [21, 29, 36], 'bananuda'], [[2], 1, [20, 27, 33], 'bananuda'], [[1, 2], 1.1, [20, 27, 33], 'bananuda'],
    [[2], 1.2, [21, 27, 33], 'pipocador'], [[0, 1, 2, 3], 1.2, [24, 31, 37], 'pipocador'], [[3], 1.25, [17, 22, 26], 'pipocador'],
    { vida: 30, vel: 1, arma: 'pipocador' }
  ],
  [ // Cânion do Assopro
    [[1], .8, [28, 38, 47], 'pipocador'], [[2], .9, [26, 36, 45], 'pipocador'], [[1, 2], 1, [28, 37, 46], 'pipocador'],
    [[2], 1.1, [29, 38, 47], 'soda'], [[1, 2, 3], 1.1, [28, 37, 45], 'soda'], [[3], 1.1, [24, 31, 38], 'soda'],
    [[2, 3], 1.2, [30, 38, 45], 'abacaxi'], [[1, 2, 3, 4], 1.25, [31, 38, 45], 'abacaxi'], [[4], 1.2, [23, 28, 33], 'abacaxi'],
    { vida: 38, vel: 1.05, arma: 'abacaxi' }
  ],
  [ // Parque do Susto
    [[0], .9, [21, 28, 35], 'abacaxi'], [[1], .95, [23, 30, 36], 'abacaxi'], [[0, 1], 1, [21, 27, 33], 'cuco'],
    [[2], 1, [20, 25, 30], 'cuco'], [[1, 2], 1.1, [23, 29, 34], 'cuco'], [[2], 1.15, [21, 27, 32], 'cuco'],
    [[3], 1.1, [21, 26, 31], 'trombone'], [[0, 1, 2, 3], 1.2, [23, 28, 32], 'trombone'], [[3], 1.25, [22, 26, 30], 'trombone'],
    { vida: 34, vel: 1.1, arma: 'trombone' }
  ],
  [ // Lua de Queijo
    [[0], .9, [23, 30, 37], 'trombone'], [[1], 1, [22, 29, 35], 'trombone'], [[0, 1, 2], 1.05, [25, 31, 37], 'trombone'],
    [[2], 1.1, [21, 27, 32], 'trombone'], [[1, 2], 1.15, [24, 30, 35], 'trombone'], [[3], 1.15, [21, 26, 30], 'trombone'],
    [[2, 3], 1.25, [24, 29, 33], 'ima'], [[1, 2, 3, 4], 1.3, [25, 30, 34], 'ima'], [[4], 1.35, [23, 28, 32], 'ima'],
    { vida: 42, vel: 1.2, arma: 'ima' }
  ]
];
const FASES = TABELA.flatMap((lista, mapa) => lista.map((f, i) => {
  const base = { n: mapa * 10 + i + 1, mapa, i };
  return Array.isArray(f) ? { ...base, dists: f[0], vel: f[1], metas: f[2], arma: f[3] } : { ...base, ...f, chefe: true, dists: [1], metas: [1, 2, 3] };
}));

// Experiência: cada nível pede 60 a mais que o anterior
function nivelDe(xp) { let nivel = 1, pede = 100; while (xp >= pede) { xp -= pede; nivel++; pede += 60; } return { nivel, tem: xp, pede }; }

// Desenhos que decoram a trilha
const ENFEITES = [
  '<path d="M44 96 48 45H56L60 96Z" fill="#fff4d9"/><path d="M52 45 20 20 27 13ZM52 45 84 20 77 13ZM52 45 20 70 27 77ZM52 45 84 70 77 77Z" fill="#e2391f"/><circle cx="52" cy="45" r="5" fill="#3a1d2e"/>',
  '<path d="M48 10V72" stroke="#7a4526" stroke-width="4"/><path d="M52 12Q86 44 84 66H52Z" fill="#fff"/><path d="M44 24Q22 48 20 66H44Z" fill="#ffc637"/><path d="M12 72H90Q82 92 66 92H34Q18 92 12 72Z" fill="#e2391f"/>',
  '<path d="M42 96V22a9 9 0 0 1 18 0V96Z" fill="#2f7a55"/><path d="M42 66H28a8 8 0 0 1-8-8V44M60 56H74a8 8 0 0 0 8-8V34" fill="none" stroke="#2f7a55" stroke-width="12" stroke-linecap="round"/><circle cx="51" cy="13" r="6" fill="#ff6f8f"/>',
  '<path d="M18 92V48a33 33 0 0 1 66 0V92L73 80 62 92 51 80 40 92 29 80Z" fill="#f3efff"/><circle cx="40" cy="46" r="6" fill="#231a4a"/><circle cx="62" cy="46" r="6" fill="#231a4a"/><ellipse cx="51" cy="62" rx="6" ry="8" fill="#231a4a"/>',
  '<path d="M8 84V60L70 18Q92 34 92 60V84Z" fill="#ffd85e"/><path d="M8 60H92V84H8Z" fill="#f0b93a"/><circle cx="34" cy="72" r="7" fill="#c4912f"/><circle cx="68" cy="70" r="9" fill="#c4912f"/><circle cx="66" cy="42" r="7" fill="#e0a838"/>'
];
