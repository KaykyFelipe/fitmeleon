---
name: testes-mobile
description: Escreve testes Jest e React Native Testing Library para lógica e telas do FitMeleon. Use ao criar lógica nova ou corrigir um bug.
---
# Testes mobile

- **Lógica (cálculos, validação, troca de tema):** teste unitário puro com Jest.
- **Telas:** `@testing-library/react-native`. Teste o que o usuário vê e faz (texto, botão, navegação), não a implementação.
- **Bug corrigido:** primeiro um teste que falha reproduzindo o bug; depois a correção.
- **Mocks:** API/Supabase e SecureStore. Nunca chame serviço real nos testes.
- Use dados fictícios, nunca dados reais de usuários.
- Toda tela tem ao menos um teste do estado de erro.

```bash
npx jest --coverage
```
Meta: lógica de negócio com cobertura ≥ 80%.
