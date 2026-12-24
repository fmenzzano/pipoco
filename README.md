# Pipoco

Jogo 3D de tiro ao alvo para celular, com armas de brinquedo. Roda no navegador, sem instalação.

## Como jogar

1. Escolha um mapa e uma fase, ou o treino livre.
2. Toque em **Mirar**: a luneta abre e a mira balança.
3. Toque em **Atirar** quando o centro do alvo passar pela cruz.
4. Junte moedas e compre armas na **Loja**.

Prêmio = valor da distância × anel acertado × prêmio do mapa. Acertos seguidos somam até +50%.

| Distância | 10 m | 20 m | 35 m | 60 m | 100 m |
|---|---|---|---|---|---|
| Valor | 10 | 20 | 30 | 50 | 100 |

Anéis, de fora para dentro: ×1, ×2, ×3, ×5.

## Mapas

| Mapa | Mecânica | Abre com |
|---|---|---|
| Trigal da Feira | alvos parados | 0 estrelas |
| Baía do Balanço | alvos deslizam na maré | 6 estrelas |
| Cânion do Assopro | o vento desvia o tiro | 15 estrelas |
| Parque do Susto | alvos somem e voltam em outro lugar | 26 estrelas |
| Lua de Queijo | alvos em órbita e meteoros que bloqueiam | 38 estrelas |

Cada mapa tem 6 fases, com até 3 estrelas cada. Modos: Pontaria, Relógio, Só mosca, Percurso e Sem errar.

## Rodar no computador

```
node servidor.js
```

Abra http://localhost:5180. Teclado: `M` mira, `Espaço` atira.

## Onde mexer

- `js/armas.js`: armas, preços, atributos e modelos 3D
- `js/mapas.js`: mapas, mecânicas, fases e metas
- `js/mundo.js`: distâncias, valores, anéis e base dos cenários
- `js/jogo.js`: mira, tiro, fases, loja e progresso (salvo no aparelho)
- `js/som.js`: sons sintetizados

Usa Three.js r128, carregado de CDN.
