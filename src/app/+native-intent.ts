import { screenOf } from '@/lib/links';
import { targetOfLink } from '@/notices/plan';
import { tapped } from '@/notices/taps';

/** Um link que abriu o app, já traduzido para a tela dele. */
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }) {
  try {
    const target = targetOfLink(path);
    if (target !== undefined) {
      if (target) tapped(target);
      // A Ilha Dinâmica não tem tela própria: quem abre a certa é o NoticeCenter.
      return initial ? '/' : null;
    }
    return screenOf(path) ?? path;
  } catch {
    return path;
  }
}
