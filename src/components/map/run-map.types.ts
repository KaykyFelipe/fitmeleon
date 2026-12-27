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

export type ExploreMapProps = {
  segments: Point[][];
  color: string;
  /** Quanto da tela está coberto em cima e embaixo: o percurso cabe no que sobra. */
  top: number;
  bottom: number;
  satellite: boolean;
  /** O percurso veio de um post, sem as pontas: a largada, a chegada e os quilômetros não estão onde parecem. */
  trimmed: boolean;
  /** Muda quando a pessoa pede para enquadrar o percurso de novo. */
  fit: number;
  /** A pessoa mexeu no mapa. */
  onMove: () => void;
  label: string;
};
