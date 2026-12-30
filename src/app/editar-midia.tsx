import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import { EditorLoading, VideoEditor } from '@/components/media/video-editor';
import { PhotoEditor } from '@/components/media/photo-editor';
import { notify } from '@/components/toast';
import { workCopy, type LocalPhoto } from '@/feed/photos';
import { useClose } from '@/lib/leave';
import { NO_EDIT } from '@/media/edit';
import { currentSession } from '@/media/session';

/** Editar a foto ou o vídeo do Novo post. Aberta direto por um endereço, não há o que editar: volta. */
export default function EditMediaScreen() {
  const [session] = useState(currentSession);
  const { close } = useClose('/novo-post');
  const [work, setWork] = useState<LocalPhoto | null>(null);
  const media = session?.media;
  const source = media?.video ? undefined : media?.source;
  useEffect(() => {
    if (!media) return close();
    if (!source) return;
    let on = true;
    workCopy(source).then(
      (made) => on && setWork(made),
      () => {
        if (!on) return;
        notify('Não deu para abrir essa foto', { bad: true });
        close();
      },
    );
    return () => {
      on = false;
    };
  }, [close, media, source]);

  return (
    <>
      <StatusBar style="light" />
      {session && media?.video ? (
        <VideoEditor
          video={media.video} onClose={close}
          onDone={(video, cover) => {
            session.onDone({ ...media, ...cover, video });
            close();
          }}
        />
      ) : session && media && work ? (
        <PhotoEditor
          photo={work} edit={media.edit ?? NO_EDIT} onClose={close}
          onDone={(edit, made) => {
            session.onDone({ ...media, ...(made ?? media.plain ?? work), edit, source: { ...work, ready: true } });
            close();
          }}
        />
      ) : (
        <EditorLoading />
      )}
    </>
  );
}
