// Precisa vir primeiro: é o que atualiza a tela sozinho durante o desenvolvimento.
import '@expo/metro-runtime';
import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';

// No navegador, o Skia (que desenha o neon) carrega de `public/canvaskit.wasm` antes do app.
// O arquivo é copiado por `npm run web` e fica fora do git.
LoadSkiaWeb({ locateFile: (file) => `/${file}` })
  .then(() => require('expo-router/entry'))
  .catch((error) => {
    document.body.textContent = 'O desenho em neon não carregou. Abra o app com "npm run web".';
    console.error(error);
  });
