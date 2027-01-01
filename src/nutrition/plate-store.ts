import { doc, onSnapshot } from 'firebase/firestore';
import { Bytes } from 'firebase/firestore/lite';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { useEffect, useState } from 'react';

import { isDemo, useDemo } from '@/profile/demo';
import { usePlan, type Plan } from '@/profile/plan';
import { bytesOf } from '@/lib/base64';
import { firebase } from '@/lib/firebase';
import { num } from '@/profile/data';
import { monthNow, request, type Waiting } from './ask';
import { usualItem, foodOf, foodOfItem, type Item, type Values } from './foods';
import { barcodeOf, failOf, toPlate, type Plate, type PlateFail } from './plate';
import { ownItem, type OwnFood } from './diet-store';

/** A foto vai em `plates/{uid}`, e a resposta volta em `plateAnswers/{uid}`. O caminho está em ask.ts. */

/** O lado maior da foto que vai para a IA. Mais do que isso não melhora a conta e pesa no envio. */
const LONG_SIDE = 1400;
const MOST_BYTES = 700_000;
/** Depois disso, a tela desiste e apaga o pedido. */
const PATIENCE_MS = 80_000;
/** Os mesmos números de fábrica do painel. O servidor diz os de verdade na primeira foto. */
const LIMIT: Record<Plan, number> = { plus: 20, pro: 40, owner: 500 };

export type Allowance = { plan: Plan; /** Quantas fotos restam no mês. */ left: number; };

/** Só com os dados de exemplo ligados, no desenvolvimento: dá para ver a tela sem plano e sem gastar com a IA. */
const DEMO: Allowance = { plan: 'plus', left: 17 };
const DEMO_ANSWERS = [{
  foods: [{ food: 'arroz-branco', grams: 140, low: 110, high: 180 }, { food: 'feijao-carioca', grams: 100, low: 75, high: 125 }, { food: 'frango-grelhado', grams: 120, low: 100, high: 145 }, { food: 'alface', grams: 25, low: 15, high: 35 }],
  doubts: [{ ask: 'A salada tem azeite?', food: 'azeite', grams: 8 }], sure: 'media', note: '',
}, { foods: [{ food: 'pao-frances', grams: 50, low: 45, high: 60 }], doubts: [{ ask: 'Tem queijo dentro?', food: 'mucarela', grams: 30 }], sure: 'alta', note: '' }, {
  foods: [{ food: 'salada-de-maionese', grams: 130, low: 95, high: 170 }, { food: 'carne-bovina', grams: 150, low: 120, high: 190 }, { food: 'costela-de-porco', grams: 35, low: 25, high: 50 }], doubts: [], sure: 'media', note: 'A fatia com gordura também pode ser panceta.',
}];
let shots = 0;

/** `undefined`: lendo. `null`: sem plano, ou com ele vencido. */
export function useAllowance(uid: string | undefined): Allowance | null | undefined {
  const demo = useDemo();
  const plan = usePlan(uid);
  const [found, setFound] = useState<{ uid: string; use: { month: string; used: number; limit: number } | null } | null>(null);
  useEffect(() => {
    if (!uid) return;
    return onSnapshot(doc(firebase().db, 'plateUse', uid), (s) => {
      const d = s.data();
      setFound({ uid, use: d ? { month: String(d.month), used: num(d.used) ?? 0, limit: num(d.limit) ?? 0 } : null });
    }, () => setFound({ uid, use: null }));
  }, [uid]);
  if (!plan) return plan;
  if (demo) return DEMO;
  if (found?.uid !== uid) return undefined;
  const { use } = found!;
  return { plan, left: Math.max(0, use?.month === monthNow() ? use.limit - use.used : LIMIT[plan]) };
}

/**
 * Menor, em JPEG e sem os dados da câmera: hora, aparelho e lugar ficam no celular. O limite vai já na leitura do arquivo: aberta inteira, a
 * foto de uma câmera nova ocupa centenas de MB na memória, e o celular fecha o aplicativo.
 */
async function shrink(uri: string): Promise<Bytes | null> {
  for (const [side, levels] of [[LONG_SIDE, [0.82, 0.6]], [1000, [0.55]]] as const) {
    const work = ImageManipulator.manipulate(uri, { maxWidth: side, maxHeight: side });
    const image = await work.renderAsync();
    try {
      for (const compress of levels) {
        const { base64 } = await image.saveAsync({ format: SaveFormat.JPEG, compress, base64: true });
        if (!base64) return null;
        const bytes = bytesOf(base64);
        if (bytes.length <= MOST_BYTES) return Bytes.fromUint8Array(bytes);
      }
    } finally {
      // Sem isto, a imagem fica na memória até o sistema resolver limpar.
      image.release();
      work.release();
    }
  }
  return null;
}

/** Manda a foto e espera a IA. `stop` desiste e apaga o pedido. */
export function readPhoto(uid: string | undefined, { plan }: Allowance, uri: string): Waiting<Plate | PlateFail> {
  if (isDemo() || !uid) return { answer: new Promise((done) => setTimeout(() => done(toPlate(DEMO_ANSWERS[shots++ % DEMO_ANSWERS.length]!)), 2500)), stop: () => {} };
  return request<Plate | PlateFail>(uid, ['plates', 'plateAnswers'], PATIENCE_MS,
    async () => {
      const image = await shrink(uri);
      return image && { image, plan };
    },
    (d) => {
      const plate = toPlate(d);
      return d.fail ? failOf(d.fail) : plate.foods.length ? plate : 'sem-comida';
    },
    'foto', (why) => (why === 'longe' ? 'ocupada' : why));
}

type Code = [food: string, brand: string, ...Values];
/** O produto de um código: primeiro o que a própria pessoa cadastrou, depois a nossa lista. A tabela de códigos só é lida aqui. */
export async function findBarcode(raw: string, own: Record<string, OwnFood>): Promise<{ code: string; item: Item | null } | null> {
  const code = barcodeOf(raw);
  if (!code) return null;
  if (own[code]) return { code, item: ownItem(own[code]) };
  const table = (await import('./barcodes.json')).default as unknown as Record<string, Code>;
  const found = Object.hasOwn(table, code) ? table[code] : undefined;
  const food = found && foodOf(found[0]);
  if (!found || !food) return { code, item: null };
  const [, brand, ...v] = found;
  // A porção comum é a da marca: a lata de 269 ml, a barra de 60 g.
  return { code, item: { ...usualItem(foodOfItem({ ...usualItem(food), ...(brand && { brand }) })), ...(brand && { brand }), v } };
}
