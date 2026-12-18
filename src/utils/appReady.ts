/** Sinyal "aplikasi siap ditampilkan" (data halaman pertama sudah dimuat) untuk menutup skeleton pembuka. */
type Fn = () => void;
let ready = false;
const listeners = new Set<Fn>();

export function markAppReady() {
  if (ready) return;
  ready = true;
  listeners.forEach((fn) => fn());
  listeners.clear();
}

export function onAppReady(fn: Fn) {
  if (ready) { fn(); return () => {}; }
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
