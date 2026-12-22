import Svg, { Circle, G, Path } from 'react-native-svg';

/** Silhueta neutra, sem rosto nem gênero. `width` vai de 0 (mais fina) a 1 (mais larga). */
export function BodyShape({ width: w, color, height = 112 }: { width: number; color: string; height?: number }) {
  const shoulder = 17 + w * 7;
  const waist = 11 + w * 16;
  const hip = 14 + w * 11;
  const ankle = 5 + w * 2;
  const hand = Math.max(shoulder + 5, waist + 6 + w * 2);
  // Metade do corpo; a outra é o espelho.
  const half = [
    'M49.5 31',
    `C${50 + shoulder * 0.7} 31 ${50 + shoulder} 34 ${50 + shoulder} 42`,
    `C${50 + shoulder} 52 ${50 + waist} 56 ${50 + waist} 67`,
    `C${50 + waist} 76 ${50 + hip} 78 ${50 + hip} 88`,
    `C${50 + hip} 102 ${52 + ankle * 2} 116 ${51 + ankle * 2} 131`,
    `Q${51.5 + ankle} 139 52 131`,
    'L50.5 96 L49.5 94 Z',
  ].join(' ');
  const arm = `M${50 + shoulder - 3} 41 C${50 + shoulder + 5} 52 ${50 + hand} 62 ${50 + hand} 80`;
  const side = (
    <>
      <Path d={half} fill={color} />
      <Path d={arm} stroke={color} strokeWidth={7 + w * 3} strokeLinecap="round" fill="none" />
    </>
  );
  return (
    <Svg width={height * 0.72} height={height} viewBox="0 0 100 140" aria-hidden>
      <Circle cx={50} cy={16} r={10.5} fill={color} />
      <Path d="M44.5 23 H55.5 V36 H44.5 Z" fill={color} />
      {side}
      <G transform="translate(100 0) scale(-1 1)">{side}</G>
    </Svg>
  );
}
