// Mensaje breve en pantalla
let toastTimer = null;
export function showToast(msg, isError = false) {
  const el = document.getElementById('toast-msg');
  if (!el) return;
  el.textContent = msg;
  el.className = 'fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl text-xs font-bold shadow-2xl pointer-events-none transition duration-300 ' +
    (isError ? 'bg-rose-500 text-white opacity-100' : 'bg-amber-400 text-slate-950 opacity-100');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove('opacity-100');
    el.classList.add('opacity-0');
  }, 2200);
}
