import { notify } from '@/components/toast';
import { Toggle } from '@/components/toggle';
import { useAiGate } from '@/components/diet/ai-gate';
import { usePermit, withdrawAi } from '@/nutrition/permit';
import { usePlan } from '@/profile/plan';
import { useRankMember } from '@/profile/ranking';
import { useTheme } from '@/theme';
import { Group, Row, Tile } from './group';

/** O Ranking começa desligado para todo mundo; desligar apaga na hora e vale em qualquer celular. A inteligência artificial aparece para quem pode usar. */
export function PrivacySettings({ uid }: { uid: string }) {
  const { colors, modalities } = useTheme();
  const { joined, join, leave } = useRankMember(uid);
  const permit = usePermit(uid);
  const plan = usePlan(uid);
  const ai = useAiGate(uid);
  const failed = () => notify('Não deu para mudar agora. Tente de novo', { bad: true });
  return (
    <>
      <Group title="Privacidade">
        <Row
          lead={<Tile icon="trophy" color={colors.gold} />} label="Aparecer no Ranking"
          right={joined !== undefined && <Toggle value={joined} onValueChange={(on) => void (on ? join() : leave()).catch(failed)} accessibilityLabel="Aparecer no Ranking" />}
        />
        {permit !== undefined && (plan || permit) && (
          <Row
            lead={<Tile icon="creation" color={modalities.meal.color} />} label="Usar inteligência artificial"
            right={<Toggle value={permit !== null} onValueChange={(on) => (on ? ai.run(() => {}) : void withdrawAi(uid).catch(failed))} accessibilityLabel="Usar inteligência artificial" />}
          />
        )}
      </Group>
      {ai.dialog}
    </>
  );
}
