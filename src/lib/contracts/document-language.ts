// @polsia:user-owned — shared document-scoped language contract.
import { z } from 'zod';

export const documentLanguageSchema = z.enum(['en', 'es']);
export type DocumentLanguage = z.infer<typeof documentLanguageSchema>;

export function normalizeDocumentLanguage(value: unknown): DocumentLanguage {
  return value === 'es' ? 'es' : 'en';
}
