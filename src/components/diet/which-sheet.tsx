import { Sheet } from '@/components/sheet';
import type { Meal, Option } from '@/nutrition/diet';
import { OptionCard } from './option-card';

/** Com mais de uma opção, a pessoa diz qual comeu. */
export function WhichSheet({ meal, color, onPick, onClose }: { meal: Meal; color: string; onPick: (option: Option) => void; onClose: () => void }) {
  return (
    <Sheet visible title="Qual você comeu?" color={color} onClose={onClose}>
      {meal.options.map((o, i) => o.items.length > 0 && <OptionCard key={o.id} small option={o} name={`Opção ${i + 1}`} onPress={() => onPick(o)} />)}
    </Sheet>
  );
}
