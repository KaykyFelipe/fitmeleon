import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { test } from 'node:test';

// No celular as animações rodam separadas do app, e o otimizador do React tira de dentro delas as funções
// que não usam nada de fora. A função some do lado das animações e o app fecha. No navegador o erro não aparece.
const root = process.cwd();
const load = createRequire(join(root, 'package.json'));
const babel = load('@babel/core');

function compile(code: string, filename: string): string {
  return babel.transformSync(code, {
    filename,
    cwd: root,
    babelrc: false,
    configFile: false,
    presets: [load.resolve('babel-preset-expo')],
    caller: { name: 'metro', bundler: 'metro', platform: 'ios', engine: 'hermes', isDev: false, supportsReactCompiler: true, supportsStaticESM: true, projectRoot: root },
  }).code;
}

function lost(out: string): string[] {
  // Cada animação começa listando o que levou do app; `_temp` é o nome que o otimizador dá ao que tirou.
  return [...out.matchAll(/function (\w+)\([^)]*\)\s*\{\s*(?:let|const)\s*[[{]([^\]}]*)[\]}]\s*=\s*this\.__closure/g)]
    .filter(([, , names]) => /\b_temp\d*\b/.test(names))
    .map(([, name]) => name);
}

/** Os arquivos em que o iPhone acharia o que `from` importa. Biblioteca fica de fora: as funções dela já vêm preparadas. */
function appFile(from: string, name: string): string | null {
  const base = name.startsWith('@/') ? join(root, 'src', name.slice(2)) : name.startsWith('.') ? join(dirname(from), name) : null;
  if (!base) return null;
  const tries = [base, ...['.ios.ts', '.ios.tsx', '.ts', '.tsx', '/index.ios.ts', '/index.ts', '/index.tsx'].map((end) => base + end)];
  return tries.find((path) => /\.tsx?$/.test(path) && existsSync(path)) ?? null;
}

const read = (path: string) => readFileSync(path, 'utf8');
const compiled = new Map<string, string>();
const compileFile = (path: string) => {
  const done = compiled.get(path) ?? compile(read(path), path);
  compiled.set(path, done);
  return done;
};

/** É uma função comum, sem `'worklet'`? Procura no próprio arquivo e, se vier de outro, lá. */
function plain(name: string, out: string, path: string, load: (path: string) => string): boolean {
  if (new RegExp(`\\b${name}\\s*=\\s*function \\w+Factory\\(`).test(out)) return false;
  if (new RegExp(`\\bfunction ${name}\\s*\\(|\\b(?:var|let|const) ${name}\\s*=\\s*(?:async\\s*)?(?:function\\b|\\([^()]*\\)\\s*=>|\\w+\\s*=>)`).test(out)) return true;
  for (const [, names, source] of out.matchAll(/(?:import|export)\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]/g)) {
    for (const part of names.split(',')) {
      const [original, local = original] = part.trim().split(/\s+as\s+/);
      const file = local === name && appFile(path, source);
      if (file) return plain(original, load(file), file, load);
    }
  }
  return [...out.matchAll(/export\s*\*\s*from\s*['"]([^'"]+)['"]/g)].some(([, source]) => {
    const file = appFile(path, source);
    return file !== null && plain(name, load(file), file, load);
  });
}

/** Funções comuns que uma animação chama. No navegador funciona; no celular, o app fecha na hora. */
function forbidden(out: string, path: string, load = compileFile): string[] {
  const found = new Set<string>();
  for (const [, text] of out.matchAll(/_init_data\s*=\s*\{\s*code:\s*("(?:[^"\\]|\\.)*")/g)) {
    const code: string = JSON.parse(text);
    const names = /[[{]([^[\]{}]*)[\]}]\s*=\s*this\.__closure/.exec(code)?.[1].split(',') ?? [];
    for (const name of names.map((n) => n.trim()).filter(Boolean)) {
      if (new RegExp(`(?<![.\\w$])${name}\\(`).test(code) && plain(name, out, path, load)) found.add(name);
    }
  }
  return [...found];
}

test('o verificador reconhece a função que se perde', () => {
  const sample = (inside: string, outside = '') => `
    import { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
    ${outside}
    export function Box() {
      const x = useSharedValue(0);
      const style = useAnimatedStyle(() => { ${inside} return { opacity: half(x.get()) }; });
      return style;
    }`;
  assert.equal(lost(compile(sample('const half = (n) => n / 2;'), join(root, 'src/box.tsx'))).length, 1);
  assert.equal(lost(compile(sample('', "function half(n) { 'worklet'; return n / 2; }"), join(root, 'src/box.tsx'))).length, 0);
});

test('o verificador reconhece a função comum chamada em uma animação', () => {
  const box = join(root, 'src/box.tsx');
  const sample = (head: string) =>
    compile(
      `import { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
      ${head}
      export function Box({ y }) {
        const x = useSharedValue(0);
        return useAnimatedStyle(() => ({ opacity: x.get() + half(y) }));
      }`,
      box,
    );
  const other = (mark: string) => () => compile(`export const half = (n) => { ${mark} return n / 2; };`, join(root, 'src/lib/drawer.ts'));
  assert.deepEqual(forbidden(sample('const half = (n) => n / 2;'), box), ['half']);
  assert.deepEqual(forbidden(sample("const half = (n) => { 'worklet'; return n / 2; };"), box), []);
  assert.deepEqual(forbidden(sample("import { half } from '@/lib/drawer';"), box, other('')), ['half']);
  assert.deepEqual(forbidden(sample("import { half } from '@/lib/drawer';"), box, other("'worklet';")), []);
});

test('nenhuma animação do app perde ou chama função que não roda no celular', () => {
  const files = readdirSync(join(root, 'src'), { recursive: true, encoding: 'utf8' }).filter((f) => /(?<!\.test)\.tsx?$/.test(f));
  const broken: string[] = [];
  for (const file of files) {
    const path = join(root, 'src', file);
    if (!/react-native-reanimated|react-native-gesture-handler|react-native-worklets|'worklet'/.test(read(path))) continue;
    const out = compileFile(path);
    for (const name of [...lost(out), ...forbidden(out, path)]) broken.push(`${file}: ${name}`);
  }
  assert.deepEqual(broken, []);
});
