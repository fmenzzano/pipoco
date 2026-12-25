# Pipoco

Jogo 3D de tiro ao alvo para celular, com armas de brinquedo. Roda no navegador, sem instalação.

## Como jogar

1. Toque na sua fase na trilha, ou no treino livre.
2. Toque em **Mirar**: a luneta abre e a mira balança.
3. Toque em **Atirar** quando o centro do alvo passar pela cruz.
4. Junte moedas e compre armas na **Loja**.

Prêmio = valor da distância × anel acertado × prêmio do mapa. Acertos seguidos somam até +50%.

| Distância | 10 m | 20 m | 35 m | 60 m | 100 m |
|---|---|---|---|---|---|
| Valor | 10 | 20 | 30 | 50 | 100 |

Anéis, de fora para dentro: ×1, ×2, ×3, ×5.

## Trilha

São 50 fases numa trilha só, 10 por cenário. Cada fase dá 10 tiros e pede um mínimo de pontos: não atingiu, repete. A 10ª de cada cenário é o chefão, e vencê-lo abre o próximo.

| Fases | Cenário | Mecânica |
|---|---|---|
| 1 a 10 | Trigal da Feira | alvos parados |
| 11 a 20 | Baía do Balanço | alvos deslizam na maré |
| 21 a 30 | Cânion do Assopro | o vento desvia o tiro |
| 31 a 40 | Parque do Susto | alvos somem e voltam em outro lugar |
| 41 a 50 | Lua de Queijo | alvos em órbita e meteoros que bloqueiam |

## Rodar no computador

```
node servidor.js
```

Abra http://localhost:5180. Teclado: `M` mira, `Espaço` atira.

## Onde mexer

- `js/armas.js`: armas, preços, atributos e modelos 3D
- `js/fases.js`: as 50 fases, metas, velocidade, arma ideal e experiência
- `js/mapas.js`: cenários e mecânicas
- `js/chefe.js`: o chefão Barão Milhão
- `js/mundo.js`: distâncias, valores, anéis e base dos cenários
- `js/jogo.js`: mira, tiro, fases, loja e progresso (salvo no aparelho)
- `js/som.js`: sons sintetizados

Usa Three.js r128, carregado de CDN.
