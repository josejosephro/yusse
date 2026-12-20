// La cámara trasera como fondo de la arena.
let flujo = null;

export function hayCamara() { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia); }

export async function encenderCamara(video) {
  if (!hayCamara()) return false;
  try {
    if (!flujo) flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    video.srcObject = flujo; video.muted = true; video.setAttribute('playsinline', '');
    await video.play().catch(() => {});
    return true;
  } catch { flujo = null; return false; }
}

export function apagarCamara(video) {
  if (flujo) flujo.getTracks().forEach((t) => t.stop());
  flujo = null; if (video) video.srcObject = null;
}

export function camaraEncendida() { return !!flujo; }
