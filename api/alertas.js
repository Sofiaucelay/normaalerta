import { readFile } from 'node:fs/promises';
import path from 'node:path';

// Alertas publicadas. Fuente principal: Airtable. Respaldo: data/alertas.json (copia estática),
// para que la web siga funcionando si Airtable falla o se agota el cupo mensual de la API.
const CACHE_OK = 's-maxage=21600, stale-while-revalidate=604800, stale-if-error=604800';

async function respaldo() {
  try {
    const file = path.join(process.cwd(), 'data', 'alertas.json');
    const json = JSON.parse(await readFile(file, 'utf8'));
    return Array.isArray(json.alertas) && json.alertas.length ? json.alertas : null;
  } catch (e) {
    return null;
  }
}

async function desdeAirtable(token) {
  const baseId = 'appWDkiTsdmgPbDAJ';
  const tableName = 'Normativas';
  let allRecords = [];
  let offset;
  do {
    const url = new URL(`https://api.airtable.com/v0/${baseId}/${encodeURIComponent(tableName)}`);
    url.searchParams.set('filterByFormula', '{Publicada} = TRUE()');
    url.searchParams.set('sort[0][field]', 'Fecha de publicación');
    url.searchParams.set('sort[0][direction]', 'desc');
    url.searchParams.set('pageSize', '100');
    if (offset) url.searchParams.set('offset', offset);
    const response = await fetch(url.toString(), { headers: { Authorization: `Bearer ${token}` } });
    if (!response.ok) throw new Error(`Airtable respondió ${response.status}: ${await response.text()}`);
    const data = await response.json();
    allRecords = allRecords.concat(data.records || []);
    offset = data.offset;
  } while (offset);

  return allRecords.map((r) => ({
    id: r.id,
    titulo: r.fields['Título'] || '',
    descripcion: r.fields['Descripción'] || '',
    tipo: r.fields['Tipo'] || '',
    area: r.fields['Área'] || '',
    fecha: r.fields['Fecha de publicación'] || '',
    queHacer: r.fields['Qué hacer'] || '',
    fuente: r.fields['Fuente oficial'] || '',
    comprobado: r.fields['Comprobado el'] || '',
  }));
}

export default async function handler(req, res) {
  const token = process.env.AIRTABLE_TOKEN;
  if (token) {
    try {
      const alertas = await desdeAirtable(token);
      res.setHeader('Cache-Control', CACHE_OK);
      return res.status(200).json({ alertas });
    } catch (err) {
      console.error('Error consultando Airtable, uso el respaldo:', err.message);
    }
  }
  const alertas = await respaldo();
  if (alertas) {
    // Respaldo: caché corta para volver a Airtable en cuanto se recupere
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
    res.setHeader('X-Alertas-Origen', 'respaldo');
    return res.status(200).json({ alertas });
  }
  return res.status(500).json({ error: 'No se pudieron cargar las alertas' });
}
