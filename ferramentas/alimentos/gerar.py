"""Monta src/nutrition/food-list.ts e barcodes.json a partir de lista.txt, da TACO, do USDA e do arquivo aberto do Open Food Facts. Veja LEIA-ME.md."""
import csv, json, pathlib, pickle, re, statistics, sys, unicodedata

AQUI = pathlib.Path(__file__).parent
FONTES = pathlib.Path(sys.argv[1])
SAIDA = AQUI / '../../src/nutrition'
csv.field_size_limit(10**9)

def plain(s):
    s = unicodedata.normalize('NFD', s.lower())
    return re.sub(r'\s+', ' ', ''.join(c for c in s if unicodedata.category(c) != 'Mn')).strip()

def num(v):
    try: return float(v)
    except ValueError: return None
r1 = lambda v: round(v + 1e-9, 1)
tidy = lambda v: int(v) if v == int(v) else v

taco = {}
for x in csv.reader(open(FONTES / 'taco.csv', encoding='utf-8')):
    if x[0].isdigit():
        v = [num(x[i]) for i in (4, 6, 9, 7, 10)]
        if v[0] is not None: taco[int(x[0])] = [r1(n or 0) for n in v]
usda = {}
for name, v in pickle.load(open(FONTES / 'usda.pkl', 'rb')).values(): usda.setdefault(name, [r1(n or 0) for n in v])

def from_usda(name):
    if name in usda: return usda[name]
    found = [n for n in usda if n.startswith(name)]
    assert found, name
    return usda[min(found, key=len)]

def measured(text):
    """"3 un 10; pct 90": três unidades formam a porção comum."""
    n, units = 1, []
    for i, m in enumerate(text.split(';')):
        bits = m.split()
        if i == 0: n, bits = int(bits[0]), bits[1:]
        units.append([bits[0], tidy(float(bits[1]))])
    return n, units

foods, group = [], None
for line in open(AQUI / 'lista.txt', encoding='utf-8'):
    line = line.strip()
    if not line or line[0] == '#': continue
    if line[0] == '[': group = line[1:-1]; continue
    p = [c.strip() for c in line.split('|')] + [''] * 4
    name, source, sizes, art, has, also = p[0].lstrip('*'), p[1], p[2], p[3], p[4], p[5]
    n, units = measured(sizes)
    foods.append(dict(name=name, group=group, common=p[0][0] == '*', source=source, n=n, units=units, art=art, has=[h for h in has.split(',') if h], also=also, id=p[6]))
by_name = {f['name']: f for f in foods}
assert len(by_name) == len(foods), [f['name'] for f in foods if by_name[f['name']] is not f]

# ---------- Marcas ----------
rules = []
OWN = {}
for line in open(AQUI / 'medidas-de-marcas.txt', encoding='utf-8'):
    if line.strip() and not line.startswith('#'):
        food, brand, text = [p.strip() for p in line.split('|')]
        OWN[food, brand] = measured(text)

# Um inteiro é a própria porção do rótulo.
SINGLE = {'Barra de proteína', 'Barra de cereal', 'Picolé', 'Paçoca', 'Petit suisse'}
def weight_of(text):
    m = re.search(r'(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l)(?![a-z])', text.lower().replace('gm', 'g').replace('gr', 'g'))
    return float(m[1].replace(',', '.')) * (1000 if m[2] in ('kg', 'l') else 1) if m else None
