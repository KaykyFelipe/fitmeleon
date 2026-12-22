---
name: revisar-pr
description: Revisa e testa um pull request do FitMeleon antes do merge. Use em todo PR marcado para a Bia.
---
# Revisar PR

1. Leia a descrição e a história ligada. Faltou "como testar" ou prints? Peça.
2. Rode:
   ```bash
   npx tsc --noEmit && npx eslint . && npx jest
   ```
3. Rode o app e execute os casos de teste da história.
4. Leia o código: está legível? Tem teste? Usa os tokens do tema? Algum dado pessoal em log?
5. Se tocar em dados, autenticação ou dependência, confirme que o @Rafael revisou.
6. Decisão:
   - ✅ Aprovado
   - 🔁 Pedir mudanças: lista objetiva, critique o código, nunca a pessoa.
   - Bugs encontrados: use /relatar-bug.
