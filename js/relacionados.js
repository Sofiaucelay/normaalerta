/* NormaAlerta — alertas del BOE relacionadas con cada herramienta.
   Lee las palabras clave de <section id="na-relacionados" data-kw="...">,
   pide /api/alertas y muestra las 2 alertas que más encajan (o las 2 más recientes).
   Los enlaces a otras herramientas ya van escritos en el HTML (mejor para Google). */
(function () {
  'use strict';
  var sec = document.getElementById('na-relacionados');
  var hueco = document.getElementById('na-alertas-rel');
  if (!sec || !hueco) return;

  function normal(t) {
    return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  function esc(t) {
    return String(t || '').replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function fecha(f) {
    var d = new Date(f);
    if (isNaN(d)) return '';
    return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  var kws = (sec.getAttribute('data-kw') || '').split(',')
    .map(function (k) { return normal(k.trim()); })
    .filter(Boolean);

  fetch('/api/alertas')
    .then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
    .then(function (data) {
      var alertas = (data && data.alertas) || [];
      if (!alertas.length) return;
      var ahora = Date.now();
      var puntuadas = alertas.map(function (a, i) {
        var titulo = normal(a.titulo);
        var texto = titulo + ' ' + normal(a.descripcion);
        var p = 0;
        kws.forEach(function (k) {
          if (titulo.indexOf(k) !== -1) p += 3;
          else if (texto.indexOf(k) !== -1) p += 1;
        });
        var dias = (ahora - new Date(a.fecha).getTime()) / 864e5;
        if (dias > 300) p = 0;                         // no recomienda alertas de hace casi un año o más
        if (p > 0 && dias >= 0 && dias < 120) p += 1; // prioriza lo reciente
        return { a: a, p: p, i: i };
      });
      var elegidas = puntuadas.filter(function (x) { return x.p > 0; })
        .sort(function (x, y) { return y.p - x.p || x.i - y.i; })
        .slice(0, 2);
      var titulo = 'Novedades relacionadas';
      if (!elegidas.length) {
        elegidas = puntuadas.slice(0, 2); // la API ya las devuelve de más reciente a más antigua
        titulo = 'Últimas novedades';
      }
      hueco.innerHTML = '<h3>' + titulo + '</h3>' + elegidas.map(function (x) {
        var a = x.a;
        return '<a class="na-rel-alerta" href="/alertas.html#a-' + encodeURIComponent(a.id) + '">' +
          '<span class="na-rel-meta">' + esc(a.tipo) + (a.fecha ? ' · ' + fecha(a.fecha) : '') + '</span>' +
          '<span class="na-rel-tit">' + esc(a.titulo) + '</span></a>';
      }).join('') + '<a class="na-rel-todas" href="/alertas.html">Ver todas las alertas →</a>';
      hueco.hidden = false;
    })
    .catch(function () { /* sin alertas: el bloque de herramientas sigue visible */ });
})();
