import type { Point } from '@/lib/geo';

export type LiveMapProps = {
  segments: Point[][];
  color: string;
  /** Onde a pessoa está. O mapa anda junto, até ela arrastar. */
  here: Point;
  /** Quanto da tela está coberto em cima e embaixo: a pessoa fica no meio do que sobra. */
  top: number;
  bottom: number;
  /** Com a tela travada, o mapa não responde ao toque. */
  locked?: boolean;
  label: string;
};

export type RouteOverviewProps = { segments: Point[][]; color: string; label: string };
