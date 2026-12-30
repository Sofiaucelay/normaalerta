/* NormaAlerta — utilidades compartidas de las herramientas con IA.
   Las peticiones pasan por /api/claude (función de Vercel), que guarda la clave. */
(function (global) {
  'use strict';

  // Quita NIF/DNI, NIE, CIF, IBAN y cuentas bancarias del texto antes de que salga del navegador
  function quitarDatosPersonales(texto) {
    return String(texto)
      .replace(/\bES[ -]?\d{2}(?:[ -]?\d){20}(?!\d)/gi, '[IBAN eliminado]')
      .replace(/\b\d{4}[ -]\d{4}[ -]\d{2}[ -]\d{10}\b/g, '[cuenta eliminada]')
      .replace(/\b(?:\d{8}|\d{1,2}\.\d{3}\.\d{3})(?:-?[A-Za-z]| ?-? ?[A-Z])\b/g, '[NIF eliminado]')
      .replace(/\b[XYZ][ -]?\d{7}[ -]?[A-Z]\b/gi, '[NIE eliminado]')
      .replace(/\b[A-HJNP-SUVW][ -]?\d{7}[0-9A-J]\b/gi, '[CIF eliminado]');
  }

  function limpiarMensajes(messages) {
    return messages.map((m) => ({
      role: m.role,
      content: typeof m.content === 'string'
        ? quitarDatosPersonales(m.content)
        : m.content.map((b) => (b.type === 'text' ? { type: 'text', text: quitarDatosPersonales(b.text) } : b)),
    }));
  }

  async function llamarIA(herramienta, messages) {
    const r = await fetch('/api/claude', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ herramienta, messages: limpiarMensajes(messages) }),
    });
    let data = {};
    try { data = await r.json(); } catch (e) { /* respuesta no JSON */ }
    if (!r.ok || !data.texto) {
      const err = new Error((data.error || 'No se pudo conectar con el asistente') + (data.codigo ? ' · código ' + data.codigo + ' ' + data.tipo : ''));
      err.status = r.status;
      // Texto para mostrar al usuario cuando el problema tiene una solución clara
      if (r.status === 429) err.aviso = 'Has hecho muchas consultas seguidas. Espera unos 10 minutos y vuelve a intentarlo.';
      if (r.status === 400 || r.status === 413) err.aviso = 'El texto o la imagen es demasiado grande. Prueba con una parte más corta o una foto de menos peso.';
      throw err;
    }
    return data.texto;
  }

  function escaparHTML(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // Markdown básico → HTML, escapando antes cualquier HTML del texto
  function markdownBasico(texto) {
    return escaparHTML(texto)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*\n]+?)\*/g, '$1<em>$2</em>')
      .replace(/^#{1,3} (.+)$/gm, '<strong>$1</strong>')
      .replace(/^- (.+)$/gm, '<li>$1</li>')
      .replace(/^(\d+)\. (.+)$/gm, '<li>$2</li>')
      .replace(/(<li>.*<\/li>\n?)+/g, (m) => '<ul>' + m.replace(/\n/g, '') + '</ul>')
      .replace(/\n\n/g, '</p><p>')
      .replace(/\n/g, '<br>')
      .replace(/^/, '<p>').replace(/$/, '</p>');
  }

  global.NAIA = { llamarIA, quitarDatosPersonales, escaparHTML, markdownBasico };
})(window);
