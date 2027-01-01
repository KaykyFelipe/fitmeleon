import { Toggle } from '@/components/toggle';
import { canNotify } from '@/lib/notifications';
import type { Kind } from '@/notices/plan';
import { useWanted } from '@/notices/prefs';
import { useTheme } from '@/theme';
import { Group, Row, Tile } from './group';

/** O que chega como aviso neste celular. Sem a permissão do sistema, tudo aparece desligado, e ligar pede por ela. */
export function NoticeSettings({ uid }: { uid: string }) {
  const { colors, modalities } = useTheme();
  const { wanted, set } = useWanted(uid);
  if (!canNotify) return null;
  const key = (kind: Kind, label: string) => wanted && <Toggle value={wanted[kind]} onValueChange={(on) => void set(kind, on)} accessibilityLabel={label} />;
  return (
    <Group title="Notificações">
      <Row lead={<Tile icon="account-plus" color={colors.action} />} label="Novos seguidores" right={key('follows', 'Notificações de novos seguidores')} />
      <Row lead={<Tile icon="silverware-fork-knife" color={modalities.meal.color} />} label="Hora das refeições" right={key('meals', 'Notificações na hora das refeições')} />
      <Row lead={<Tile icon="cup-water" color="#3d8bff" />} label="Beber água" right={key('water', 'Notificações para beber água')} />
    </Group>
  );
}
