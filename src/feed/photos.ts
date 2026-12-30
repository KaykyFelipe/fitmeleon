import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { deleteObject, getDownloadURL, ref, uploadBytes, uploadBytesResumable, type StorageReference } from 'firebase/storage';

import { firebase } from '@/lib/firebase';
import { inTurn } from '@/lib/in-turn';
import type { PhotoEdit } from '@/media/edit';
import { exportVideo } from '@/media/export';
import { drop } from '@/media/file';
import type { Photo } from './post';
import { openVideo, partFor, type LocalVideo } from './videos';

/** Foto escolhida, já pronta para subir. */
export type LocalPhoto = { uri: string; width: number; height: number };
/** Foto ou vídeo do Novo post. `uri` é o que aparece: a foto pronta ou a capa do vídeo. */
export type LocalMedia = LocalPhoto & {
  /** A foto sem nenhuma edição: é para ela que "Voltar à original" volta. */
  plain?: LocalPhoto;
  /** De onde o editor parte. Começa no arquivo da galeria e, no primeiro uso, vira uma cópia de trabalho. */
  source?: LocalPhoto & { ready?: boolean };
  edit?: PhotoEdit;
  video?: LocalVideo;
};

const LONG_SIDE = 1600;
/** A cópia do editor é maior: cortar um pedaço ainda deixa a foto nítida. */
const WORK_SIDE = 2400;
/** Foto do perfil: um quadrado que chega para a tela inteira de um aro. */
const FACE_SIDE = 512;
const RETRY_MS = 25_000;
/** Quantas fotos o app abre, ou envia, ao mesmo tempo. */
const AT_ONCE = 2;
const SENDING = 3;

/**
 * Refaz a imagem em JPEG, menor. O arquivo novo nasce sem os dados da câmera: hora, aparelho e, principalmente, o lugar
 * onde a foto foi tirada (docs/especificacao.md, seção 9). Nenhuma foto sobe sem passar por aqui.
 */
async function clean({ uri, width, height }: LocalPhoto, square = false, longest = LONG_SIDE): Promise<LocalPhoto> {
  const work = ImageManipulator.manipulate(uri);
  if (square) {
    const side = Math.min(width, height);
    work.crop({ originX: Math.floor((width - side) / 2), originY: Math.floor((height - side) / 2), width: side, height: side });
    if (side > FACE_SIDE) work.resize({ width: FACE_SIDE, height: FACE_SIDE });
  } else if (Math.max(width, height) > longest) work.resize(width > height ? { width: longest } : { height: longest });
  const saved = await (await work.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.82 });
  return { uri: saved.uri, width: saved.width, height: saved.height };
}

/** O seletor do próprio sistema: o app só recebe as fotos tocadas e não pede acesso à galeria. */
export async function pickPhotos(room: number): Promise<LocalPhoto[]> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: room > 1, selectionLimit: room, exif: false, quality: 1 });
  return result.canceled ? [] : inTurn(result.assets.slice(0, room), AT_ONCE, (a) => clean(a));
}

async function photoOf(asset: ImagePicker.ImagePickerAsset): Promise<LocalMedia> {
  const plain = await clean(asset);
  return { ...plain, plain, source: { uri: asset.uri, width: asset.width, height: asset.height } };
}
async function videoOf(asset: ImagePicker.ImagePickerAsset): Promise<LocalMedia> {
  const { video, cover } = await openVideo(asset);
  return { ...cover, video };
}

/** Fotos e vídeos para o post, pelo seletor do sistema. */
export async function pickMedia(room: number): Promise<LocalMedia[]> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images', 'videos'], allowsMultipleSelection: room > 1, selectionLimit: room, orderedSelection: true, exif: false, quality: 1 });
  return result.canceled ? [] : inTurn(result.assets.slice(0, room), AT_ONCE, (a) => (a.type === 'video' ? videoOf(a) : photoOf(a)));
}

