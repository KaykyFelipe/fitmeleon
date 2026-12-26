// Traz as novidades do GitHub antes de gerar o .ipa ou o .apk, sem perder o que a pessoa mudou na pasta e ainda não enviou.
import { spawnSync } from 'node:child_process';

/** Atualiza a pasta `raiz`. Devolve `mudou` e, quando algo impede, o `aviso` ou o `erro` para mostrar. */
export function atualizar(raiz) {
  const git = (...argumentos) => {
    const { status, stdout, stderr } = spawnSync('git', argumentos, { cwd: raiz, encoding: 'utf8', env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
    return { ok: status === 0, texto: (stdout ?? '').trim(), falha: (stderr ?? '').trim() };
  };
  const contar = (intervalo) => Number(git('rev-list', '--count', intervalo).texto);

  if (!git('fetch', 'origin').ok) return { aviso: 'Não deu para falar com o GitHub. O app sai com o código que já está nesta pasta.' };
  const novos = contar('HEAD..origin/main');
  if (!novos) return {};

  const branch = git('branch', '--show-current').texto;
  if (branch !== 'main') {
    return { aviso: `A pasta está em "${branch || 'um commit solto'}", sem ${novos} mudança(s) da main. Para gerar a versão mais nova: git switch main` };
  }
  if (contar('origin/main..HEAD')) return { erro: 'A main desta pasta tem commits que não estão no GitHub. Junte os dois lados antes de gerar.' };

  // Junta num rascunho primeiro: se der conflito, nada na pasta é tocado.
  const locais = git('stash', 'create').texto;
  if (locais) {
    const rascunho = git('merge-tree', '--write-tree', '--name-only', '--no-messages', 'origin/main', locais);
    if (!rascunho.ok) {
      const arquivos = rascunho.texto.split('\n').slice(1).map((nome) => `  - ${nome}`).join('\n');
      return { erro: `Você e o GitHub mudaram as mesmas linhas:\n${arquivos}\nNada foi alterado. Resolva esses arquivos, ou gere sem atualizar: npm run ${process.env.npm_lifecycle_event ?? 'ipa'} -- --sem-atualizar` };
    }
  }
  const juntou = git('merge', '--ff-only', '--autostash', 'origin/main');
  if (!juntou.ok) return { erro: `O git não conseguiu atualizar a pasta:\n${juntou.falha}` };
  return { mudou: true, novos, guardou: Boolean(locais) };
}
