import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useRef, type ComponentProps, type ComponentRef, type ReactNode } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';

import { useLeon } from '@/components/leon/stage';
import { Chip, ChipRow } from '@/components/onboarding/controls';
import { Reveal } from '@/components/onboarding/reveal';
import { Tap } from '@/components/tap';
import { Toggle } from '@/components/toggle';
import type { Meal, MealKind, Wishes } from '@/nutrition/diet';
import { foodOf } from '@/nutrition/foods';
import { ANYTHING, likesFor, nosFor, type Eats, type StepId } from '@/nutrition/talk';
import { fonts, themed, useTheme } from '@/theme';
import { FoodArt } from '../art';
import { ALL_KINDS, MealTiles } from '../meal-tiles';
import type { From } from './plate';

export const QUESTIONS: Record<StepId, string> = {
  meals: 'Quais refeições você faz?', likes: 'O que não pode faltar?', no: 'E o que você não come?', shrimp: 'E camarão, pode?', fruit: 'Gosta de fruta?', sweet: 'E um chocolatinho?', day: 'Como é o seu dia?', more: 'Quer pedir mais alguma coisa?',
};
export const artOfFood = (id: string) => foodOf(id)?.art ?? 'prato';
/** O recorte que voa para o prato, ou que o Leon come, em cada escolha. */
export const NO_ART: Record<string, string> = { peixe: 'tilapia', figado: 'figado-bovino', cebola: 'cebola', leite: 'leite-integral', jilo: 'jilo', camarao: 'camarao' };

type Props = {
  step: StepId; wishes: Wishes; who: Eats; color: string;
  /** As refeições da conversa, que a primeira pergunta liga e desliga. */
  meals: Meal[]; onMeal: (kind: MealKind) => void;
  /** `food` voa para o prato; `bite` é o que o Leon come. */
  onPick: (patch: Partial<Wishes>, more?: { food?: { id: string; food: string; off?: boolean }; bite?: string; from?: From; next?: boolean }) => void;
};

