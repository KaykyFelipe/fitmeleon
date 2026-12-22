import { PlaceholderScreen } from '@/components/placeholder-screen';
import { MODALITIES } from '@/theme';

export default function DietaScreen() {
  return (
    <PlaceholderScreen
      title="Dieta"
      accent={MODALITIES.meal.color}
      description="Registrar refeição e macros (kcal, proteína, carbo e gordura). A tela ainda será desenhada e entra na etapa 2."
    />
  );
}
