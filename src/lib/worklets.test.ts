import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { test } from 'node:test';

// No celular as animações rodam separadas do app, e o otimizador do React tira de dentro delas as funções
// que não usam nada de fora. A função some do lado das animações e o app fecha. No navegador o erro não aparece.
const root = process.cwd();
const load = createRequire(join(root, 'package.json'));
const babel = load('@babel/core');

function lost(code: string, filename: string): string[] {
  const out: string = babel.transformSync(code, {
    filename,
    cwd: root,
    babelrc: false,
    configFile: false,
    presets: [load.resolve('babel-preset-expo')],
    caller: { name: 'metro', bundler: 'metro', platform: 'ios', engine: 'hermes', isDev: false, supportsReactCompiler: true, supportsStaticESM: true, projectRoot: root },
  }).code;
  // Cada animação começa listando o que levou do app; `_temp` é o nome que o otimizador dá ao que tirou.
  return [...out.matchAll(/function (\w+)\([^)]*\)\s*\{\s*(?:let|const)\s*[[{]([^\]}]*)[\]}]\s*=\s*this\.__closure/g)]
    .filter(([, , names]) => /\b_temp\d*\b/.test(names))
    .map(([, name]) => name);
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
  assert.equal(lost(sample('const half = (n) => n / 2;'), join(root, 'src/box.tsx')).length, 1);
  assert.equal(lost(sample('', "function half(n) { 'worklet'; return n / 2; }"), join(root, 'src/box.tsx')).length, 0);
});

test('nenhuma animação do app perde função no celular', () => {
  const files = readdirSync(join(root, 'src'), { recursive: true, encoding: 'utf8' }).filter((f) => /(?<!\.test)\.tsx?$/.test(f));
  const broken: string[] = [];
  for (const file of files) {
    const path = join(root, 'src', file);
    const code = readFileSync(path, 'utf8');
    if (!/react-native-reanimated|react-native-gesture-handler|'worklet'/.test(code)) continue;
    for (const name of lost(code, path)) broken.push(`${file}: ${name}`);
  }
  assert.deepEqual(broken, []);
});
