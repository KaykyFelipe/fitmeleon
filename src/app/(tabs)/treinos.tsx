import { PlaceholderScreen } from '@/components/placeholder-screen';
import { MODALITIES } from '@/theme';

export default function TreinosScreen() {
  return (
    <PlaceholderScreen
      title="Treinos"
      accent={MODALITIES.gym.color}
      description="Registrar séries e cargas, WOD e treino em casa. A tela ainda será desenhada e entra na etapa 2."
    />
  );
}
