// POST /api/suscribir — alta en la lista "Resumen semanal" de Brevo y correo de bienvenida.
// Cuerpo JSON: { email, consentimiento: true, origen?: 'smi'|'cuota'|..., web?: '' (campo trampa) }
// Necesita la variable de entorno BREVO_API_KEY (permisos: contactos y emails transaccionales).

const LISTA_RESUMEN = 3; // Brevo: lista "Resumen semanal"
const REMITENTE = { name: 'NormaAlerta', email: 'hola@normaalerta.com' };

const AVISOS = {
  smi: 'Te escribiremos cuando se publique la orden de cotización de 2027, con lo que cambia en las nóminas.',
  cuota: 'Las cuotas de autónomos de 2027 ya están confirmadas: el Congreso convalidó el decreto el 22 de diciembre. Te avisaremos cuando salga la orden de cotización de 2027.',
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function bienvenida(origen) {
  const aviso = AVISOS[origen]
    ? `<p style="margin:0 0 16px;padding:12px 16px;background:#e8f5ee;border-radius:8px">📌 <strong>Tu aviso:</strong> ${AVISOS[origen]}</p>`
    : '';
  const avisoTxt = AVISOS[origen] ? `Tu aviso: ${AVISOS[origen]}\n\n` : '';
  const html = `<!DOCTYPE html><html lang="es"><body style="margin:0;padding:0;background:#f7f5ee">
<div style="max-width:560px;margin:0 auto;padding:32px 24px;font-family:Helvetica,Arial,sans-serif;font-size:16px;line-height:1.55;color:#1c1b18">
  <p style="margin:0 0 24px;font-size:20px;font-weight:600;color:#1a7a4a">NormaAlerta</p>
  <p style="margin:0 0 16px">¡Hola!</p>
  <p style="margin:0 0 16px">Ya estás apuntado al <strong>resumen de NormaAlerta</strong>. Cada semana te enviaremos, en un correo breve:</p>
  <ul style="margin:0 0 16px;padding-left:20px">
    <li>Los cambios del BOE y de Hacienda que afectan a autónomos y pymes.</li>
    <li>Qué conviene hacer en cada caso, explicado sin jerga.</li>
    <li>Los plazos que se acercan.</li>
  </ul>
  ${aviso}
  <p style="margin:0 0 16px">Mientras tanto, puedes ver todas las alertas publicadas y usar gratis las herramientas:</p>
  <p style="margin:0 0 24px">
    <a href="https://www.normaalerta.com/alertas.html" style="display:inline-block;padding:12px 20px;background:#1a7a4a;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:600">Ver las alertas</a>
    &nbsp;
    <a href="https://www.normaalerta.com/#herramientas" style="color:#1a7a4a">Ver las herramientas</a>
  </p>
  <p style="margin:0 0 16px">¿Hay algún tema que te preocupe y quieras que tratemos? Responde a este correo: lo leemos todo.</p>
  <p style="margin:0 0 32px">Un saludo,<br>Sofía, de NormaAlerta</p>
  <p style="margin:0;font-size:12px;color:#8c8b84">Información general, no asesoramiento para tu caso concreto. Si no te has apuntado tú o quieres darte de baja, responde a este correo con la palabra BAJA. <a href="https://www.normaalerta.com/privacidad.html" style="color:#8c8b84">Privacidad</a>.</p>
</div></body></html>`;
  const texto = `¡Hola!

Ya estás apuntado al resumen de NormaAlerta. Cada semana te enviaremos, en un correo breve, los cambios del BOE y de Hacienda que afectan a autónomos y pymes, qué conviene hacer y los plazos que se acercan.

${avisoTxt}Alertas: https://www.normaalerta.com/alertas.html
Herramientas: https://www.normaalerta.com/#herramientas

¿Hay algún tema que quieras que tratemos? Responde a este correo.

Un saludo,
Sofía, de NormaAlerta

Información general, no asesoramiento. Para darte de baja, responde con la palabra BAJA.`;
  return { html, texto };
}

async function brevo(ruta, cuerpo, clave) {
  const r = await fetch(`https://api.brevo.com/v3${ruta}`, {
    method: 'POST',
    headers: { 'api-key': clave, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(cuerpo),
  });
  const texto = await r.text();
  return { status: r.status, ok: r.ok, texto };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Método no permitido' });
  }
  const clave = process.env.BREVO_API_KEY;
  if (!clave) return res.status(500).json({ ok: false, error: 'Servicio no configurado' });

  let datos = req.body;
  if (typeof datos === 'string') {
    try { datos = JSON.parse(datos); } catch (e) { datos = {}; }
  }
  datos = datos || {};

  // Campo trampa para bots: si viene relleno, respondemos "ok" sin hacer nada
  if (datos.web) return res.status(200).json({ ok: true });

  const email = String(datos.email || '').trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 254) {
    return res.status(400).json({ ok: false, error: 'Revisa el email: no parece válido.' });
  }
  if (datos.consentimiento !== true) {
    return res.status(400).json({ ok: false, error: 'Marca la casilla para aceptar recibir los correos.' });
  }
  const origen = Object.prototype.hasOwnProperty.call(AVISOS, datos.origen) ? datos.origen : '';

  try {
    // 201 = contacto nuevo; 204 = ya existía (se añade a la lista igualmente)
    const alta = await brevo('/contacts', { email, listIds: [LISTA_RESUMEN], updateEnabled: true }, clave);
    if (!alta.ok) {
      console.error('Brevo /contacts', alta.status, alta.texto);
      return res.status(502).json({ ok: false, error: 'No hemos podido apuntarte. Inténtalo de nuevo en unos minutos.' });
    }
    const nuevo = alta.status === 201;

    if (nuevo) {
      const { html, texto } = bienvenida(origen);
      const envio = await brevo('/smtp/email', {
        sender: REMITENTE,
        replyTo: REMITENTE,
        to: [{ email }],
        subject: 'Ya estás dentro: el resumen de NormaAlerta',
        htmlContent: html,
        textContent: texto,
        tags: ['bienvenida', origen || 'general'],
      }, clave);
      // Si la bienvenida falla, el alta sigue siendo válida: solo se registra el error
      if (!envio.ok) console.error('Brevo /smtp/email', envio.status, envio.texto);
    }
    return res.status(200).json({ ok: true, nuevo });
  } catch (e) {
    console.error('suscribir', e);
    return res.status(502).json({ ok: false, error: 'No hemos podido apuntarte. Inténtalo de nuevo en unos minutos.' });
  }
}
