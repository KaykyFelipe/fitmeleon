import { Dialog, DialogOption } from '@/components/dialog';
import { Cta } from '@/components/onboarding/controls';
import type { Goal, WeightPlace } from '@/onboarding/flow';

const SAYS: Record<Exclude<WeightPlace, 'acima'>, { title: string; text: string }> = {
  faixa: { title: 'Seu peso já está na faixa saudável', text: 'Quer mesmo emagrecer?' },
  baixo: { title: 'Seu peso já é baixo para a sua altura', text: 'Emagrecer agora pode fazer mal, então o app não corta suas calorias. Qual destes combina com você?' },
};

/** Quem quer emagrecer sem ter peso a perder responde antes de seguir. Com o peso já baixo, emagrecer não está entre as opções. */
export function LossDialog({ place, color, onPick, onClose }: { place: Exclude<WeightPlace, 'acima'>; color?: string; onPick: (goal: Goal) => void; onClose: () => void }) {
  return (
    <Dialog {...SAYS[place]} onClose={onClose}>
      <Cta label="Ganhar massa" color={color} onPress={() => onPick('ganhar')} />
      <DialogOption label="Manter o peso" onPress={() => onPick('manter')} />
      {place === 'faixa' && <DialogOption label="Sim, quero emagrecer" onPress={() => onPick('perder')} />}
    </Dialog>
  );
}