COUNTED = {'un': r'unid|unit|bisco|biscu|cookie|piece|barr|bar\b|past|dr[aá]ge|bala|bomb', 'fatia': r'fatia|slice', 'quad': r'quad|square|rect'}
def measures(f, brand, mine):
    """As medidas da marca pelo rótulo: a porção escrita nele e, com "3 unidades (30 g)", o peso de uma. None: as do alimento servem."""
    if (f['name'], brand) in OWN: return list(OWN[f['name'], brand])
    # Refrigerante e cerveja: a lata é a do alimento, e o rótulo fala em 200 ml.
    if f['group'] == 'bebida' and f['units'][0][0] == 'lata': return None
    n, units = f['n'], [list(u) for u in f['units']]
    key, usual = units[0][0], f['n'] * units[0][1]
    portions, whole, one = [], [], []
    for p in mine:
        g = weight_of(p['serving'])
        if not g or (g == 100 and not 80 <= usual <= 125) or not 0.25 * usual <= g <= 2.5 * usual: continue
        portions.append(g)
        if g == weight_of(p['pack']): whole.append(g)
        m = re.match(r'\s*(\d+(?:[.,]\d+)?)\s*(.*)', p['serving'].lower())
        for at, (k, _) in enumerate(units):
            count = float(m[1].replace(',', '.')) if m else 0
            if k in COUNTED and not any(u[0] == 'fatiaf' for u in units) and m and re.match(COUNTED[k], m[2]) and 1 <= count <= 30 and count == int(count): one.append((at, round(g / count, 1)))
    if not portions: return None
    most = lambda l: min(set(l), key=lambda g: (-l.count(g), abs(g - usual), g))
    portion = most(portions)
    for at in {a for a, _ in one}:
        w = most([w for a, w in one if a == at])
        if 0.5 * units[at][1] <= w <= 2 * units[at][1]: units[at][1] = tidy(w)
    if f['group'] == 'suplemento' and key == 'med' or f['name'] in SINGLE: units[0][1] = tidy(portion)
    elif n == 1 and key in ('un', 'pote', 'lata', 'pct', 'gar') and whole and not one: units[0][1] = tidy(most(whole))
    if n > 1 and units[0][1] != f['units'][0][1]: n = max(1, round(usual / units[0][1]))
    label = next((u for u in units if u[0] == 'porc'), None)
    if label: label[1] = tidy(portion)
    elif not any(abs(g * c - portion) <= 0.1 * portion for u, g in units for c in (1, 2, 3, n)): units.append(['porc', tidy(portion)])
    return None if units == f['units'] else [n, units]
for line in open(AQUI / 'marcas.txt', encoding='utf-8'):
    if line[0] == '#' or not line.strip(): continue
    name, inc, exc, span = (c.strip() for c in re.split(r' \|(?= )', line.rstrip('\n')))
    lo, hi = map(float, span.split('-'))
    assert name in by_name, name
    rules.append((name, re.compile(inc), re.compile(exc) if exc else None, lo, hi))
BRANDS = {}
for l in open(AQUI / 'nomes-de-marcas.txt', encoding='utf-8'):
    if ' = ' in l and l[0] != '#':
        keys, nice = l.rstrip('\n').split(' = ')
        BRANDS.update({k.strip(): nice for k in keys.split(',')})
KNOWN = set(BRANDS.values())
# Marca que só faz sentido em um tipo de alimento: fora dele é cadastro errado.
ONLY = {**dict.fromkeys(['Pepsi', 'Antarctica', 'Coca-Cola', 'Fanta', 'Sprite', 'Sukita', 'Gatorade', 'Red Bull', 'Monster', 'Baly'], {'bebida', 'suplemento'}), 'Líder': {'laticinio'}, 'Salada': {'gordura', 'molho'}, 'Shot': {'doce'}, **dict.fromkeys(['Império', 'Budweiser', 'Life', 'Tao', 'OQ', 'Fusion', 'Reign', 'Corona', 'Skol', 'Brahma'], {'bebida'}), 'Bom Gosto': {'carbo'}, 'Samurai': {'proteina'}, 'Hero': {'doce'}, 'Nutella': {'gordura', 'castanha', 'doce', 'molho', 'lanche'}, 'Mucilon': {'pao'}, "Kellogg's": {'pao', 'lanche', 'doce', 'suplemento', 'carbo'}}
# Produto cadastrado com o nome pela metade ou com os valores da porção, conferido pelo rótulo: código de barras -> alimento, e quanto falta para 100 g.
BY_CODE, SCALE = {}, {}
for l in open(AQUI / 'por-codigo.txt', encoding='utf-8'):
    if l.strip() and l[0] != '#':
        code, food, portion = (c.strip() for c in l.split('|')[:3])
        assert food in by_name, food
        BY_CODE[code] = food
        if portion != '-': SCALE[code] = 100 / float(portion)
