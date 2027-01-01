import { notify } from '@/components/toast';
import { Toggle } from '@/components/toggle';
import { useGrants, withdraw } from '@/nutrition/ask';
import { useRankMember } from '@/profile/ranking';
import { useTheme } from '@/theme';
import { Group, Row, Tile } from './group';

/** Privacidade. A da IA só aparece para quem já autorizou a foto do prato, e é aqui que se retira.
 * Aparecer no Ranking começa ligado para todo mundo. Desligar apaga na hora e vale em qualquer celular. */
export function RankingSettings({ uid }: { uid: string }) {
  const { colors, modalities } = useTheme();
  const grants = useGrants(uid);
  const { joined, join, leave } = useRankMember(uid);
  const flip = (on: boolean) => void (on ? join() : leave()).catch(() => notify('Não deu para mudar agora. Tente de novo', { bad: true }));
  return (
    <Group title="Privacidade">
      <Row
        lead={<Tile icon="trophy" color={colors.gold} />} label="Aparecer no Ranking"
        right={joined !== undefined && <Toggle value={joined} onValueChange={flip} accessibilityLabel="Aparecer no Ranking" />}
      />
      {grants && grants.length > 0 && (
        <Row
          lead={<Tile icon="camera" color={modalities.meal.color} />} label="IA nas fotos do prato"
          right={<Toggle value onValueChange={() => void withdraw(uid, grants).catch(() => notify('Não deu para mudar agora. Tente de novo', { bad: true }))} accessibilityLabel="IA nas fotos do prato" />}
        />
      )}
    </Group>
  );
}
