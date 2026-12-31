import { Bytes, collection, deleteDoc, doc, onSnapshot, query, serverTimestamp, setDoc, updateDoc, where, writeBatch, type QuerySnapshot } from 'firebase/firestore';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { useEffect, useState } from 'react';

import { isDemo, useDemo } from '@/profile/demo';
import { usePlan, type Plan } from '@/profile/plan';
import { firebase } from '@/lib/firebase';
import { LEGAL_VERSION } from '@/legal/documents';
import { num } from '@/profile/data';
import { withTimeout } from '@/workouts/save';
import { newKey } from './diet';
import { usualItem, foodOf, type Item, type Values } from './foods';
import { barcodeOf, failOf, toPlate, type Plate, type PlateFail } from './plate';
import { ownItem, type OwnFood } from './diet-store';

/**
 * A foto vai em um pedido só da pessoa, `plates/{uid}`, e o servidor da IA responde em `plateAnswers/{uid}` e apaga a foto. O app nunca
 * fala direto com a IA: a chave fica só no servidor.
 */

/** O lado maior da foto que vai para a IA. Mais do que isso não melhora a conta e pesa no envio. */
const LONG_SIDE = 1400;
const MOST_BYTES = 700_000;
/** Depois disso, a tela desiste e apaga o pedido. */
const PATIENCE_MS = 80_000;
/** Os mesmos números de fábrica do painel. O servidor diz os de verdade na primeira foto. */
const LIMIT: Record<Plan, number> = { plus: 20, pro: 40, owner: 500 };

export type Allowance = { plan: Plan; /** Quantas fotos restam no mês. */ left: number; /** O registro de que ela autorizou. `null`: ainda não. */ consent: string | null };

const monthNow = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

/** Só com os dados de exemplo ligados, no desenvolvimento: dá para ver a tela sem plano e sem gastar com a IA. */
const DEMO: Allowance = { plan: 'plus', left: 17, consent: 'exemplo' };
const DEMO_ANSWER = {
  foods: [{ food: 'arroz-branco', grams: 140, low: 110, high: 180 }, { food: 'feijao-carioca', grams: 100, low: 75, high: 125 }, { food: 'frango-grelhado', grams: 120, low: 100, high: 145 }, { food: 'alface', grams: 25, low: 15, high: 35 }],
  doubts: [{ ask: 'A salada tem azeite?', food: 'azeite', grams: 8 }], sure: 'media', note: '',
};

/** `undefined`: lendo. `null`: sem plano, ou com ele vencido. */
export function useAllowance(uid: string | undefined): Allowance | null | undefined {
  const demo = useDemo();
  const plan = usePlan(uid);
  const [found, setFound] = useState<{ uid: string; use?: { month: string; used: number; limit: number } | null; consent?: string | null }>({ uid: '' });
  useEffect(() => {
    if (!uid) return;
    const put = (more: object) => setFound((f) => (f.uid === uid ? { ...f, ...more } : { uid, ...more }));
    const stops = [
      onSnapshot(doc(firebase().db, 'plateUse', uid), (s) => {
        const d = s.data();
        put({ use: d ? { month: String(d.month), used: num(d.used) ?? 0, limit: num(d.limit) ?? 0 } : null });
      }, () => put({ use: null })),
      onSnapshot(grants(uid), (s) => put({ consent: standing(s)[0] ?? null }), () => put({ consent: null })),
    ];
    return () => stops.forEach((stop) => stop());
  }, [uid]);
  if (!plan) return plan;
  if (demo) return DEMO;
  const { use, consent } = found.uid === uid ? found : ({} as Partial<typeof found>);
  if (use === undefined || consent === undefined) return undefined;
  return { plan, consent, left: Math.max(0, use?.month === monthNow() ? use.limit - use.used : LIMIT[plan]) };
}

