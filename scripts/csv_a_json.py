"""Convierte la exportación CSV de la tabla Normativas de Airtable en data/alertas.json.
Uso: python scripts/csv_a_json.py Normativas.csv
Solo incluye las alertas con Publicada marcada. Los id son estables (hash del título y la fecha)."""
import csv, hashlib, json, sys
from datetime import datetime

def fecha_iso(s):
    s = (s or '').strip()
    for fmt in ('%Y-%m-%d', '%d/%m/%Y', '%m/%d/%Y', '%d/%m/%Y %H:%M', '%m/%d/%Y %I:%M%p'):
        try:
            return datetime.strptime(s, fmt).strftime('%Y-%m-%d')
        except ValueError:
            pass
    return s

filas = list(csv.DictReader(open(sys.argv[1], encoding='utf-8-sig')))
alertas = []
for f in filas:
    if (f.get('Publicada') or '').strip().lower() not in ('checked', 'true', '1', 'sí', 'si', 'x', 'yes'):
        continue
    fecha = fecha_iso(f.get('Fecha de publicación'))
    titulo = (f.get('Título') or '').strip()
    alertas.append({
        'id': 'r' + hashlib.sha1(f'{titulo}|{fecha}'.encode()).hexdigest()[:12],
        'titulo': titulo,
        'descripcion': f.get('Descripción') or '',
        'tipo': f.get('Tipo') or '',
        'area': f.get('Área') or '',
        'fecha': fecha,
        'queHacer': f.get('Qué hacer') or '',
        'fuente': f.get('Fuente oficial') or '',
        'comprobado': fecha_iso(f.get('Comprobado el')),
    })
alertas.sort(key=lambda a: a['fecha'], reverse=True)
json.dump({'alertas': alertas}, open('data/alertas.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(alertas), 'alertas publicadas ->', 'data/alertas.json')
