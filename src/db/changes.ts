/**
 * "A local write happened" signal. Repositories call notifyLocalWrite() after every write;
 * the sync scheduler subscribes and syncs about 3 seconds later (SYNC_AND_SECURITY.md section 3).
 * Lives in src/db so repositories never import the sync engine.
 */
type Listener = () => void;
const listeners = new Set<Listener>();

export function notifyLocalWrite(): void {
  listeners.forEach((listener) => listener());
}

export function onLocalWrite(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