const grants = (uid: string) => query(collection(firebase().db, 'users', uid, 'consents'), where('purpose', '==', 'foto_ia'));
const standing = (s: QuerySnapshot) => s.docs.filter((d) => d.data().withdrawnAt === null).map((d) => d.id);

/** As autorizações que valem. Vazio: nunca deu, ou já retirou. */
export function usePhotoGrants(uid: string): string[] {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => onSnapshot(grants(uid), (s) => setIds(standing(s)), () => setIds([])), [uid]);
  return ids;
}

/** A pessoa autoriza uma vez, antes da primeira foto. */
export async function allowPhotos(uid: string): Promise<string> {
  const record = doc(collection(firebase().db, 'users', uid, 'consents'));
  await withTimeout(setDoc(record, { purpose: 'foto_ia', textVersion: LEGAL_VERSION, grantedAt: serverTimestamp(), withdrawnAt: null }));
  return record.id;
}
export const withdrawPhotos = (uid: string, ids: string[]) => withTimeout(Promise.all(ids.map((id) => updateDoc(doc(firebase().db, 'users', uid, 'consents', id), { withdrawnAt: serverTimestamp() }))).then(() => {}));

/** Menor, em JPEG e sem os dados da câmera: hora, aparelho e lugar ficam no celular. */
async function shrink(photo: { uri: string; width: number; height: number }): Promise<Bytes | null> {
  for (const [side, compress] of [[LONG_SIDE, 0.82], [LONG_SIDE, 0.6], [1000, 0.55]] as const) {
    const work = ImageManipulator.manipulate(photo.uri);
    if (Math.max(photo.width, photo.height) > side) work.resize(photo.width > photo.height ? { width: side } : { height: side });
    const { base64 } = await (await work.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress, base64: true });
    if (!base64) return null;
    const bytes = Bytes.fromBase64String(base64.replace(/^data:[^,]*,/, ''));
    if (bytes.toUint8Array().length <= MOST_BYTES) return bytes;
  }
  return null;
}

/** Manda a foto e espera a IA. `stop` desiste e apaga o pedido. */
export function readPhoto(uid: string | undefined, { plan, consent }: Allowance, photo: { uri: string; width: number; height: number }): { answer: Promise<Plate | PlateFail>; stop: () => void } {
  if (isDemo() || !uid) return { answer: new Promise((done) => setTimeout(() => done(toPlate(DEMO_ANSWER)), 2500)), stop: () => {} };
  const { db } = firebase();
  const [asked, answered] = [doc(db, 'plates', uid), doc(db, 'plateAnswers', uid)];
  const id = newKey();
  let end: (said: Plate | PlateFail) => void = () => {};
  const answer = new Promise<Plate | PlateFail>((resolve) => {
    let over = false;
    let listening = () => {};
    const timer = setTimeout(() => end('ocupada'), PATIENCE_MS);
    end = (said) => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      listening();
      resolve(said);
      // Lida ou não, nem a foto nem a resposta precisam ficar no banco.
      const batch = writeBatch(db);
      batch.delete(asked);
      batch.delete(answered);
      batch.commit().catch(() => deleteDoc(asked).catch(() => {}));
    };
    const send = async () => {
      const image = await shrink(photo).catch(() => null);
      if (!image) return end('foto');
      if (over) return;
      listening = onSnapshot(answered, (snap) => {
        const d = snap.data();
        if (d?.id !== id) return;
        const plate = toPlate(d);
        end(d.fail ? failOf(d.fail) : plate.foods.length ? plate : 'sem-comida');
      }, () => end('erro'));
      await withTimeout(setDoc(asked, { id, image, plan, consent, at: serverTimestamp() }));
    };
    send().catch((e) => end((e as { code?: string }).code === 'permission-denied' ? 'plano' : 'sem-rede'));
  });
  return { answer, stop: () => end('ocupada') };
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
  return { code, item: { ...usualItem(food), ...(brand && { brand }), v } };
}
