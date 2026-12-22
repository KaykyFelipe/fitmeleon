---
name: tarefa-mobile
description: Fluxo padrão para implementar uma tarefa no app React Native (Expo, TypeScript) do FitMeleon, do branch ao pull request. Use em toda tarefa de código mobile.
---
# Tarefa mobile

1. Leia a história, a spec do Téo e os critérios de aceite. Tire dúvidas antes de codar.
2. `git checkout -b feat/<id>-<descricao-curta>`
3. Implemente:
   - TypeScript estrito, sem `any`. Componentes pequenos.
   - Cores sempre pelos tokens do tema da modalidade, nunca hex solto.
   - Dados sensíveis (token, dados de saúde) só em `expo-secure-store`, nunca em AsyncStorage puro.
   - Nada de dado pessoal em `console.log` nem em ferramentas de analytics.
   - Todos os estados: carregando, vazio, erro, sem internet.
4. Teste:
   ```bash
   npx tsc --noEmit
   npx eslint .
   npx jest
   ```
5. Rode no simulador ou no Expo Go e tire prints da tela.
6. Abra o PR: o que mudou, como testar, prints, a história ligada. Marque @Bia e, se tocar em dados, @Rafael.
7. Não faça merge sem a aprovação da Bia, nem com achado crítico do Rafael em aberto.
