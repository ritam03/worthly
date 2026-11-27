/**
 * Change signals from the database layer, so repositories never import the sync engine or React.
 *
 * - notifyLocalWrite(): a repository wrote a user change. The sync scheduler listens and uploads
 *   about 3 seconds later (SYNC_AND_SECURITY.md section 3). Also counts as a data change.
 * - notifyDataChanged(): any rows changed (local write, sync download, wipe). Screens listen and
 *   re-read, so lists stay live.
 */
type Listener = () => void;
const localWriteListeners = new Set<Listener>();
const dataChangeListeners = new Set<Listener>();

function subscribe(set: Set<Listener>, listener: Listener): () => void {
  set.add(listener);
  return () => {
    set.delete(listener);
  };
}

let dataVersion = 0;

/** Increases on every data change; lets React hooks know when to re-read. */
export function getDataVersion(): number {
  return dataVersion;
}

export function notifyDataChanged(): void {
  dataVersion++;
  dataChangeListeners.forEach((listener) => listener());
}

export function notifyLocalWrite(): void {
  localWriteListeners.forEach((listener) => listener());
  notifyDataChanged();
}

export function onLocalWrite(listener: Listener): () => void {
  return subscribe(localWriteListeners, listener);
}

export function onDataChanged(listener: Listener): () => void {
  return subscribe(dataChangeListeners, listener);
}
