import { useState } from 'react';

import { Question, type Option } from '@/components/hold/drop';
import { HoldMenu, useMenu, type Done, type Opened } from '@/components/hold/menu';
import type { Meal } from '@/nutrition/diet';

type Props = Opened & Done & {
  meal: Meal;
  done: boolean;
  blank: boolean;
  onOpen: () => void;
  onCheck: () => void;
  /** Comeu só alguns alimentos. */
  onSome?: () => void;
  onNext?: () => void;
  onSort?: () => void;
  onEdit: () => void;
  onCopy?: () => void;
  onErase: () => void;
};

/** As opções de uma refeição, ao segurar a pasta dela. */
export function MealMenu({ meal, done, blank, onOpen, onCheck, onSome, onNext, onSort, onEdit, onCopy, onErase, onLeave, onClosed, ...opened }: Props) {
  const menu = useMenu({ onLeave, onClosed, dropped: opened.dropped });
  const [asking, setAsking] = useState(false);
  const { close } = menu;
  const options: Option[] = [
    ...(blank && !done ? [] : [{ label: done ? 'Desmarcar' : 'Comi essa', icon: done ? 'undo-variant' : 'check-bold', onPress: () => close(onCheck) } as const]),
    ...(onSome ? [{ label: 'Comi só uma parte', icon: 'format-list-checks', onPress: () => close(onSome) } as const] : []),
    ...(onNext ? [{ label: 'Pôr como a próxima', icon: 'arrow-collapse-down', onPress: () => close(onNext) } as const] : []),
    ...(onSort ? [{ label: 'Ordenar refeições', icon: 'sort', onPress: () => close(onSort) } as const] : []),
    { label: 'Nome e horário', icon: 'form-textbox', onPress: () => close(onEdit) },
    ...(onCopy ? [{ label: 'Duplicar', icon: 'content-copy', onPress: () => close(onCopy) } as const] : []),
    { label: 'Apagar refeição', icon: 'trash-can-outline', danger: true, onPress: () => setAsking(true) },
  ];
  return (
    <HoldMenu
      {...opened}
      menu={menu}
      options={options}
      open={{ label: `Abrir: ${meal.name}`, onPress: onOpen }}
      question={asking ? <Question title={`Apagar ${meal.name}?`} text="O que você já comeu continua anotado no dia." yes="Apagar" danger onYes={() => close(onErase)} onNo={() => close()} /> : null}
    />
  );
}
