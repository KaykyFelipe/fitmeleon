import { useId } from 'react';

/** Nome único para degradês: no navegador, dois SVGs com o mesmo id se atrapalham. */
export const useSvgId = (name: string) => name + useId().replace(/[^a-zA-Z0-9]/g, '');
