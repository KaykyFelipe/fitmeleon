import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';

import { firebase } from '@/lib/firebase';
import type { Photo } from './post';

/** Foto escolhida, já pronta para subir. */
export type LocalPhoto = { uri: string; width: number; height: number };

const LONG_SIDE = 1600;
/** Foto do perfil: um quadrado que chega para a tela inteira de um aro. */
const FACE_SIDE = 512;
const RETRY_MS = 25_000;

/**
 * Refaz a imagem em JPEG, menor. O arquivo novo nasce sem os dados da câmera: hora, aparelho e, principalmente, o lugar
 * onde a foto foi tirada (docs/especificacao.md, seção 9). Nenhuma foto sobe sem passar por aqui.
 */
async function clean({ uri, width, height }: ImagePicker.ImagePickerAsset, square = false): Promise<LocalPhoto> {
  const work = ImageManipulator.manipulate(uri);
  if (square) {
    const side = Math.min(width, height);
    work.crop({ originX: Math.floor((width - side) / 2), originY: Math.floor((height - side) / 2), width: side, height: side });
    if (side > FACE_SIDE) work.resize({ width: FACE_SIDE, height: FACE_SIDE });
  } else if (Math.max(width, height) > LONG_SIDE) work.resize(width > height ? { width: LONG_SIDE } : { height: LONG_SIDE });
  const saved = await (await work.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.82 });
  return { uri: saved.uri, width: saved.width, height: saved.height };
}

/** O seletor do próprio sistema: o app só recebe as fotos tocadas e não pede acesso à galeria. */
export async function pickPhotos(room: number): Promise<LocalPhoto[]> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: room > 1, selectionLimit: room, exif: false, quality: 1 });
  return result.canceled ? [] : Promise.all(result.assets.slice(0, room).map((a) => clean(a)));
}

/** `null` quando a pessoa não deixou usar a câmera. */
export async function takePhoto(): Promise<LocalPhoto[] | null> {
  const { granted } = await ImagePicker.requestCameraPermissionsAsync();
  if (!granted) return null;
  const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], exif: false, quality: 1 });
  return result.canceled ? [] : Promise.all(result.assets.map((a) => clean(a)));
}

/** A pessoa enquadra na tela do próprio celular. `null` quando ela não deixou usar a câmera; `undefined` quando desistiu. */
export async function chooseFace(from: 'gallery' | 'camera'): Promise<LocalPhoto | null | undefined> {
  const options = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], exif: false, quality: 1 } satisfies ImagePicker.ImagePickerOptions;
  if (from === 'camera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return null;
  const result = await (from === 'camera' ? ImagePicker.launchCameraAsync({ ...options, cameraType: ImagePicker.CameraType.front }) : ImagePicker.launchImageLibraryAsync(options));
  return result.canceled ? undefined : clean(result.assets[0], true);
}

/** No celular, o `fetch` não lê bem um arquivo do aparelho como blob; o XMLHttpRequest lê. */
const readFile = (uri: string) =>
  new Promise<Blob>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.onload = () => resolve(request.response as Blob);
    request.onerror = () => reject(new Error('não deu para ler a foto'));
    request.responseType = 'blob';
    request.open('GET', uri);
    request.send();
  });

/** Sobe as fotos de um post. O caminho leva o id do post: repetir depois de uma falha grava por cima. */
export function uploadPhotos(uid: string, postId: string, photos: LocalPhoto[]): Promise<Photo[]> {
  const { storage } = firebase();
  // Sem internet, o padrão é insistir por dez minutos.
  storage.maxUploadRetryTime = RETRY_MS;
  storage.maxOperationRetryTime = RETRY_MS;
  return Promise.all(
    photos.map(async ({ uri, width, height }, i) => {
      const path = `users/${uid}/posts/${postId}/${i}.jpg`;
      const file = ref(storage, path);
      await uploadBytes(file, await readFile(uri), { contentType: 'image/jpeg' });
      return { url: await getDownloadURL(file), path, width, height };
    }),
  );
}

/** Um arquivo só por pessoa: a foto nova grava por cima da antiga, e o endereço muda junto. */
const faceFile = (uid: string) => ref(firebase().storage, `users/${uid}/avatar/foto.jpg`);

export async function uploadFace(uid: string, { uri }: LocalPhoto): Promise<string> {
  const { storage } = firebase();
  storage.maxUploadRetryTime = RETRY_MS;
  storage.maxOperationRetryTime = RETRY_MS;
  const file = faceFile(uid);
  await uploadBytes(file, await readFile(uri), { contentType: 'image/jpeg' });
  return getDownloadURL(file);
}

/** O perfil já não aponta para ela: não conseguir apagar não atrapalha. */
export const deleteFace = (uid: string) => deleteObject(faceFile(uid)).catch(() => {});

/** Foto que não apaga não impede de apagar o post. */
export const deletePhotos = (photos: Photo[]) => Promise.all(photos.map((p) => deleteObject(ref(firebase().storage, p.path)).catch(() => {})));
