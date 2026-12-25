import { router } from 'expo-router';
import { useState } from 'react';

import { Question, type Option } from '@/components/hold/drop';
import { HoldMenu, useMenu, type Done, type Opened } from '@/components/hold/menu';
import { notify } from '@/components/toast';
import { Input } from '@/components/workouts/fields';
import { isDemo } from '@/profile/demo';
import { fonts, themed } from '@/theme';
import { deletePlan, duplicatePlan, renamePlan, savePlan } from '@/workouts/plan-store';
import { freeLetter, MAX_PLAN_NAME, type Plan } from '@/workouts/plans';

type Props = Opened & Done & {
  plan: Plan;
  /** As fichas do mesmo tipo, para saber se cabe uma cópia. */
  all: Plan[];
  uid: string | undefined;
  onOpen?: () => void;
  /** Só na pilha: arrumar todas, ou pôr esta na frente. */
  onSort?: () => void;
  onNext?: () => void;
  /** A tela que mostra só esta ficha sai antes de ela ser apagada. */
  onDeleted?: () => void;
};

/** Guarda, e avisa como foi. Sem internet, a mudança já aparece no aparelho e sobe depois. */
export async function savePlanChange(work: () => Promise<unknown>, did?: string, undo?: () => void) {
  if (isDemo()) return notify('Os dados de exemplo estão ligados: nada é salvo.', { bad: true });
  try {
    await work();
    if (did) notify(did, undo && { action: { label: 'Desfazer', onPress: undo } });
  } catch (error) {
    const late = error instanceof Error && error.message === 'tempo esgotado';
    notify(late ? 'Sem internet. A mudança sobe quando ela voltar.' : 'Não deu para salvar. Confira a internet e tente de novo.', { bad: true });
  }
}

const NO_ACCOUNT = 'sem conta';

/** Apaga a ficha e deixa alguns segundos para desfazer. Os treinos feitos com ela ficam no histórico. */
export const erasePlan = (uid: string | undefined, plan: Plan) =>
  savePlanChange(
    () => (uid ? deletePlan(uid, plan.id) : Promise.reject(new Error(NO_ACCOUNT))),
    'Ficha apagada',
    () => void savePlanChange(() => (uid ? savePlan(uid, plan, true) : Promise.reject(new Error(NO_ACCOUNT))), 'Ficha de volta'),
  );

/** As opções de uma ficha: na pilha da aba Treinos e na ficha aberta. */
export function PlanMenu({ plan, all, uid, onOpen, onSort, onNext, onDeleted, onLeave, onClosed, ...opened }: Props) {
  const styles = useStyles();
  const menu = useMenu({ onLeave, onClosed, dropped: opened.dropped });
  const [step, setStep] = useState<'menu' | 'rename' | 'delete'>('menu');
  const [name, setName] = useState(plan.name);
  const { close } = menu;
  const params = { id: plan.id };
  const save = (work: (uid: string) => Promise<unknown>, did?: string) => void savePlanChange(() => (uid ? work(uid) : Promise.reject(new Error(NO_ACCOUNT))), did);

  const options: Option[] = [
    ...(onNext ? [{ label: 'Pôr como a próxima', icon: 'arrow-collapse-down', onPress: () => close(onNext) } as const] : []),
    ...(onSort && all.length > 1 ? [{ label: 'Ordenar fichas', icon: 'sort', onPress: () => close(onSort) } as const] : []),
    { label: 'Renomear', icon: 'form-textbox', onPress: () => setStep('rename') },
    { label: 'Editar exercícios', icon: 'pencil-outline', onPress: () => close(() => router.push({ pathname: '/editar-ficha', params })) },
    ...(plan.modality === 'gym' ? [{ label: 'Ver evolução', icon: 'chart-bar', onPress: () => close(() => router.push({ pathname: '/evolucao-ficha/[id]', params })) } as const] : []),
    ...(freeLetter(all) ? [{ label: 'Duplicar', icon: 'content-copy', onPress: () => close(() => save((id) => duplicatePlan(id, plan, all), 'Ficha duplicada')) } as const] : []),
    { label: 'Apagar ficha', icon: 'trash-can-outline', danger: true, onPress: () => setStep('delete') },
  ];

  const rename = () => {
    const next = name.trim();
    if (!next) return;
    close(() => next !== plan.name && save((id) => renamePlan(id, plan, next)));
  };
  const erase = () =>
    close(() => {
      onDeleted?.();
      void erasePlan(uid, plan);
    });

  return (
    <HoldMenu
      {...opened}
      menu={menu}
      options={options}
      open={{ label: `Abrir a ficha ${plan.name}`, onPress: onOpen }}
      middle={step === 'rename' ? 0.33 : 0.5}
      question={
        step === 'rename' ? (
          <Question title="Renomear ficha" yes="Salvar" disabled={!name.trim()} onYes={rename} onNo={() => close()}>
            <Input
              style={styles.name} value={name} onChangeText={setName} maxLength={MAX_PLAN_NAME} autoFocus selectTextOnFocus returnKeyType="done" onSubmitEditing={rename}
              accessibilityLabel="Nome da ficha"
            />
          </Question>
        ) : step === 'delete' ? (
          <Question title={`Apagar ${plan.name}?`} text="Os treinos que você já fez com ela ficam no histórico." yes="Apagar" danger onYes={erase} onNo={() => close()} />
        ) : null
      }
    />
  );
}

const useStyles = themed(({ colors }) => ({
  name: { marginTop: -8, marginBottom: 16, borderRadius: 23, textAlign: 'center', fontFamily: fonts.titleMedium, fontSize: 17, backgroundColor: colors.veil, borderColor: colors.hairline },
}));
