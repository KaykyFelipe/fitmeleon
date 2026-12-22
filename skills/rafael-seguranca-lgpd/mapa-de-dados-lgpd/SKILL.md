---
name: mapa-de-dados-lgpd
description: Cria e mantém o mapa de dados (registro de operações de tratamento) do FitMeleon conforme a LGPD. Use quando uma história nova coletar, usar ou compartilhar dados pessoais.
---
# Mapa de dados LGPD

Para cada dado, registre uma linha:

| Dado | Categoria (comum/sensível) | Finalidade | Base legal (art. 7º ou 11) | Obrigatório? | Onde fica | Quem acessa | Compartilhado com | Retenção | Status |
|---|---|---|---|---|---|---|---|---|---|

Regras:
1. **Minimização:** se não há finalidade clara, o dado não é coletado.
2. **Dados de saúde** (peso, medidas, dieta, desempenho, lesões, frequência cardíaca) são **sensíveis**. Em regra, a base legal é o **consentimento específico e destacado** (art. 11, I).
3. Coleta de menores de 18 anos: sinalize para validação jurídica.
4. Terceiros (analytics, IA, servidores fora do Brasil): registre a transferência internacional e o país.
5. Resposta à história: ✅ aprovado · ⚠️ aprovado com ajustes (liste) · ⛔ reprovado (motivo).
6. Mantenha o mapa versionado no repositório (`docs/lgpd/mapa-de-dados.md`).

⚖️ Rascunho técnico: a validação final é do advogado e do Encarregado (DPO).
