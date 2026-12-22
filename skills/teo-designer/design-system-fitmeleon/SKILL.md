---
name: design-system-fitmeleon
description: Tokens e regras visuais do FitMeleon (cores por modalidade, tipografia, espaçamento, componentes e mascote). Use antes de desenhar ou revisar qualquer tela.
---
# Design System FitMeleon

## Cores por modalidade (tema dinâmico)
| Modalidade | Token | Cor base (ajustar após teste de contraste) | Ícone |
|---|---|---|---|
| Casa | `mode.home` | #3DBE4A verde | casa |
| Corrida | `mode.run` | #3B82F6 azul | tênis |
| Crossfit | `mode.crossfit` | #EF4444 vermelho | kettlebell |
| Academia | `mode.gym` | #8B5CF6 roxo | halter |
| Dieta | `mode.diet` | #F59E0B laranja | prato |

- Fundo base: preto/grafite (#0B0B0C, #17171A). Texto: branco e cinzas.
- Dieta atravessa todas as modalidades: aparece como uma camada ou aba, não como um "esporte".
- **Nunca comunique só por cor:** sempre cor + ícone + nome.

## Tipografia e espaço
- Uma família sans-serif legível (ex.: Inter). Escala: 12 / 14 / 16 / 20 / 24 / 32.
- Espaçamento em múltiplos de 4. Área de toque mínima de 44×44 pt.

## Mascote
- O camaleão muda de cor ao trocar de modalidade (animação de 300 a 500 ms).
- Reações: comemoração de meta, sequência de dias, incentivo após uma falta. Nunca culpa nem vergonha.

## Estados obrigatórios de toda tela
Padrão, carregando, vazio, erro, sem internet.

Ao propor um token novo, registre aqui e avise @Nina.
