import { screenOf } from '@/lib/links';

/** Um link que abriu o app, já traduzido para a tela dele. */
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    return screenOf(path) ?? path;
  } catch {
    return path;
  }
}