# A empresa dona e as marcas dela que a pessoa conhece pelo nome: no leite em pó da Nestlé está escrito Ninho.
OWNERS = {'Nestlé', 'Danone', 'Elma Chips', 'Lacta', 'Garoto', 'Mondelez', 'Ferrero', 'Mars', 'Kibon', 'Nabisco', 'Pepsico', 'Unilever', 'Coca-Cola', 'Ambev', 'Santa Helena', 'Bimbo', 'Marilan', 'Lactalis', 'M. Dias Branco'}
CHILDREN = {'Ninho', 'Moça', 'Molico', 'Nescau', 'Nescafé', 'Nesfit', 'Passatempo', 'Chamyto', 'Alpino', 'Negresco', 'Bono', 'Chandelle', 'Prestígio', 'KitKat', 'Galak', 'Charge', 'Suflair', 'Activia', 'Danoninho', 'Danette', 'YoPRO', 'Cheetos', 'Doritos', 'Ruffles', "Lay's", 'Fandangos', 'Cebolitos', 'Torcida', 'Bis', 'Diamante Negro', 'Laka', 'Sonho de Valsa', 'Ouro Branco', 'Shot', 'Oreo', 'Trakinas', 'Club Social', 'Philadelphia', "Hellmann's", 'Kibon', 'Fanta', 'Sprite', 'Del Valle', 'Paçoquita', 'Pullman', 'Plusvita', 'Nutrella', 'Rap10', 'Teens', 'Batavo', 'Elegê', 'Parmalat', 'Président', 'Baton', 'Serenata de Amor', 'Talento', 'Nesquik', 'Nutella', 'Kinder', 'Snickers', 'Milky Way', 'Twix', "M&M's", 'Shot', 'Belvita', 'Toddynho', 'Brahma', 'Budweiser', 'Skol', 'Magnum', 'Fruttare', 'Baconzitos', 'Sensações', 'H2OH!', 'Dr. Peanut'}
SMALL = {'de', 'da', 'do', 'das', 'dos', 'e', 'a'}
def child_of(owner, b, product):
    names = [plain(re.sub(r'^xx:', '', x)) for x in b.split(',')[1:]]
    for n in names:
        if BRANDS.get(n) in CHILDREN: return BRANDS[n]
    words = f' {plain(product)} '
    found = [nice for key, nice in BRANDS.items() if nice in CHILDREN and f' {key} ' in words]
    return found[0] if found else owner
def brand_of(b, product):
    name = first_brand(b, product)
    return child_of(name, b, product) if name in OWNERS else name
def first_brand(b, product):
    first = plain(re.sub(r'^xx:', '', b.split(',')[0]))
    if not first or first in ('sem marca', 'generico', 'n/a', 'integral', 'morango', 'natural', 'tradicional', 'chocolate', 'original'): first = ''
    if first in BRANDS: return BRANDS[first]
    if not first:
        words = f' {plain(product)} '
        for key, nice in BRANDS.items():
            if len(key) > 3 and f' {key} ' in words: return nice
        return ''
    return ' '.join(w if w in SMALL else w[:1].upper() + w[1:] for w in re.sub(r'^xx:', '', b.split(',')[0]).strip().lower().split())[:24]

