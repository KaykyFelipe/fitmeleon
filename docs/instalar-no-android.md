# Instalar no Android

Gera um `.apk` do Fitmeleon no próprio computador, inclusive no Windows, sem Expo nem GitHub. É para testes: a assinatura não serve para a Play Store.

## 1. Preparar (uma vez)
- Node.js 22 e o `.env` preenchido (veja `docs/como-rodar.md`).
- [Android Studio](https://developer.android.com/studio), aberto uma vez para baixar o SDK.
- No Windows, o CMake 4: no Android Studio, **Settings → Languages & Frameworks → Android SDK → SDK Tools → Show Package Details → CMake → 4.1.2**.
- Uns 10 GB livres no disco.

## 2. Gerar
```bash
npm run apk
```
O comando traz as novidades da `main`, cria a pasta `android/` (fora do git) e compila. Leva alguns minutos, e a primeira vez demora mais. O arquivo fica em `dist/Fitmeleon.apk`.

- Usar o código como está, sem buscar no GitHub: `npm run apk -- --sem-atualizar`
- Recriar a pasta `android/` do zero, se algo ficar estranho: `npm run apk -- --limpo`

## 3. Instalar
1. Mande o `.apk` para o celular: cabo, Google Drive ou WhatsApp, como documento.
2. Toque nele e permita **instalar apps desconhecidos**.
3. Se o Play Protect avisar que não conhece o app, escolha instalar mesmo assim.

Para atualizar, instale por cima, sem apagar o app. Funciona em Android 8 ou superior, de 64 bits.

## Se parar em "Filename longer than 260 characters"
O Windows está sem caminhos longos. Abra o PowerShell como administrador, rode a linha abaixo e reinicie o computador:
```powershell
Set-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem' LongPathsEnabled 1
```
