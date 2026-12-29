import { useState } from 'react';

import { Dialog } from '@/components/dialog';
import { Cta, TextButton } from '@/components/onboarding/controls';
import { notify } from '@/components/toast';
import { Toggle } from '@/components/toggle';
import { useRankMember } from '@/profile/ranking';
import { useTheme } from '@/theme';
import { Group, Row, Tile } from './group';

const failed = () => notify('Não deu para mudar agora. Tente de novo', { bad: true });

/** Aparecer no Ranking. Começa desligado: ligar conta antes o que os outros vão ver, e desligar apaga na hora. */
export function RankingSettings({ uid }: { uid: string }) {
  const { colors } = useTheme();
  const { joined, days, join, leave } = useRankMember(uid);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);

  const flip = (on: boolean) => {
    if (!on) return void leave().catch(failed);
    if (days === undefined) return;
    if (days === 0) return notify('Treine hoje para começar uma sequência e aparecer');
    setAsking(true);
  };
  const accept = async () => {
    setBusy(true);
    await join().catch(failed);
    setBusy(false);
    setAsking(false);
  };
  return (
    <>
      <Group title="Privacidade">
        <Row
          lead={<Tile icon="trophy" color={colors.gold} />} label="Aparecer no Ranking"
          right={<Toggle value={joined === true || asking} onValueChange={flip} accessibilityLabel="Aparecer no Ranking" />}
        />
      </Group>
      {asking && (
        <Dialog title="Aparecer no Ranking?" text="Quem usa o app verá seu nome, sua sequência, seu recorde e sua modalidade mais feita." onClose={() => setAsking(false)}>
          <Cta label="Aparecer" onPress={() => void accept()} busy={busy} />
          <TextButton label="Agora não" onPress={() => setAsking(false)} />
        </Dialog>
      )}
    </>
  );
}