# Bebidas em que tudo é açúcar: o que falta para fechar a conta é carboidrato, e não gordura.
SWEET = ('bebida', 'suplemento')
ALCOHOL = {'Cerveja'}
# Com quase nenhuma caloria, é a versão zero, mesmo que o nome não diga.
ZERO = {'Energético': ('Energético zero', 15), **{f: ('Refrigerante zero', 5) for f in ('Guaraná', 'Refrigerante de cola', 'Refrigerante de laranja', 'Refrigerante de limão', 'Refrigerante de uva', 'Água tônica')}}
close = lambda k, p, c, f: abs(k - (4 * p + 4 * c + 9 * f)) <= max(12, 0.14 * k)
def whole(k, p, c, f, sweet):
    """Completa o rótulo cadastrado pela metade: quem cadastra pula a linha que é zero, e muita gordura entrou como zero. Um número que falta sai da conta das calorias. Diz também se foi preciso calcular."""
    if k is None or (p is None and c is None): return None
    got = [n or 0 for n in (p, c, f)]
    if close(k, *got): return k, *got, False
    gap = k - 4 * got[0] - 4 * got[1] - 9 * got[2]
    if gap <= 0: return None
    if sweet: return (k, got[0], gap / 4, got[2], True) if not c else None
    return (k, got[0], got[1], gap / 9, True) if not f and p is not None and c is not None else None

products = {}
seen = dropped = 0
for x in csv.DictReader(open(FONTES / 'br.csv', encoding='utf-8', errors='replace')):
    seen += 1
    k, p, c, f = (num(x[i]) for i in ('energy-kcal_100g', 'proteins_100g', 'carbohydrates_100g', 'fat_100g'))
    if k is None and num(x['energy-kj_100g']): k = num(x['energy-kj_100g']) / 4.184
    scale = SCALE.get(x['code'], 1)
    k, p, c, f = (n if n is None else n * scale for n in (k, p, c, f))
    name = plain(x['product_name'])
    # O nome diz o alimento. Quando é só "original" ou o nome da marca, ela ajuda a achar.
    for text in (name, f"{name} {plain(x['brands'])}"):
        rule = next((r for r in rules if (BY_CODE[x['code']] == r[0] if x['code'] in BY_CODE else r[1].search(text) and not (r[2] and r[2].search(text)))), None)
        if rule: break
    if not rule: continue
    food, _, _, lo, hi = rule
    full = whole(k, p, c, f, by_name[food]['group'] in SWEET)
    if food in ALCOHOL: full = (k, p or 0, c, f or 0, False) if k and c and c < 6 else None
    # O rótulo precisa fechar: as calorias batem com proteína, carboidrato e gordura. Sem isso, falta algum número.
    if not full or sum(full[1:4]) > 101: dropped += 1; continue
    k, p, c, f, made = full
    if food in ZERO and k <= ZERO[food][1]: food, lo, hi = ZERO[food][0], 0, ZERO[food][1]
    if lo <= k <= hi:
        fib = num(x['fiber_100g']) or 0
        products.setdefault(food, []).append(dict(code=x['code'], brand=brand_of(x['brands'], x['product_name']), title=x['product_name'], serving=x['serving_size'], pack=x['quantity'], v=[r1(k), r1(p), r1(c), r1(f), r1(min(fib, 60))], made=made, firm=not made and x['code'][:3] in ('789', '790') and len(x['code']) == 13, ok=num(x['completeness']) or 0, at=int(x['last_modified_t'] or 0)))

def recipe(text):
    """'488*50+124*40': gramas de cada alimento da TACO. O zero é água."""
    parts = [(int(a), float(g)) for a, g in (p.split('*') for p in text.split('+'))]
    whole = sum(g for _, g in parts)
    return [r1(sum(taco[a][i] * g for a, g in parts if a) / whole) for i in range(5)]

