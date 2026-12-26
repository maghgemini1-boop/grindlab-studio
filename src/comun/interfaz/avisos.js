// Mensaje breve en pantalla
let toastTimer = null;
export function showToast(msg, isError = false) {
  const el = document.getElementById('toast-msg');
  if (!el) return;
  el.textContent = msg;
  el.className = isError ? 'visible con-error' : 'visible';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('visible'), isError ? 5000 : 2400); // un error se explica, y toma más tiempo leerlo
}
