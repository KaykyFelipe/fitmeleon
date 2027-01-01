# Tabela de alimentos

Gera `src/nutrition/food-list.ts` (os alimentos, com medidas e marcas) e `src/nutrition/barcodes.json` (código de barras → alimento, marca e valores).

| Arquivo | O que é |
|---|---|
| `lista.txt` | Os alimentos do app: nome simples, de onde vêm os valores, medidas caseiras, foto e o que contém |
| `marcas.txt` | Quais produtos de mercado entram em cada alimento |
| `nomes-de-marcas.txt` | As marcas que aparecem na escolha, com o nome escrito certo |
| `medidas-de-marcas.txt` | Medidas das marcas que fogem da medida comum do alimento, conferidas uma a uma: o punhado de M&M's, a lata de 269 ml do TNT |
| `por-codigo.txt` | Produtos com o nome pela metade no arquivo aberto, postos no alimento certo pelo código de barras |
| `filtra-marcas.py` | Separa os produtos vendidos no Brasil do arquivo aberto do Open Food Facts |
| `gerar.py` | Junta tudo |
| `para-a-ia.mts` | Tira da tabela a lista curta do servidor da IA (`ponte/alimentos.json`) |
| `fotos/` | De onde vem cada foto, com licença e autor (`fontes.json`), como cada uma é recortada (`receitas.txt`) e o que faz o adesivo (`fotos.py`) |

## Refazer

Em uma pasta fora do repositório, deixe:

- `taco.csv`: [TACO, 4ª edição](https://www.nepa.unicamp.br/taco/) (NEPA/Unicamp), com número, grupo, nome, umidade, kcal, kJ, proteína, gordura, colesterol, carboidrato e fibra;
- `usda.pkl`: USDA SR Legacy (domínio público), dicionário `id → (descrição, [kcal, proteína, carboidrato, gordura, fibra])`;
- `br.csv`: saída de `filtra-marcas.py`, que lê o [arquivo aberto do Open Food Facts](https://world.openfoodfacts.org/data) pela entrada padrão. Não usar a busca do site em massa: eles pedem o arquivo.

```bash
python3 gerar.py <pasta> v
```

```bash
node para-a-ia.mts
```

## As fotos

Só entram fotos em domínio público, CC0 ou CC BY. As CC BY ficam em Configurações → Créditos (`src/legal/credits.ts`). CC BY-SA só nas embalagens das marcas, que ficam separadas em `assets/food/marcas`. Alimentos parecidos dividem a mesma foto. O que se compra embalado usa a embalagem, feita em 3D por `embalagens.py`, sem marca.

Precisa de `bpy` (o Blender para Python), `numpy`, `opencv-python-headless`, `pillow` e `onnxruntime`, e do modelo [BiRefNet lite](https://github.com/ZhengPeng7/BiRefNet) em ONNX (licença MIT). Rode em uma pasta fora do repositório.

```bash
python3 <repositório>/ferramentas/alimentos/fotos/fotos.py baixar
```

```bash
python3 <repositório>/ferramentas/alimentos/fotos/fotos.py recortar <modelo.onnx>
```

```bash
python3 <repositório>/ferramentas/alimentos/fotos/embalagens.py embalagens
```

```bash
python3 <repositório>/ferramentas/alimentos/fotos/fotos.py montar
```

Para refazer só uma, passe o nome dela no fim de `montar`.

As embalagens das marcas vêm do Open Food Facts. `marcas.json` diz o código de barras e a foto de cada uma, escolhidos à mão: só entra o produto inteiro, reto, de frente e sozinho. As de fundo branco saem por preenchimento; as outras, pelo [ISNet](https://github.com/xuebinqin/DIS) (Apache 2.0) ou pelo BiRefNet, os dois em ONNX. Embalagem boa segurada por uma mão entra pelo `contorno`, traçado ponto a ponto. A foto baixada é a original, e a imagem grande tem o tamanho que ela aguenta. A embalagem torta é endireitada sozinha. Para acrescentar ou trocar uma marca, use a skill `embalagens`.

```bash
python3 <repositório>/ferramentas/alimentos/fotos/marcas.py baixar
```

```bash
python3 <repositório>/ferramentas/alimentos/fotos/marcas.py recortar <isnet.onnx> <birefnet.onnx>
```

```bash
python3 <repositório>/ferramentas/alimentos/fotos/marcas.py montar
```

## Cuidados

- **TACO primeiro.** Se ela tem o alimento do jeito que se come, a fonte é ela. O rótulo só entra no que ela não tem, no que só tem cru e no que mudou de receita (refrigerante, hambúrguer). A sardinha em lata da TACO conta o óleo.
- **Confira também o peso da medida.** O valor por 100 g pode estar certo e a fatia, errada.
- **Cada marca tem a porção do rótulo dela.** `measures`, no `gerar.py`, lê a porção escrita e, em "3 unidades (30 g)", tira o peso de uma. Quando isso dá errado, a medida certa vai em `medidas-de-marcas.txt`.
- **Rótulo pela metade.** Linha em branco vira zero só se as calorias fecham; gordura zerada que não fecha sai da conta das calorias. Os rótulos completos mandam na média.
- Se o peso de uma medida mudar, `settled`, em `src/nutrition/foods.ts`, acerta o que as pessoas já salvaram.
- Marca com proteína ou carboidrato muito longe dos outros rótulos fica de fora: quase sempre é outro produto. As exceções conferidas estão em `CHECKED`, no `gerar.py`. Com `v`, ele lista as que saíram.
- Um produto só entra quando o rótulo fecha: as calorias batem com proteína, carboidrato e gordura.
- Os valores vindos das marcas são a mediana dos produtos. Precisam de revisão de um nutricionista (CRN), como o resto da tabela.
- Os dados do Open Food Facts têm licença [ODbL](https://opendatacommons.org/licenses/odbl/1-0/): o crédito fica em Configurações → Créditos, e a tabela derivada segue a mesma licença.
