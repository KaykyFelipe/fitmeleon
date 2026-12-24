import { PlaceholderScreen } from '@/components/placeholder-screen';
import { useTheme } from '@/theme';

export default function DietaScreen() {
  const { modalities } = useTheme();
  return (
    <PlaceholderScreen
      title="Dieta"
      accent={modalities.meal.color}
      description="Registrar refeição e macros (kcal, proteína, carbo e gordura). A tela ainda será desenhada e entra na etapa 2."
    />
  );
}
