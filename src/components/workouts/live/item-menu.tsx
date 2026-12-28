import type { Option, Spot, Top } from '@/components/hold/drop';
import { HoldMenu, useMenu } from '@/components/hold/menu';
import { blockAt, blocksOf, comboName } from '@/workouts/combos';
import { joinNames } from '@/workouts/describe';
import { canDefer, canPair, canReplace, deferItem, joinBlocks, madeSets, markAll, moveBlock, removeItem, skipItem, splitItem, type LiveSession } from '@/workouts/live';
import { openExercise } from '@/workouts/open-exercise';

type Props = {
  session: LiveSession;
  item: number;
  spot: Spot;
  /** O exercício mudou de lugar, e o menu continua nele. */
  onMoved: (item: number) => void;
  apply: (change: (s: LiveSession) => LiveSession) => void;
  onReplace: (item: number) => void;
  onClosed: () => void;
};

/** As opções de um exercício, no vidro que cresce dos três pontinhos: a ordem no alto, depois o que fazer com ele, com quem fazer junto e, por último, tirar. */
export function ItemMenu({ session, item: i, spot, onMoved, apply, onReplace, onClosed }: Props) {
  const menu = useMenu({ onLeave: () => {}, onClosed });
  const { close } = menu;
  const answer = (change: (s: LiveSession, now: number) => LiveSession) => close(() => apply((s) => change(s, Date.now())));

  const item = session.items[i];
  const blocks = blocksOf(session.items);
  const mine = blockAt(session.items, i);
  const names = (b: number) => joinNames(blocks[b].filter((k) => k !== i).map((k) => session.items[k].name));
  const combo = comboName(blocks[mine].length);
  const together = blocks[mine].length > 1;
  const open = item.sets.some((r) => !r.done);
  /** Para quem não arrasta: junta com o de baixo ou, se não der, com o de cima. */
  const other = [mine + 1, mine - 1].find((b) => canPair(session, mine, b));
  /** O menu continua aberto: dá para subir ou descer vários lugares. O bi-set anda inteiro. */
  const move = (to: number) => () => {
    apply((s) => moveBlock(s, mine, to, Date.now()));
    onMoved(i + (to > mine ? 1 : -1) * blocks[to].length);
  };

  const top: Top = {
    title: item.name,
    detail: `${i + 1}º de ${session.items.length}${together ? ` · ${combo} com ${names(mine).toLowerCase()}` : ''}`,
    buttons:
      blocks.length > 1
        ? [
            { label: 'Subir', icon: 'arrow-up', disabled: mine === 0, onPress: move(mine - 1) },
            { label: 'Descer', icon: 'arrow-down', disabled: mine === blocks.length - 1, onPress: move(mine + 1) },
            { label: 'Por último', icon: 'arrow-collapse-down', disabled: !canDefer(session, i), onPress: () => answer((s, now) => deferItem(s, i, now)) },
          ]
        : [],
  };
  const options: Option[] = [
    { label: item.cardio ? 'Como se faz' : 'Evolução e como se faz', icon: 'chart-line', onPress: () => close(() => openExercise(item.name)) },
    ...(open ? [{ label: item.cardio ? 'Marcar como feito' : 'Marcar todas as séries', icon: 'check-all', onPress: () => answer((s, now) => markAll(s, i, now)) } as const] : []),
    ...(canReplace(item) ? [{ label: 'Substituir exercício', icon: 'swap-horizontal', apart: true, onPress: () => close(() => onReplace(i)) } as const] : []),
    ...(other !== undefined
      ? [
          {
            label: `Fazer ${comboName(blocks[mine].length + blocks[other].length).toLowerCase()}`, icon: 'link-variant', detail: `com ${names(other).toLowerCase()}`, apart: !canReplace(item),
            onPress: () => answer((s, now) => joinBlocks(s, Math.max(mine, other), Math.min(mine, other), now)),
          } as const,
        ]
      : []),
    ...(together ? [{ label: `Separar do ${combo.toLowerCase()}`, icon: 'link-variant-off', apart: other === undefined && !canReplace(item), onPress: () => answer((s, now) => splitItem(s, i, now)) } as const] : []),
    ...(open && !item.skipped ? [{ label: 'Pular por hoje', icon: 'debug-step-over', apart: true, onPress: () => answer((s, now) => skipItem(s, i, now)) } as const] : []),
    ...(madeSets(item).length === 0
      ? [{ label: 'Tirar do treino', icon: 'trash-can-outline', danger: true, apart: !open || item.skipped === true, onPress: () => answer((s) => removeItem(s, i)) } as const]
      : []),
  ];
  return <HoldMenu spot={spot} menu={menu} options={options} top={top} />;
}