/** As respostas de toque de cada pergunta. */
export function Answers({ step, wishes: w, who, color, meals, onMeal, onPick }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const { height, width } = useWindowDimensions();
  const small = height < 740;
  if (step === 'meals')
    return (
      <Reveal index={2}>
        <MealTiles multiple options={ALL_KINDS} on={who.kinds} note={(kind) => meals.find((m) => m.kind === kind)?.time} color={color} onPress={onMeal} />
      </Reveal>
    );
  if (step === 'likes') {
    const size = small ? 62 : 80;
    return (
      <View style={styles.grid}>
        {likesFor(who.avoid).map((c, i) => {
          const on = w.likes.includes(c.id);
          return (
            <Reveal key={c.id} index={i} style={{ width: (Math.min(width, 520) - 40) / 3 }}>
              <Spot
                on={on} multiple label={c.label} style={[styles.cell, small && styles.cellSmall]}
                onPress={(from) => onPick({ likes: on ? w.likes.filter((x) => x !== c.id) : [...w.likes, c.id] }, { food: { id: c.id, food: c.food, off: on }, from: { ...from, size } })}>
                <View style={on && styles.taken}>
                  <FoodArt art={artOfFood(c.food)} size={size} />
                </View>
                {on && (
                  <View style={[styles.check, { backgroundColor: color, top: size / 2 - 13 }]}>
                    <MaterialCommunityIcons name="check-bold" size={16} color={colors.onColor} />
                  </View>
                )}
                <Text style={[styles.cellText, on && { color }]} numberOfLines={1} maxFontSizeMultiplier={1.1}>
                  {c.label}
                </Text>
              </Spot>
            </Reveal>
          );
        })}
      </View>
    );
  }
  if (step === 'no')
    return (
      <Reveal index={2}>
        <ChipRow>
          {nosFor(who.avoid, w.likes).map((n) => {
            const on = w.no.includes(n.id);
            return <Chip key={n.id} label={n.label} selected={on} color={color} onPress={() => onPick({ no: on ? w.no.filter((x) => x !== n.id) : [...w.no.filter((x) => x !== ANYTHING), n.id] }, on ? undefined : { bite: n.id })} />;
          })}
          <Chip label="Como de tudo" selected={w.no.includes(ANYTHING)} color={color} onPress={() => onPick({ no: w.no.includes(ANYTHING) ? [] : [ANYTHING] }, { next: !w.no.includes(ANYTHING) })} />
        </ChipRow>
      </Reveal>
    );
  if (step === 'shrimp') {
    const off = w.no.includes('camarao');
    return (
      <Reveal index={2} style={styles.pair}>
        {([['Pode', false], ['Também não', true]] as const).map(([label, no]) => (
          <Tap
            key={label} style={[styles.big, no && off && { backgroundColor: color, borderColor: color }]} accessibilityRole="radio" aria-checked={no && off}
            onPress={() => onPick({ no: [...w.no.filter((x) => x !== 'camarao'), ...(no ? ['camarao'] : [])] }, { bite: no ? 'camarao' : undefined, next: true })}>
            <Text style={[styles.bigText, no && off && { color: colors.onColor }]} maxFontSizeMultiplier={1.2}>
              {label}
            </Text>
          </Tap>
        ))}
      </Reveal>
    );
  }
  if (step === 'fruit') {
    const pick = (fruit: Wishes['fruit'], food?: string) => (from: From) => onPick({ fruit }, { food: { id: 'fruta', food: food ?? '', off: !food }, from, next: true });
    return (
      <View style={styles.list}>
        {who.kinds.includes('almoco') && <Row index={2} label="Sim, depois do almoço" art="manga" on={w.fruit === 'almoco'} color={color} onPress={pick('almoco', 'manga')} />}
        <Row index={3} label={who.kinds.includes('lanche') ? 'Só no lanche' : 'Fora do almoço e da janta'} art="morango" on={w.fruit === 'lanche'} color={color} onPress={pick('lanche', 'morango')} />
        <Row index={4} label="Não gosto" on={w.fruit === 'nao'} color={color} onPress={pick('nao')} />
      </View>
    );
  }
  if (step === 'sweet') {
    const both = who.kinds.includes('almoco') && who.kinds.includes('jantar');
    const choose = (id: 'almoco' | 'jantar') => (from: From) => onPick({ sweet: id }, { food: { id: 'doce', food: 'chocolate-ao-leite' }, from, next: true });
    const tile = (id: 'almoco' | 'jantar', label: string, icon: IconName, tint: string) => (
      <Reveal index={3} style={styles.flex}>
        <Spot
          on={w.sweet === id} label={label} style={[styles.tile, w.sweet === id && { backgroundColor: color, borderColor: color }]}
          onPress={choose(id)}>
          <MaterialCommunityIcons name={icon} size={36} color={w.sweet === id ? colors.onColor : tint} />
          <Text style={[styles.tileText, w.sweet === id && { color: colors.onColor }]} maxFontSizeMultiplier={1.15}>
            {label}
          </Text>
        </Spot>
      </Reveal>
    );
    return (
      <View style={styles.list}>
        {!small && (
          <Reveal index={1} pop style={styles.center}>
            <FoodArt art={artOfFood('chocolate-ao-leite')} size={128} />
          </Reveal>
        )}
        {both ? (
          <View style={styles.tiles}>
            {tile('almoco', 'Depois do almoço', 'weather-sunny', colors.gold)}
            {tile('jantar', 'Depois da janta', 'weather-night', '#8f9dff')}
          </View>
        ) : who.kinds.includes('almoco') ? (
          <Row index={3} label="Depois do almoço" icon="weather-sunny" on={w.sweet === 'almoco'} color={color} onPress={choose('almoco')} />
        ) : (
          <Row index={3} label="Depois da janta" icon="weather-night" on={w.sweet === 'jantar'} color={color} onPress={choose('jantar')} />
        )}
        <Reveal index={4} style={styles.center}>
          <Chip label="Não precisa" single selected={w.sweet === 'nao'} color={color} onPress={() => onPick({ sweet: 'nao' }, { food: { id: 'doce', food: '', off: true }, next: true })} />
        </Reveal>
      </View>
    );
  }
  if (step === 'day')
    return (
      <View style={styles.list}>
        {([['marmita', 'Faço marmita', 'food-takeout-box-outline'], ['casa', 'Cozinho na hora', 'pot-steam-outline'], ['fora', 'Como fora', 'store-outline']] as const).map(([id, label, icon], i) => (
          <Row key={id} index={i + 2} label={label} icon={icon} on={w.day === id} color={color} onPress={() => onPick({ day: w.day === id ? '' : id })} />
        ))}
        <Reveal index={5} style={styles.toggle}>
          <Text style={styles.toggleText}>Quero gastar pouco</Text>
          <Toggle value={w.cheap} onValueChange={(cheap) => onPick({ cheap })} accessibilityLabel="Quero gastar pouco" />
        </Reveal>
      </View>
    );
  return null;
}

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

