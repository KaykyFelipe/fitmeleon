# Só do teste: liga as variantes por argumentos de abertura do app e a anotação da árvore.
import shutil
def r(p, a, b):
    s = open(p).read()
    assert s.count(a) == 1, (p, a, s.count(a))
    open(p, 'w').write(s.replace(a, b))
shutil.copy('.github/teste/Dump.swift', 'modules/fitmeleon-ios/ios/Dump.swift')
r('modules/fitmeleon-ios/ios/FitmeleonIosModule.swift', '    Name("FitmeleonIos")\n', '    Name("FitmeleonIos")\n    OnCreate { Dump.start() }\n')
p = 'src/components/apple-bar.ios.tsx'
r(p, "import { StyleSheet, type ViewProps } from 'react-native';", "import { Settings, StyleSheet, type ViewProps } from 'react-native';")
r(p, 'const READY = LIQUID &&', "requireOptionalNativeModule('FitmeleonIos');\nconst READY = !Settings.get('semModulo') && LIQUID &&")
p = 'src/components/liquid-tabs.tsx'
r(p, "import { StyleSheet, View } from 'react-native';", "import { Settings, StyleSheet, View } from 'react-native';")
r(p, 'backgroundColor="transparent"', "backgroundColor={Settings.get('padrao') ? undefined : 'transparent'}")
r(p, 'shadowColor="transparent"', "shadowColor={Settings.get('padrao') ? undefined : 'transparent'}")
r(p, 'blurEffect="none"', "blurEffect={Settings.get('padrao') ? undefined : 'none'}")
r(p, "&& !opening ?", "&& !(opening && !Settings.get('semPulso')) ?")
p = 'src/app/_layout.tsx'
s = open(p).read()
s = "import { Settings } from 'react-native';\nimport { useEffect as useE, useState as useS } from 'react';\n" + s
s = s.replace('  // Sem Firebase configurado, as abas', "  // Sem Firebase configurado, as abas", 1)
a = '        <Stack.Screen name="(tabs)" />'
assert s.count(a) == 1
s = s.replace(a, "        <Stack.Screen name=\"(tabs)\" options={{ scrollEdgeEffects: { bottom: borda ? 'hidden' : 'automatic' } }} />")
a = '  if (!ready) return null;\n'
assert s.count(a) == 1
s = s.replace(a, "  const modo = Number(Settings.get('borda') ?? 0);\n  const [borda, setBorda] = useS(modo === 1);\n  useE(() => {\n    if (modo !== 2) return;\n    const t = setTimeout(() => setBorda(true), 5000);\n    return () => clearTimeout(t);\n  }, [modo]);\n" + a)
open(p, 'w').write(s)

# Posts de exemplo, porque o teste roda sem as chaves do Firebase.
r('src/profile/demo.ts', 'let on = false;', 'let on = true;')

# A lista de exemplo três vezes, para ter o que rolar.
p = 'src/feed/demo.ts'
s = open(p).read()
i = s.index('    posts: [\n'); j = s.index('\n    ],\n', i)
s = s[:i] + '    posts: [0, 1, 2].flatMap((n) => [\n' + s[i + len('    posts: [\n'):j] + '\n    ].map((x) => (n ? { ...x, id: x.id + n } : x))),\n' + s[j + len('\n    ],\n'):]
open(p, 'w').write(s)

# No simulador lento, o gesto de rolar vira toque longo e abre o menu do post.
r('src/components/tap.tsx', '        onLongPress &&\n', '        false && onLongPress &&\n')
