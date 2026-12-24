import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

/** Com o teclado aberto, a folga do fim da tela some: quem está em cima dele já não encosta na barrinha do iPhone. */
export function useKeyboardOpen(): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const [show, hide] = Platform.OS === 'ios' ? (['keyboardWillShow', 'keyboardWillHide'] as const) : (['keyboardDidShow', 'keyboardDidHide'] as const);
    const stops = [Keyboard.addListener(show, () => setOpen(true)), Keyboard.addListener(hide, () => setOpen(false))];
    return () => stops.forEach((s) => s.remove());
  }, []);
  return open;
}
