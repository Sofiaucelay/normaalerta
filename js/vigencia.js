/* NormaAlerta — aviso de vigencia bajo el título de cada calculadora.
   Dice de qué año son las cifras, cuándo se comprobaron y si alguna es provisional.
   Al comprobar o actualizar una herramienta, cambiar su línea aquí.
   anio: último año con cifras. auto: la herramienta usa sola el año en curso (hasta el 31-12-2026, cifras de 2026). provisional: falta la orden de cotización de 2027.
   caduca / alCaducar: desde esa fecha se muestra el aviso naranja. */
(function () {
  'use strict';
  var ORDEN = 'La base máxima y otras cifras de cotización son provisionales hasta que se publique la orden de cotización de 2027.';
  var H = {
    'calculadora-cuota-autonomo': { anio: 2027, revisado: '2026-12-18', provisional: 'La base máxima y la tarifa plana son provisionales hasta que se publiquen los importes oficiales.' },
    'simulador-nomina': { anio: 2027, revisado: '2026-12-17', provisional: ORDEN },
    'calculadora-smi-2027': { anio: 2027, revisado: '2026-12-15', provisional: 'El SMI es definitivo. Las cotizaciones son provisionales hasta que se publique la orden de cotización de 2027.' },
    'calculadora-autonomo-vs-asalariado': { anio: 2027, auto: true, revisado: '2026-12-31', provisional: ORDEN },
    'simulador-autonomo-vs-sl': { anio: 2027, auto: true, revisado: '2026-12-31', provisional: ORDEN },
    'calculadora-objetivo-facturacion': { anio: 2027, auto: true, revisado: '2026-12-31' },
    'simulador-baja-enfermedad': { anio: 2027, auto: true, revisado: '2026-12-31' },
    'calculadora-modelo-130': { anio: 2026, revisado: '2026-12-31', caduca: '2027-02-02',
      alCaducar: 'Esta calculadora vale para 2026. En 2027 el pago baja al 19 % para la mayoría de autónomos: la actualizaremos antes del plazo de abril.' },
    'calculadora-modelo-303': { anio: 2026, revisado: '2026-12-28', caduca: '2027-02-02', alCaducar: 'Los plazos que ves son los de 2026. Los actualizaremos antes de abril.' },
    'calculadora-modelo-115': { anio: 2026, revisado: '2026-12-28', caduca: '2027-02-02', alCaducar: 'Los plazos que ves son los de 2026. Los actualizaremos antes de abril.' }
  };
  var clave = location.pathname.split('/').pop().replace(/\.html$/, '');
  var h = H[clave];
  var cab = document.querySelector('.page-header');
  if (!h || !cab) return;

  var hoy = new Date();
  var f = h.revisado.split('-');
  var caducada = h.caduca ? hoy >= new Date(h.caduca + 'T00:00:00') : hoy.getFullYear() > h.anio;
  var anio = h.auto ? Math.max(2026, Math.min(h.anio, hoy.getFullYear())) : h.anio;
  var texto = 'Cifras de ' + anio + ' · Comprobadas el ' + (+f[2]) + '/' + (+f[1]) + '/' + f[0];
  var extra = caducada ? (h.alCaducar || 'Estamos actualizando esta herramienta al nuevo año. Tómala solo como orientación.') : (anio === 2027 ? h.provisional : '');

  var p = document.createElement('p');
  p.id = 'na-vigencia';
  p.style.cssText = 'font-size:13px;line-height:1.5;margin:12px 0 0;padding:8px 12px;border-radius:8px;display:inline-block;max-width:560px;' +
    (extra ? 'background:#fdf3e1;color:#7a4a06' : 'background:#e8f5ee;color:#14603a');
  p.textContent = texto + (extra ? '. ' + extra : '');
  cab.appendChild(p);
})();
