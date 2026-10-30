// @polsia:user-owned — client-safe estimate draft save result handling.

export async function runEstimateDraftSave<T>(
  save: () => Promise<T>,
  fallbackMessage: string,
  onSaved: (value: T) => void,
  onFailed: (message: string, error: unknown) => void,
): Promise<T | null> {
  let value: T;
  try {
    value = await save();
  } catch (error) {
    const cause = error instanceof Error ? error.cause : undefined;
    const message =
      cause && typeof cause === 'object' && 'error' in cause && typeof cause.error === 'string'
        ? cause.error
        : fallbackMessage;
    onFailed(message, error);
    return null;
  }
  onSaved(value);
  return value;
}
