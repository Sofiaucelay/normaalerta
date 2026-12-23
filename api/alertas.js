import { readFile } from 'node:fs/promises';
import path from 'node:path';

// Alertas publicadas. Se sirven desde data/alertas.json, una copia de la tabla Normativas de Airtable.
// Así las visitas no gastan llamadas de la API de Airtable (el plan gratuito tiene un cupo mensual).
// Para actualizar: exportar Normativas a CSV y ejecutar  python scripts/csv_a_json.py Normativas.csv
export default async function handler(req, res) {
  try {
    const file = path.join(process.cwd(), 'data', 'alertas.json');
    const { alertas } = JSON.parse(await readFile(file, 'utf8'));
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
    return res.status(200).json({ alertas });
  } catch (err) {
    console.error('Error leyendo data/alertas.json:', err.message);
    return res.status(500).json({ error: 'No se pudieron cargar las alertas' });
  }
}
