---
name: revisao-seguranca
description: Revisão de segurança de um pull request ou release do FitMeleon (código, dependências, segredos, RLS, logs) com achados por gravidade. Use em todo PR que toca dados, autenticação ou dependências, e antes de cada release.
---
# Revisão de segurança

## Ferramentas
```bash
npm audit --audit-level=high              # dependências vulneráveis
gitleaks detect --source . --no-banner    # segredos vazados
```

## Checklist
- [ ] Nenhum segredo no código (chaves, service_role, tokens).
- [ ] RLS ligado e com políticas em toda tabela nova; testado com dois usuários.
- [ ] Dados sensíveis no app só em SecureStore.
- [ ] HTTPS em tudo; nenhum dado de saúde em logs, erros ou analytics.
- [ ] Entradas validadas no back-end, não só no app.
- [ ] Sessão expira; logout limpa os dados locais.
- [ ] Novo SDK/terceiro está no mapa de dados?
- [ ] Exportação e exclusão de conta cobrem as tabelas novas?
- [ ] Telas de consentimento claras, sem pré-marcação.

## Relatório
| # | Gravidade | Onde | Problema | Correção sugerida |
|---|---|---|---|---|

Gravidades: **Crítico** (bloqueia o merge e o release) · **Alto** (corrigir neste ciclo) · **Médio** · **Baixo**.
Resultado final: ✅ aprovado · ⛔ bloqueado (avise @Lia).
