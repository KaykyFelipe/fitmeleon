import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

type Props = { size: number; colors: readonly string[]; strokeWidth?: number; children?: ReactNode };

/** Aro em volta da foto, dividido igualmente entre as cores (ex.: as quatro modalidades no perfil). */
export function ModalityRing({ size, colors, strokeWidth = 3, children }: Props) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const gap = colors.length > 1 ? 4 : 0;
  const segment = circumference / colors.length;

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        {colors.map((color, i) => (
          <Circle
            key={`${color}-${i}`}
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${segment - gap} ${circumference - segment + gap}`}
            strokeDashoffset={-i * segment}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        ))}
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({ center: { alignItems: 'center', justifyContent: 'center' } });
