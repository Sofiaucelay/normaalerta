/* Si la página tiene <div data-na-cta="smi|cuota"></div>, el bloque sale ahí con un texto propio. */
/* NormaAlerta — bloque "Recibe el resumen semanal" al final de cada herramienta.
   Se añade con <script defer src="/js/cta.js"></script>. No usa cookies ni datos personales. */
(function () {
  'use strict';
  if (document.getElementById('na-cta-semanal')) return;

  var css = '' +
    '#na-cta-semanal{max-width:720px;margin:48px auto 32px;padding:24px;border-radius:14px;' +
    'background:#e8f5ee;border:1px solid rgba(26,122,74,.25);text-align:center;' +
    'font-family:inherit;color:#1c1b18;box-sizing:border-box}' +
    '#na-cta-semanal h2{font-size:20px;margin:0 0 8px;font-weight:600;line-height:1.3}' +
    '#na-cta-semanal p{font-size:15px;margin:0 0 16px;color:#5a5850;line-height:1.5}' +
    '#na-cta-semanal a.na-btn{display:inline-block;padding:12px 22px;border-radius:10px;' +
    'background:#1a7a4a;color:#fff;text-decoration:none;font-weight:600;font-size:15px}' +
    '#na-cta-semanal .na-nota{display:block;margin-top:10px;font-size:12px;color:#5a5850}' +
    '#na-cta-semanal .na-form{margin-top:4px}' +
    '@media (max-width:760px){#na-cta-semanal{margin:32px 16px 24px}}';

  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  // Invitaciones concretas para las herramientas con una novedad pendiente
  var AVISOS = {
    smi: {
      titulo: '¿Te avisamos cuando salga la cifra definitiva?',
      texto: 'La orden de cotización de 2027 aún no se ha publicado y puede mover un poco este resultado. ' +
        'Déjanos tu email y te escribimos cuando salga.'
    },
    cuota: {
      hasta: new Date(2026, 11, 23),
      titulo: 'El Congreso vota el 22 de diciembre. ¿Te avisamos si cambia tu cuota?',
      texto: 'Las cuotas de 2027 dependen de esa votación. Déjanos tu email y te contamos el resultado.'
    }
  };
  var hueco = document.querySelector('[data-na-cta]');
  var clave = hueco && hueco.getAttribute('data-na-cta');
  var aviso = AVISOS[clave];
  if (aviso && aviso.hasta && new Date() >= aviso.hasta) aviso = null;

  var box = document.createElement('aside');
  box.id = 'na-cta-semanal';
  box.innerHTML =
    '<h2>¿Te ha servido? Recibe cada semana lo que cambia para autónomos</h2>' +
    '<p>Un resumen breve con los cambios del BOE y de Hacienda y los plazos que se acercan, ' +
    'explicado en claro y con qué conviene hacer.</p>' +
    '<div data-na-form data-origen=""></div>' +
    '<span class="na-nota">Gratis · Sin spam · Te das de baja cuando quieras</span>';

  if (aviso) {
    box.innerHTML = '<h2>' + aviso.titulo + '</h2><p>' + aviso.texto + '</p>' +
      '<div data-na-form data-origen="' + clave + '" data-boton="Quiero el aviso"></div>' +
      '<span class="na-nota">Incluye el resumen semanal · Sin spam · Te das de baja cuando quieras</span>';
  }

  // Formulario de suscripción en un paso (js/suscribir.js)
  function cargarFormulario() {
    if (window.NASuscribir) { window.NASuscribir.montarTodo(); return; }
    if (document.querySelector('script[src="/js/suscribir.js"]')) return;
    var s = document.createElement('script');
    s.src = '/js/suscribir.js';
    s.defer = true;
    document.head.appendChild(s);
  }
  if (hueco) {
    box.style.margin = '0 0 1rem';
    box.style.maxWidth = 'none';
    hueco.appendChild(box);
    cargarFormulario();
    return;
  }

  var rel = document.getElementById('na-relacionados');
  var footer = document.querySelector('footer');
  if (rel && rel.parentNode) rel.parentNode.insertBefore(box, rel);
  else if (footer && footer.parentNode) footer.parentNode.insertBefore(box, footer);
  else document.body.appendChild(box);
  cargarFormulario();
})();
