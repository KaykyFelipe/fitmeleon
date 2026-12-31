# Tabela de alimentos

Gera `src/nutrition/food-list.ts` (os alimentos, com medidas e marcas) e `src/nutrition/barcodes.json` (código de barras → alimento, marca e valores).

| Arquivo | O que é |
|---|---|
| `lista.txt` | Os alimentos do app: nome simples, de onde vêm os valores, medidas caseiras, desenho e o que contém |
| `marcas.txt` | Quais produtos de mercado entram em cada alimento |
| `nomes-de-marcas.txt` | As marcas que aparecem na escolha, com o nome escrito certo |
| `filtra-marcas.py` | Separa os produtos brasileiros do arquivo aberto do Open Food Facts |
| `gerar.py` | Junta tudo |
| `para-a-ia.mts` | Tira da tabela a lista curta do servidor da IA (`ponte/alimentos.json`) |
| `desenhos/` | Os desenhos dos alimentos, em código (`comida.js`), e o que os transforma em imagem (`assa.cjs`) |

## Refazer

Em uma pasta fora do repositório, deixe:

- `taco.csv`: [TACO, 4ª edição](https://www.nepa.unicamp.br/taco/) (NEPA/Unicamp), com número, grupo, nome, umidade, kcal, kJ, proteína, gordura, colesterol, carboidrato e fibra;
- `usda.pkl`: USDA SR Legacy (domínio público), dicionário `id → (descrição, [kcal, proteína, carboidrato, gordura, fibra])`;
- `br.csv`: saída de `filtra-marcas.py`, que lê o [arquivo aberto do Open Food Facts](https://world.openfoodfacts.org/data) pela entrada padrão. Não usar a busca do site em massa: eles pedem o arquivo.

```bash
python3 gerar.py <pasta> v
```

```bash
node desenhos/assa.cjs
```

```bash
node para-a-ia.mts
```

## Cuidados

- Um produto só entra quando o rótulo fecha: as calorias batem com proteína, carboidrato e gordura.
- Os valores vindos das marcas são a mediana dos produtos. Precisam de revisão de um nutricionista (CRN), como o resto da tabela.
- Os dados do Open Food Facts têm licença [ODbL](https://opendatacommons.org/licenses/odbl/1-0/): o crédito fica em Configurações → Créditos, e a tabela derivada segue a mesma licença.
