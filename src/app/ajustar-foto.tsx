import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import { FramePicker } from '@/components/media/frame-picker';
import { useClose } from '@/lib/leave';
import { currentFraming } from '@/media/session';

/** Escolher o pedaço da foto que aparece no feed. Aberta direto por um endereço, não há o que ajustar: volta. */
export default function FrameMediaScreen() {
  const [framing] = useState(currentFraming);
  const { close } = useClose('/novo-post');
  useEffect(() => {
    if (!framing) close();
  }, [close, framing]);
  return (
    <>
      <StatusBar style="light" />
      {framing && (
        <FramePicker
          media={framing.media} first={framing.first} onClose={close}
          onDone={(focus) => {
            framing.onDone(focus);
            close();
          }}
        />
      )}
    </>
  );
}
