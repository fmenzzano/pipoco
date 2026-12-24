# Pipoco

Jogo 3D de tiro ao alvo para celular, com armas de brinquedo. Roda no navegador, sem instalação.

## Como jogar

1. Escolha a distância.
2. Toque em **Mirar**: a luneta abre e a mira balança.
3. Toque em **Atirar** quando o centro do alvo passar pela cruz.
4. Junte moedas e compre armas na **Loja**.

Prêmio = valor da distância × anel acertado. Acertos seguidos somam até +50%.

| Distância | 10 m | 20 m | 35 m | 60 m | 100 m |
|---|---|---|---|---|---|
| Valor | 10 | 20 | 30 | 50 | 100 |

Anéis, de fora para dentro: ×1, ×2, ×3, ×5.

## Rodar no computador

```
node servidor.js
```

Abra http://localhost:5180. Teclado: `M` mira, `Espaço` atira.

## Onde mexer

- `js/armas.js`: armas, preços, atributos e modelos 3D
- `js/mundo.js`: distâncias, valores, anéis e cenário
- `js/jogo.js`: mira, tiro, loja e progresso (salvo no aparelho)
- `js/som.js`: sons sintetizados

Usa Three.js r128, carregado de CDN.
