import { useState } from 'react';

import { Question, type Option } from '@/components/hold/drop';
import { HoldMenu, useMenu, type Done, type Opened } from '@/components/hold/menu';
import { notify } from '@/components/toast';
import { block } from '@/feed/data';
import { useFollow } from '@/feed/follows';

/** As opções do perfil de outra pessoa. */
export function PersonMenu({ id, name, uid, onBlocked, onLeave, onClosed, ...opened }: Opened & Done & { id: string; name: string; uid: string | undefined; onBlocked: () => void }) {
  const menu = useMenu({ onLeave, onClosed });
  const [asking, setAsking] = useState(false);
  const follow = useFollow({ id, name }, uid);
  const { close } = menu;
  const run = async () => {
    try {
      await block(uid ?? '', { id, name });
      notify(`Você bloqueou ${name}. Dá para desfazer em Configurações.`);
      onBlocked();
    } catch {
      notify('Não deu certo. Confira a internet e tente de novo.', { bad: true });
    }
  };
  const options: Option[] = [
    ...(follow
      ? [
          {
            label: { none: 'Seguir', pending: 'Cancelar pedido', accepted: 'Deixar de seguir' }[follow.state],
            icon: follow.state === 'none' ? 'account-plus-outline' : 'account-minus-outline',
            onPress: () => close(() => void follow.press(true)),
          } as const,
        ]
      : []),
    { label: 'Bloquear', icon: 'account-cancel-outline', danger: true, onPress: () => setAsking(true) },
  ];
  return (
    <HoldMenu
      {...opened}
      menu={menu}
      options={options}
      question={
        asking ? <Question title={`Bloquear ${name}?`} text="Vocês deixam de ver os posts e comentários um do outro." yes="Bloquear" danger onYes={() => close(() => void run())} onNo={() => close()} /> : null
      }
    />
  );
}
