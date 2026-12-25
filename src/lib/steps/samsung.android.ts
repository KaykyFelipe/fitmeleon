import { requireOptionalNativeModule } from 'expo';

import type { SamsungHealth } from './types';

/** Do módulo próprio, em modules/step-recorder. */
const app = requireOptionalNativeModule<{ hasSamsungHealth(): boolean; openSamsungHealth(): void }>('StepRecorder');

export const samsung: SamsungHealth = { installed: () => app?.hasSamsungHealth() ?? false, open: () => app?.openSamsungHealth() };
