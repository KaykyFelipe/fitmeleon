import { useRef, useState, type ComponentRef } from 'react';
import type { TextInput } from 'react-native';

import { notify } from '@/components/toast';
import { haptic } from '@/lib/haptics';
import { useDemo } from '@/profile/demo';
import { useAuthor } from './author';
import { addComment } from './data';

type Props = { uid: string | undefined; postId: string; /** O comentário respondido, ou `null` no post. */ to: string | null; color: string; onSent?: () => void };

/** O texto de um comentário, do campo até o banco. Serve à tela do post e à folha da foto aberta. */
export function useWriting({ uid, postId, to, color, onSent }: Props) {
  const demo = useDemo();
  const author = useAuthor(uid);
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  const sent = useRef(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const body = text.trim();

  /** Limpa o campo e fecha o teclado. Ao fechar, o corretor do iPhone ainda troca a última palavra e a devolveria ao campo: até ele ser tocado de novo, nada entra. */
  const clear = () => {
    sent.current = true;
    setText('');
    field.current?.blur();
  };
  const send = async () => {
    if (!body || busy || (!uid && !demo)) return;
    setBusy(true);
    setMessage(null);
    // O comentário aparece na hora: o cartão já fecha, e o texto volta se não gravar.
    clear();
    onSent?.();
    try {
      await addComment(uid ?? '', postId, to, author.name, body);
      haptic.success();
      notify('Resposta enviada', { color });
    } catch (error) {
      // Sem internet, o Firestore guarda a resposta e manda depois: devolver o texto faria a pessoa publicar duas.
      if (error instanceof Error && error.message === 'tempo esgotado') notify('Sem internet. A resposta sai sozinha quando ela voltar.', { bad: true });
      else {
        setText(body);
        setMessage('O comentário não saiu. Confira a internet e tente de novo.');
      }
    } finally {
      setBusy(false);
    }
  };
  const change = (next: string) => {
    if (!sent.current) setText(next);
  };
  const focus = () => {
    sent.current = false;
  };
  return { field, text, body, busy, message, send, clear, change, focus, me: { id: uid, name: author.name } };
}
