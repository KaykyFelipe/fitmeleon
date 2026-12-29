import { useCallback, useRef } from 'react';
import { Linking, Platform } from 'react-native';

import { notify } from '@/components/toast';
import { haptic } from '@/lib/haptics';
import { health } from '@/lib/health';
import { PHONE, SOURCE } from '@/lib/steps/device';
import { connect } from '@/lib/steps/store';
import type { HealthPart, StepSource } from '@/lib/steps/types';

/** Conectar abre direto a tela do Apple Saúde ou a permissão do contador, sem nenhuma tela do Fitmeleon antes. O resultado vem em um aviso curto. */
export function useConnect(uid: string | undefined, color?: string) {
  const busy = useRef(false);
  return useCallback(
    async (parts: HealthPart[] = ['steps', 'calories'], sources?: StepSource[]) => {
      if (busy.current) return;
      busy.current = true;
      const { outcome, source } = await connect(uid, parts, sources).catch(() => ({ outcome: 'unavailable' as const, source: null }));
      busy.current = false;
      if (outcome === 'on') {
        haptic.success();
        return notify(source === 'phone' ? `${PHONE.charAt(0).toUpperCase()}${PHONE.slice(1)} ligado` : `${SOURCE} conectado`, { color });
      }
      if (outcome === 'offline') return notify('Sem internet para registrar a sua autorização. Tente de novo', { bad: true });
      if (outcome === 'denied')
        return notify('Você não liberou a leitura', {
          bad: true,
          action: { label: 'Ajustes', onPress: () => void (source === 'health' ? health.open() : Linking.openSettings()).catch(() => {}) },
        });
      if (Platform.OS === 'web') return notify('Conecte pelo app no celular', { bad: true });
      notify(sources?.[0] === 'health' ? `Esta instalação não tem acesso ao ${SOURCE}` : 'Este celular não conta passos', { bad: true });
    },
    [color, uid],
  );
}
