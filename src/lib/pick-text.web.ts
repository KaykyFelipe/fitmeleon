/** No navegador, onde testamos as telas. Veja `pick-text.ts`. */
export const pickText = () =>
  new Promise<string | null>((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.oncancel = () => resolve(null);
    input.onchange = () => resolve(input.files?.[0]?.text() ?? null);
    input.click();
  });
