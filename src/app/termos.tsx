import { LegalScreen } from '@/components/legal-screen';
import { TERMS } from '@/legal/documents';

export default function TermosScreen() {
  return <LegalScreen document={TERMS} />;
}
