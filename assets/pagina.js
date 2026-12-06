/* Rellena precio y enlaces de pago a partir de window.CURSO (definido en cada página).
   Para cambiar precio o poner descuento, se edita SOLO el bloque CURSO de la página. */
(function () {
  var c = window.CURSO;
  if (!c) return;

  // Enlace a Hotmart con la oferta, el código de seguimiento y, si hay, el cupón.
  var url = "https://pay.hotmart.com/?off=" + encodeURIComponent(c.oferta) + "&sck=" + encodeURIComponent(c.sck);
  if (c.cupon) url += "&offDiscount=" + encodeURIComponent(c.cupon);

  document.querySelectorAll("[data-pago]").forEach(function (a) {
    a.href = url;
    a.addEventListener("click", function (e) {
      if (!window.fbq) return;
      fbq("trackCustom", "ClicPago", { content_name: c.nombre, sck: c.sck });
      // Si se abre en otra pestaña (Ctrl/Cmd/clic medio), no hace falta esperar.
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) return;
      // Espera un momento para que el aviso a Meta salga antes de ir a Hotmart.
      e.preventDefault();
      setTimeout(function () { window.location.href = url; }, 300);
    });
  });

  // Precio
  var conDescuento = !!c.precioAntes;
  document.querySelectorAll("[data-precio]").forEach(function (el) { el.textContent = c.precio; });
  document.querySelectorAll("[data-precio-antes]").forEach(function (el) { el.textContent = c.precioAntes || ""; });
  document.querySelectorAll("[data-nota-precio]").forEach(function (el) { el.textContent = c.notaPrecio || ""; });
  document.querySelectorAll(".precio-caja").forEach(function (el) { el.classList.toggle("con-descuento", conDescuento); });
  // Precio en pesos al cambio del día. Hotmart cobra un poco por encima del cambio
  // de mercado (≈ +5 %), así que se suma eso y se redondea a 50 para no prometer menos.
  // Si no se puede leer el cambio, se queda el texto fijo de notaPrecio.
  function ponerPesos(tasa) {
    if (!tasa || !c.valor) return;
    var rd = Math.round(c.valor * tasa * 1.05 / 50) * 50;
    var txt = "RD$" + rd.toLocaleString("en-US");
    document.querySelectorAll("[data-precio-rd]").forEach(function (el) { el.textContent = "≈ " + txt; el.hidden = false; });
    document.querySelectorAll("[data-nota-precio]").forEach(function (el) {
      el.textContent = "Pago único. Hotmart lo cobra en pesos al cambio del día: hoy son unos " + txt + ".";
    });
  }
  try {
    var guardado = JSON.parse(localStorage.getItem("tasaDOP") || "null");
    if (guardado && Date.now() - guardado.t < 6 * 3600e3) ponerPesos(guardado.v);
    else fetch("https://open.er-api.com/v6/latest/USD").then(function (r) { return r.json(); }).then(function (d) {
      var v = d && d.rates && d.rates.DOP;
      if (v) { localStorage.setItem("tasaDOP", JSON.stringify({ v: v, t: Date.now() })); ponerPesos(v); }
    }).catch(function () {});
  } catch (e) {}

  document.querySelectorAll("[data-texto-cupon]").forEach(function (el) {
    el.hidden = !c.cupon;
    el.textContent = c.cupon ? "El código " + c.cupon + " ya viene escrito en la página de pago: solo toca «Aplicar»." : "";
  });

  // Video: intenta arrancar CON sonido. Si el navegador lo bloquea (pasa en muchos celulares
  // y en el navegador de Instagram/Facebook), arranca sin sonido y aparece el botón.
  // No se repite: al terminar se queda parado y los controles permiten verlo otra vez.
  document.querySelectorAll(".video-caja").forEach(function (caja) {
    var v = caja.querySelector("video"), b = caja.querySelector(".sonido");
    if (!v) return;
    function conSonido() { if (b) b.hidden = true; }
    function sinSonido() {
      v.muted = true;
      v.play().catch(function () {});
      if (b) { b.hidden = false; b.textContent = "🔇 Toca para activar el sonido"; }
    }
    v.muted = false;
    var p = v.play();
    if (p && p.then) p.then(conSonido, sinSonido);
    if (b) b.addEventListener("click", function () {
      v.muted = false; v.currentTime = 0; v.play(); b.hidden = true;
    });
    v.addEventListener("volumechange", function () { if (!v.muted && b) b.hidden = true; });
  });
})();
