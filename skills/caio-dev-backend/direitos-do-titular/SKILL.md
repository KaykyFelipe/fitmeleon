---
name: direitos-do-titular
description: Implementa e mantém a exportação e a exclusão completa dos dados do usuário (LGPD art. 18) no back-end do FitMeleon. Use ao criar tabelas ou mexer em conta e dados pessoais.
---
# Direitos do titular

## Exportar (portabilidade/acesso)
- Uma Edge Function `export-my-data` autenticada devolve um JSON com TODAS as tabelas do usuário.
- Toda tabela nova com dados pessoais deve ser adicionada aqui. É item de checklist do PR.

## Excluir conta
- Uma Edge Function `delete-my-account`:
  1. Confirma a identidade (sessão válida e reconfirmação no app).
  2. Apaga os arquivos do usuário no Storage.
  3. Apaga o usuário em `auth.users`; as tabelas caem via `on delete cascade`.
  4. Registra o evento sem dado pessoal (ex.: "conta excluída em <data>").
- Backups: documente o prazo em que os dados somem dos backups e informe o @Rafael.

## Revogar consentimento
- Tabela `consents` (usuário, tipo, versão do termo, data, revogado_em).
- Ao revogar o consentimento de dados de saúde: pare a coleta e apague os dados ou anonimize, conforme definição do @Rafael.

Teste cada fluxo com um usuário de teste e verifique que não sobra nenhum dado.