/** Uma escolha que sabe onde está na tela, para a comida sair dali. */
function Spot({ on, multiple = false, label, style, onPress, children }: { on: boolean; multiple?: boolean; label: string; style: ComponentProps<typeof Tap>['style']; onPress: (from: From) => void; children: ReactNode }) {
  const { root } = useLeon();
  const box = useRef<ComponentRef<typeof View>>(null);
  const press = () => {
    if (!root.current || !box.current) return onPress({ x: 0, y: 0, size: 0 });
    box.current.measureLayout(root.current, (x, y, width, height) => onPress({ x: x + width / 2, y: y + Math.min(height, 88) / 2, size: 72 }));
  };
  return (
    <View ref={box} collapsable={false}>
      <Tap style={style} onPress={press} accessibilityRole={multiple ? 'checkbox' : 'radio'} aria-checked={on} accessibilityLabel={label}>
        {children}
      </Tap>
    </View>
  );
}

function Row({ index, label, art, icon, on, color, onPress }: { index: number; label: string; art?: string; icon?: IconName; on: boolean; color: string; onPress: (from: From) => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Reveal index={index}>
      <Spot on={on} label={label} style={[styles.row, icon && styles.rowLow, on && { backgroundColor: color, borderColor: color }]} onPress={onPress}>
        {icon && <MaterialCommunityIcons name={icon} size={30} color={on ? colors.onColor : color} />}
        <Text style={[styles.rowText, on && { color: colors.onColor }]} maxFontSizeMultiplier={1.15}>
          {label}
        </Text>
        {art && !on && <FoodArt art={artOfFood(art)} size={62} />}
      </Spot>
    </Reveal>
  );
}

const useStyles = themed(({ colors }) => ({
  flex: { flex: 1 },
  center: { alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: 4, rowGap: 12 },
  cell: { alignItems: 'center', gap: 5, minHeight: 108 },
  cellSmall: { minHeight: 86, gap: 3 },
  cellText: { fontFamily: fonts.bodySemiBold, fontSize: 14, lineHeight: 18, color: colors.text },
  taken: { opacity: 0.28 },
  check: { position: 'absolute', width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  pair: { flexDirection: 'row', justifyContent: 'center', gap: 10 },
  big: { minHeight: 58, paddingHorizontal: 28, borderRadius: 29, borderWidth: 1.5, borderColor: colors.cardBorder, backgroundColor: colors.card, justifyContent: 'center' },
  bigText: { fontFamily: fonts.bodySemiBold, fontSize: 18, color: colors.text },
  list: { gap: 11 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 78, paddingLeft: 20, paddingRight: 12, borderRadius: 22, borderCurve: 'continuous', borderWidth: 1.5, borderColor: colors.cardBorder, backgroundColor: colors.card },
  rowLow: { minHeight: 68 },
  rowText: { flex: 1, fontFamily: fonts.title, fontSize: 19, lineHeight: 24, letterSpacing: -0.3, color: colors.text },
  tiles: { flexDirection: 'row', gap: 12 },
  tile: { minHeight: 138, padding: 16, justifyContent: 'space-between', borderRadius: 24, borderCurve: 'continuous', borderWidth: 1.5, borderColor: colors.cardBorder, backgroundColor: colors.card },
  tileText: { fontFamily: fonts.title, fontSize: 19, lineHeight: 23, letterSpacing: -0.3, color: colors.text },
  toggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, paddingHorizontal: 8 },
  toggleText: { fontFamily: fonts.bodySemiBold, fontSize: 16, color: colors.text },
}));
