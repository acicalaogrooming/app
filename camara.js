// Cámara dentro de la app: foto en vivo (no se puede escoger de la galería).
export function crearCamara({ video, img, btnAbrir, btnTomar, btnRepetir, aviso, alCapturar }) {
  let stream = null;
  const mostrar = (el, si) => el.classList.toggle("oculto", !si);
  function parar() { if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } }
  async function abrir() {
    aviso.textContent = "";
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      aviso.textContent = "Tu navegador no permite usar la cámara aquí. Abre la app en Safari (iPhone) o Chrome (Android).";
      return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
      video.srcObject = stream; await video.play();
      mostrar(video, true); mostrar(img, false); mostrar(btnAbrir, false); mostrar(btnTomar, true); mostrar(btnRepetir, false);
    } catch (e) {
      aviso.textContent = /NotAllowed|Permission/i.test(e.name + e.message)
        ? "No diste permiso para la cámara. Actívalo en Ajustes → Safari/Chrome → Cámara y vuelve a intentarlo."
        : "No se pudo abrir la cámara. Intenta otra vez.";
    }
  }
  function tomar() {
    const w = video.videoWidth, h = video.videoHeight;
    if (!w || !h) { aviso.textContent = "La cámara todavía está cargando. Intenta otra vez."; return; }
    const k = Math.min(1, 1280 / Math.max(w, h));
    const c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);
    c.getContext("2d").drawImage(video, 0, 0, c.width, c.height);
    c.toBlob(blob => {
      if (!blob) { aviso.textContent = "No se pudo tomar la foto. Intenta otra vez."; return; }
      img.src = URL.createObjectURL(blob);
      parar(); mostrar(video, false); mostrar(img, true); mostrar(btnTomar, false); mostrar(btnRepetir, true);
      alCapturar(blob);
    }, "image/jpeg", 0.82);
  }
  btnAbrir.onclick = abrir;
  btnTomar.onclick = tomar;
  btnRepetir.onclick = () => { alCapturar(null); abrir(); };
  return { parar };
}