# Diferentes dos outros rótulos, mas conferidos: são o próprio alimento.
CHECKED = {('Hipercalórico', 'Growth'), ('Cheddar', 'Frimesa'), ('Cheddar', 'Catupiry'), ('Creme de ricota', 'Porto Alegre'), ('Lasanha', 'Liv Up'), ('Molho shoyu', 'Ajinomoto'), ('Iogurte natural', 'Yorgus'), ('Iogurte natural desnatado', 'Yorgus'), ('Iogurte grego', 'Yorgus'), ('Requeijão light', 'Verde Campo'), ('Chocolate recheado', 'Twix'), ('Achocolatado', 'Dr. Oetker'), ('Iogurte grego zero', 'Yorgus'), ('Molho branco', 'Predilecta'), ('Sopa de legumes', 'Kitano'), ('Geleia sem açúcar', 'Queensberry')}
# Conferidos um a um: o rótulo fecha, mas é de outro produto da marca ou foi digitado errado. Ficam só no código de barras.
WRONG = {('Pão de forma', 'Líder'), ('Pão de forma', 'Poços de Caldas'), ('Cereal de milho', 'Mucilon'), ('Cereal de milho', 'Superbom'), ('Leite integral', 'Selita'), ('Leite desnatado', 'Paulista'), ('Paçoca', 'Santa Helena'),
         ('Bombom', 'Twix'), ('Mostarda', 'Hemmer'), ('Brigadeiro', 'Marilan'), ('Molho pesto', 'Liv Up'), ('Mortadela', 'Excelsior'), ('Chá pronto', 'Campo Largo'), ('Cookie', "M&M's"), ('Bebida de amêndoa', 'Casas Pedro'),
         ('Refrigerante de cola', 'Del Valle'), ('Refrigerante zero', 'Leão'), ('Guaraná', 'Coca-Cola'), ('Chá pronto', 'Monster'), ('Kefir', 'Shot'), ('Doce de leite', 'Alpino'), ('Doce de leite', 'Seven Boys'), ('Creme de avelã', 'Talento'), ('Creme de avelã', 'Wickbold'), ('Creme de avelã', 'Lindt'),
         ('Chocolate amargo', 'Wickbold'), ('Chocolate branco', 'Ouro Branco'), ('Brigadeiro', 'Jundiá'), ('Brigadeiro', 'Mãe Terra'), ('Molho branco', 'Président'), ('Salgadinho de milho', 'Bio2'), ('Biscoito de polvilho', 'Yoki'), ('Panqueca de carne', 'Liv Up'), ('Pão de queijo', 'Qualy'),
         ('Cookie', 'Shot'), ('Cookie', 'Laka'), ('Cookie', 'Diamante Negro'), ('Farofa', 'Uai'), ('Macarrão instantâneo', 'Ajinomoto'), ('Torrada', 'Kisabor'), ('Tomate seco', 'Nestlé'), ('Chocolate recheado', 'Nestlé'), ('Chocolate recheado', 'Mars'), ('Chocolate recheado', 'Ouro Branco'), ('Chocolate recheado', 'Lindt'), ('Bisnaguinha', 'Nutella'), ('Requeijão', 'Qualy'), ('Bombom', 'Kinder'), ('Picolé', 'Milka')}
out, scan, report, out_of = [], {}, [], {}
# O comum do alimento e o que é estranho nele saem só dos rótulos completos de produto brasileiro.
firm = lambda ps: [p for p in ps if p['firm']] or ps
def typical(products):
    """O produto que mais parece com os outros da marca. Com um ou dois, o de cadastro mais completo e recente."""
    # Valor calculado só quando a marca não tem nenhum rótulo completo.
    products = [p for p in products if not p['made']] or products
    if len(products) < 3: return products[0]['v']
    mid = [statistics.median(p['v'][i] for p in products) for i in range(4)]
    return min(products, key=lambda p: sum(abs(p['v'][i] - m) * w for i, (m, w) in enumerate(zip(mid, (1, 4, 4, 9)))))['v']