/** A cópia em que o editor trabalha. Ela já nasce sem os dados da câmera e com a foto em pé. */
export const workCopy = (source: NonNullable<LocalMedia['source']>): Promise<LocalPhoto> => (source.ready ? Promise.resolve(source) : clean(source, false, WORK_SIDE));

/** `null` quando a pessoa não deixou usar a câmera. */
export async function takePhoto(): Promise<LocalMedia[] | null> {
  const { granted } = await ImagePicker.requestCameraPermissionsAsync();
  if (!granted) return null;
  const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], exif: false, quality: 1 });
  return result.canceled ? [] : Promise.all(result.assets.map(photoOf));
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

/** O vídeo sobe em pedaços: um pedaço que falha tenta de novo sozinho, e dá para mostrar quanto falta. */
const sendVideo = (file: StorageReference, blob: Blob, onProgress: (done: number) => void) =>
  new Promise<void>((resolve, reject) => {
    uploadBytesResumable(file, blob, { contentType: 'video/mp4' }).on('state_changed', (s) => onProgress(s.bytesTransferred / Math.max(1, s.totalBytes)), reject, () => resolve());
  });

/** O arquivo de vídeo já feito, para tentar postar de novo sem refazer. */
const made = new WeakMap<LocalVideo, Awaited<ReturnType<typeof exportVideo>>>();

/** Sobe as fotos e os vídeos de um post. O caminho leva o id do post: repetir depois de uma falha grava por cima. */
export async function uploadMedia(uid: string, postId: string, media: LocalMedia[], onStep: (text: string) => void = () => {}): Promise<Photo[]> {
  const { storage } = firebase();
  // Sem internet, o padrão é insistir por dez minutos.
  storage.maxUploadRetryTime = RETRY_MS;
  storage.maxOperationRetryTime = RETRY_MS;
  const folder = `users/${uid}/posts/${postId}`;
  let up = 0;
  const tell = () => media.length > 2 && onStep(`Enviando as fotos · ${up} de ${media.length}`);
  tell();
  const sent: Photo[] = await inTurn(media, SENDING, async ({ uri, width, height }, i) => {
    const path = `${folder}/${i}.jpg`;
    const file = ref(storage, path);
    await uploadBytes(file, await readFile(uri), { contentType: 'image/jpeg' });
    const url = await getDownloadURL(file);
    up += 1;
    tell();
    return { url, path, width, height };
  });
  // Um vídeo de cada vez: preparar dois juntos é o dobro de memória, e a porcentagem seria de qual?
  const many = media.filter((m) => m.video).length > 1;
  const percent = (done: number) => `${Math.round(Math.max(0, Math.min(1, done)) * 100)}%`;
  let count = 0;
  for (const [i, { video }] of media.entries()) {
    if (!video) continue;
    count += 1;
    const which = many ? `vídeo ${count}` : 'vídeo';
    onStep(`Preparando o ${which}`);
    const ready = made.get(video) ?? (await exportVideo(video.uri, video.edit, partFor(video), (done) => onStep(`Preparando o ${which} · ${percent(done)}`)));
    made.set(video, ready);
    const path = `${folder}/${i}.mp4`;
    const file = ref(storage, path);
    await sendVideo(file, await readFile(ready.uri), (done) => onStep(`Enviando o ${which} · ${percent(done)}`));
    sent[i].video = { url: await getDownloadURL(file), path, durationS: Math.max(1, Math.round(ready.durationMs / 1000)) };
    // Com mais de um, o arquivo fica até o fim: se o outro falhar, a pessoa tenta de novo sem refazer este.
  }
  for (const { video } of media) {
    const ready = video && made.get(video);
    if (!ready) continue;
    made.delete(video);
    if (ready.uri !== video.uri) drop(ready.uri);
  }
  return sent;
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

/** Arquivo que não apaga não impede de apagar o post. */
export const deleteMedia = (photos: Photo[]) =>
  Promise.all(photos.flatMap((p) => [p.path, ...(p.video ? [p.video.path] : [])]).map((path) => deleteObject(ref(firebase().storage, path)).catch(() => {})));
