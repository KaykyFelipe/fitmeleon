import { notify } from '@/components/toast';
import { Toggle } from '@/components/toggle';
import { useRankMember } from '@/profile/ranking';
import { useTheme } from '@/theme';
import { Group, Row, Tile } from './group';

/** Aparecer no Ranking. Começa ligado para todo mundo. Desligar apaga na hora e vale em qualquer celular. */
export function RankingSettings({ uid }: { uid: string }) {
  const { colors } = useTheme();
  const { joined, join, leave } = useRankMember(uid);
  const flip = (on: boolean) => void (on ? join() : leave()).catch(() => notify('Não deu para mudar agora. Tente de novo', { bad: true }));
  return (
    <Group title="Privacidade">
      <Row
        lead={<Tile icon="trophy" color={colors.gold} />} label="Aparecer no Ranking"
        right={joined !== undefined && <Toggle value={joined} onValueChange={flip} accessibilityLabel="Aparecer no Ranking" />}
      />
    </Group>
  );
}