for f in foods:
    s = f['source']
    mine = products.get(f['name'], [])
    if s[0] == 't': v = taco[int(s[1:])]
    elif s[0] == 'u': v = from_usda(s[2:])
    elif s[0] == 'r': v = recipe(s[2:])
    elif len(mine) >= 2: v = [r1(statistics.median(p['v'][i] for p in firm(mine))) for i in range(5)]
    else: report.append(f"SEM VALOR {f['name']} ({len(mine)})"); continue
    # Fora da curva dentro do próprio alimento: quase sempre número digitado errado.
    if len(mine) >= 5:
        mid = statistics.median(p['v'][0] for p in firm(mine))
        mine = [p for p in mine if (f['name'], p['brand']) in CHECKED or abs(p['v'][0] - mid) <= max(25, 0.45 * mid)]
    # Marca com proteína ou carboidrato muito longe dos outros rótulos é outro produto (vegano, proteico, doce) ou digitação errada. O código de barras dele continua valendo.
    usual = [statistics.median(p['v'][i] for p in firm(mine)) for i in (1, 2)] if len(mine) >= 4 else None
    # Castanha e suplemento sem açúcar têm mesmo bem menos carboidrato que os adoçados: neles vale só a proteína.
    looked = (1,) if f['group'] in ('castanha', 'suplemento') else (1, 2)
    def fits(p): return not usual or (f['name'], p['brand']) in CHECKED or all(abs(p['v'][i] - usual[i - 1]) <= max((3.5, 9)[i - 1], 0.45 * usual[i - 1]) for i in looked)
    brands = {}
    for p in sorted(mine, key=lambda p: (-round(p['ok'], 1), -p['at'])):
        if not fits(p): out_of.setdefault((f['name'], p['brand']), []).append(p); continue
        if p['brand'] in KNOWN and (f['name'], p['brand']) not in WRONG and f['group'] in ONLY.get(p['brand'], {f['group']}): brands.setdefault(p['brand'], []).append(p)
    ident = f['id'] or re.sub(r'[^a-z0-9]+', '-', plain(f['name'])).strip('-')
    entry = dict(id=ident, name=f['name'], group=f['group'], v=[tidy(n) for n in v], n=f['n'], units=f['units'], art=f['art'])
    if f['common']: entry['common'] = True
    if f['has']: entry['has'] = f['has']
    if f['also']: entry['also'] = f['also']
    entry['from'] = {'t': 'taco', 'u': 'usda', 'm': 'marcas', 'r': 'receita'}[s[0]]
    if brands:
        # As marcas mais presentes primeiro; de cada uma, o produto mais típico.
        order = sorted(brands, key=lambda b: (-len(brands[b]), plain(b)))[:40]
        entry['brands'] = [[b, *[tidy(n) for n in typical(brands[b])]] for b in sorted(order, key=plain)]
        own = {b: m for b in sorted(order, key=plain) if (m := measures(f, b, brands[b]))}
        if own: entry['own'] = own
    out.append(entry)
    for p in mine:
        if len(p['code']) <= 13: scan.setdefault(p['code'].zfill(13), [ident, p['brand'], *[tidy(n) for n in p['v']]])

(SAIDA / 'food-list.ts').write_text("import type { Food } from './foods.ts';\n\n/** Gerado por ferramentas/alimentos/gerar.py. Não editar à mão. Valores por 100 g: kcal, proteína, carboidrato, gordura e fibra. TACO, USDA e Open Food Facts (ODbL). */\nexport const FOODS: Food[] = [\n" + ''.join('  ' + re.sub(r'"(\w+)":', r'\1:', json.dumps(e, ensure_ascii=False)) + ',\n' for e in out) + '];\n', encoding='utf-8')
json.dump(scan, open(SAIDA / 'barcodes.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(f'{len(out)} alimentos, {sum(len(e.get("brands", [])) for e in out)} marcas, {len(scan)} códigos de barras; {seen} lidos, {dropped} não fecham')
print('\n'.join(report))
if len(sys.argv) > 2:
    for e in out:
        if e['from'] == 'marcas': print(e['name'], e['v'], len(products.get(e['name'], [])), ', '.join(b[0] for b in e.get('brands', []))[:150])
    have = {(e['name'], b[0]) for e in out for b in e.get('brands', [])}
    print('\nMARCAS QUE SAÍRAM')
    for (food, brand), ps in out_of.items():
        if brand in KNOWN and (food, brand) not in have: print(food, '|', brand, '|', '; '.join(f"{p['title']} {p['v'][:4]}" for p in ps[:3]))
