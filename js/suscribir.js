/* NormaAlerta — formulario de suscripción en un paso (Brevo vía /api/suscribir).
   Cualquier <div data-na-form data-origen="smi|cuota|..."></div> se convierte en el formulario.
   Se puede volver a llamar con window.NASuscribir.montarTodo(). No usa cookies. */
(function () {
  'use strict';
  if (window.NASuscribir) { window.NASuscribir.montarTodo(); return; }

  var css = '' +
    '.na-form{display:flex;flex-direction:column;gap:10px;max-width:480px;margin:0 auto;text-align:left}' +
    '.na-form-fila{display:flex;gap:8px}' +
    '.na-form input[type=email]{flex:1;min-width:0;padding:12px 14px;font-size:16px;border:1px solid rgba(28,27,24,.25);' +
    'border-radius:10px;background:#fff;color:#1c1b18;font-family:inherit}' +
    '.na-form input[type=email]:focus{outline:2px solid #1a7a4a;outline-offset:1px;border-color:#1a7a4a}' +
    '.na-form button{padding:12px 18px;border:0;border-radius:10px;background:#1a7a4a;color:#fff;font-weight:600;' +
    'font-size:15px;cursor:pointer;font-family:inherit;white-space:nowrap}' +
    '.na-form button[disabled]{opacity:.6;cursor:wait}' +
    '.na-form label.na-consent{display:flex;gap:8px;align-items:flex-start;font-size:13px;color:#5a5850;line-height:1.45}' +
    '.na-form label.na-consent input{margin-top:2px;flex:none;width:16px;height:16px}' +
    '.na-form label.na-consent a{color:#1a7a4a}' +
    '.na-form .na-trampa{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}' +
    '.na-form-msg{font-size:14px;margin:0;min-height:1em}' +
    '.na-form-msg.error{color:#b3261e}' +
    '.na-form-ok{padding:16px;border-radius:10px;background:#fff;border:1px solid rgba(26,122,74,.3);text-align:center;color:#1c1b18}' +
    '.na-form-ok strong{display:block;font-size:17px;margin-bottom:4px;color:#1a7a4a}' +
    '@media (max-width:480px){.na-form-fila{flex-direction:column}.na-form button{width:100%}}';
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  var n = 0;
  function montar(el) {
    if (el.getAttribute('data-na-montado')) return;
    el.setAttribute('data-na-montado', '1');
    var origen = el.getAttribute('data-origen') || '';
    var boton = el.getAttribute('data-boton') || 'Apuntarme gratis';
    var id = 'na-email-' + (++n);
    el.innerHTML =
      '<form class="na-form" novalidate>' +
      '  <div class="na-form-fila">' +
      '    <label for="' + id + '" style="position:absolute;left:-9999px">Tu email</label>' +
      '    <input type="email" id="' + id + '" name="email" placeholder="tu@email.com" autocomplete="email" inputmode="email" required>' +
      '    <button type="submit">' + boton + '</button>' +
      '  </div>' +
      '  <label class="na-consent"><input type="checkbox" name="consentimiento" required>' +
      '    <span>Acepto recibir el resumen semanal y los avisos de NormaAlerta. Puedo darme de baja cuando quiera. ' +
      '    <a href="/privacidad.html" target="_blank" rel="noopener">Privacidad</a></span></label>' +
      '  <div class="na-trampa" aria-hidden="true"><input type="text" name="web" tabindex="-1" autocomplete="off"></div>' +
      '  <p class="na-form-msg" role="status" aria-live="polite"></p>' +
      '</form>';
    var form = el.querySelector('form');
    var msg = form.querySelector('.na-form-msg');
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var email = form.email.value.trim();
      msg.className = 'na-form-msg error';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { msg.textContent = 'Revisa el email: no parece válido.'; form.email.focus(); return; }
      if (!form.consentimiento.checked) { msg.textContent = 'Marca la casilla para aceptar recibir los correos.'; return; }
      var btn = form.querySelector('button');
      btn.disabled = true; btn.textContent = 'Apuntando…';
      msg.className = 'na-form-msg'; msg.textContent = '';
      fetch('/api/suscribir', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: email, consentimiento: true, origen: origen, web: form.web.value })
      })
        .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
        .then(function (d) {
          if (d && d.ok) {
            el.innerHTML = '<div class="na-form-ok" role="status"><strong>¡Listo, ya estás dentro!</strong>' +
              (d.nuevo === false ? 'Este email ya estaba apuntado: seguirás recibiendo el resumen.'
                : 'Te hemos enviado un correo de bienvenida. Si no lo ves en unos minutos, mira en Promociones o Spam.') +
              '</div>';
            try { if (window.va) window.va('event', { name: 'Suscripcion', data: { origen: origen || 'general' } }); } catch (e) {}
          } else {
            msg.className = 'na-form-msg error';
            msg.textContent = (d && d.error) || 'No hemos podido apuntarte. Inténtalo de nuevo en unos minutos.';
            btn.disabled = false; btn.textContent = boton;
          }
        })
        .catch(function () {
          msg.className = 'na-form-msg error';
          msg.textContent = 'Sin conexión. Inténtalo de nuevo.';
          btn.disabled = false; btn.textContent = boton;
        });
    });
  }
  function montarTodo() {
    var els = document.querySelectorAll('[data-na-form]');
    for (var i = 0; i < els.length; i++) montar(els[i]);
  }
  window.NASuscribir = { montar: montar, montarTodo: montarTodo };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montarTodo);
  else montarTodo();
})();
