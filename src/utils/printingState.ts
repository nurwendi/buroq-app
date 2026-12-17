/** Status cetak printer thermal, untuk animasi "sedang mencetak" di seluruh aplikasi. */
export type PrintingPhase = 'idle' | 'printing' | 'done' | 'error';
type Listener = (phase: PrintingPhase, label: string) => void;

const listeners = new Set<Listener>();
let phase: PrintingPhase = 'idle';
let label = '';

export function subscribePrinting(fn: Listener) {
  listeners.add(fn);
  fn(phase, label);
  return () => { listeners.delete(fn); };
}

function emit(next: PrintingPhase, nextLabel = label) {
  phase = next;
  label = nextLabel;
  listeners.forEach((fn) => fn(phase, label));
}

/** Jalankan proses cetak sambil menampilkan animasi. Error tetap diteruskan ke pemanggil. */
export async function withPrinting<T>(what: string, run: () => Promise<T>): Promise<T> {
  emit('printing', what);
  try {
    const result = await run();
    emit('done');
    setTimeout(() => { if (phase === 'done') emit('idle'); }, 900);
    return result;
  } catch (e) {
    emit('idle');
    throw e;
  }
}
