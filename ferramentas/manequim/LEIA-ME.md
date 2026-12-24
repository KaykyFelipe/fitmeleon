# Manequim dos exercícios

Gera as imagens de `assets/moves`, `assets/body` e `assets/gear`, e os índices delas em `src/workouts`. O app não usa nada daqui: só as imagens prontas.

## Exercício novo

1. Ponha o exercício em `src/workouts/catalog.ts`.
2. Crie a pose dele em `moves.py`, copiando a de um parecido. Ela diz onde ficam mãos, pés e tronco no começo e no fim, qual é o aparelho e de que lado a câmera olha.
3. Rode, com Python 3.13 e o Node do projeto:

```bash
bash ferramentas/manequim/gerar.sh
```

Cada exercício leva cerca de um minuto. Na primeira vez, o comando também baixa o Blender para Python (ocupa cerca de 1 GB) e o corpo.

4. Rode os testes: um deles confere se todo exercício do catálogo tem imagem.

Para refazer um que já existe, passe o `id` dele. `corpo` refaz o corpo da escolha de músculos, e `aparelhos`, os equipamentos dos filtros. O quadro que aparece parado nas listas se escolhe em `still.json`, de 0 (começo) a 1 (fim).

## Os arquivos

| Arquivo | O que faz |
|---|---|
| `man.py` | O corpo, os ossos e a conta que leva mãos e pés ao lugar certo |
| `gear.py` | Barras, halteres, bancos, polia, máquinas |
| `moves.py` | As 109 poses |
| `look.py`, `frame.py`, `bake.py` | Luz, materiais, músculos acesos e câmera |
| `final.py`, `body.py`, `equip.py` | Desenham os quadros em `out/` |
| `pack.py`, `packbody.py`, `gearpack.py`, `index.py` | Juntam os quadros e escrevem os índices |

## Licença

O corpo e os pesos dos ossos vêm do MakeHuman e do MPFB, em domínio público (CC0). As poses, os aparelhos e a luz são do Fitmeleon.

As poses mostram a ideia do movimento e ainda precisam da revisão de um profissional de educação física.
