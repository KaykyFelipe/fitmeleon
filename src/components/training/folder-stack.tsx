import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { IconName } from '@/components/onboarding/controls';
import { Folder } from '@/components/neon';
import { FRONT, Pile, type Card } from '@/components/pile';
import { modalityLabel } from '@/components/profile/modality-picker';
import { Tap } from '@/components/tap';
import { haptic } from '@/lib/haptics';
import { isDemo } from '@/profile/demo';
import type { Activity } from '@/profile/types';
import { useTheme, type PlanModality } from '@/theme';
import { savePlanOrder } from '@/workouts/plan-store';
import { planMeta, planSize, reordered, type Plan } from '@/workouts/plans';
import { erasePlan, PlanMenu, savePlanChange } from './plan-menu';

const PLAY = 48;

/** O que o botão da pasta da frente faz. A de corrida é um roteiro: só abre a ficha. */
const ACTION: Record<PlanModality, { icon: IconName; label: string }> = {
  gym: { icon: 'play', label: 'Iniciar' },
  crossfit: { icon: 'check-bold', label: 'Registrar' },
  home: { icon: 'check-bold', label: 'Registrar' },
  run: { icon: 'arrow-right', label: 'Abrir' },
};

type Props = {
  /** Na ordem do rodízio: a primeira é a próxima da vez, e fica na frente. */
  plans: Plan[];
  history: Activity[];
  now: Date;
  width: number;
  uid: string | undefined;
  sorting: boolean;
  onSorting: (on: boolean) => void;
  swiped: string | null;
  onSwiped: (id: string | null) => void;
  onOpen: (plan: Plan) => void;
  onPlay: (plan: Plan) => void;
};

/** As fichas em uma pilha de pastas, com a próxima da vez na frente. */
export function FolderStack({ plans, history, now, width, uid, sorting, onSorting, swiped, onSwiped, onOpen, onPlay }: Props) {
  const { colors, modalities } = useTheme();
  /** A ordem que a pessoa acabou de dar, enquanto ela não volta do banco. */
  const [wanted, setWanted] = useState<string[] | null>(null);
  const same = wanted?.length === plans.length && plans.every((p) => wanted.includes(p.id));
  const turn = wanted && same ? wanted.map((id) => plans.find((p) => p.id === id)!) : plans;
  const planOf = (id: string) => plans.find((p) => p.id === id)!;

  /** `next` já vem com a próxima da vez primeiro. */
  const arrange = async (next: Plan[]) => {
    const ids = next.map((p) => p.id);
    if (ids.join() === turn.map((p) => p.id).join()) return;
    setWanted(ids);
    haptic.success();
    if (isDemo() || !uid) return;
    await savePlanChange(() => savePlanOrder(uid, reordered(next, Date.now())));
    setWanted(null);
  };
  const erase = async (plan: Plan) => {
    haptic.success();
    // Apagada, a pasta já saiu da pilha quando isto termina. Se não deu, ela volta para o lugar.
    await erasePlan(uid, plan);
    onSwiped(null);
  };

  const cards = [...turn].reverse().map((plan): Card => {
    const meta = planMeta(plan, history, now);
    const { icon, label } = ACTION[plan.modality];
    return {
      id: plan.id,
      name: plan.name,
      ink: colors.onColor,
      label: `Ficha ${plan.name}. ${plan === turn[0] ? 'Próxima da vez. ' : ''}${modalityLabel(plan.modality)}. ${meta}`,
      face: (look) => <Folder name={plan.name} meta={meta} note={planSize(plan)} modality={plan.modality} {...look} />,
      button: (open) => (
        <Tap style={[styles.play, { backgroundColor: colors.background }]} onPress={() => (plan.modality === 'run' ? open() : onPlay(plan))} accessibilityLabel={`${label} ${plan.name}`}>
          <MaterialCommunityIcons name={icon} size={icon === 'play' ? 27 : 23} color={modalities[plan.modality].color} style={icon === 'play' && styles.nudge} />
        </Tap>
      ),
      menu: (opened, done, open) => (
        <PlanMenu
          {...opened} {...done} plan={plan} all={plans} uid={uid} onOpen={open} onSort={() => onSorting(true)}
          onNext={turn[0]!.id === plan.id ? undefined : () => void arrange([plan, ...turn.filter((p) => p.id !== plan.id)])}
        />
      ),
    };
  });

  return (
    <Pile
      cards={cards} width={width} sorting={sorting} swiped={swiped} onSwiped={onSwiped} onOpen={(id) => onOpen(planOf(id))} onErase={(id) => void erase(planOf(id))}
      onArrange={(ids) => void arrange([...ids].reverse().map(planOf))}
    />
  );
}

/** Lugar da primeira ficha, para quem ainda não tem nenhuma. */
export function FirstFolder({ modality, width, onCreate }: { modality: PlanModality; width: number; onCreate: () => void }) {
  const { colors, modalities } = useTheme();
  return (
    <Tap onPress={onCreate} accessibilityLabel="Criar a primeira ficha">
      <Folder name="Sua primeira ficha" meta="Você escolhe o nome e o treino" modality={modality} width={width} height={FRONT} ghost gap={PLAY + 12} />
      <View style={[styles.corner, styles.play, { backgroundColor: modalities[modality].color }]}>
        <MaterialCommunityIcons name="plus" size={28} color={colors.onColor} />
      </View>
    </Tap>
  );
}

const styles = StyleSheet.create({
  corner: { position: 'absolute', right: 18, top: 63 },
  play: { width: PLAY, height: PLAY, borderRadius: PLAY / 2, alignItems: 'center', justifyContent: 'center' },
  nudge: { marginLeft: 2 },
});
