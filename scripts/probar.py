"""Prueba las calculadoras antes de publicar. Uso: python scripts/probar.py
Necesita: pip install playwright (y Chrome). Sale con error si algo falla.
1) Abre todas las herramientas en varias fechas y comprueba que no dan errores.
2) Compara casos fijos con resultados calculados a mano (no con la propia web).
Si cambia una norma, se cambia también el resultado esperado, con su fuente."""
import functools, glob, http.server, os, re, sys, threading
from playwright.sync_api import sync_playwright

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(RAIZ)

class Silencioso(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Silencioso)
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{srv.server_port}/'
fallos, hechas = [], 0

def comprobar(nombre, real, esperado, margen=0.011):
    global hechas
    hechas += 1
    ok = abs(real - esperado) <= margen if isinstance(esperado, (int, float)) else real == esperado
    print(('OK   ' if ok else 'FALLO'), nombre, '->', real, '' if ok else f'(esperado {esperado})')
    if not ok: fallos.append(nombre)

def num(t):
    m = re.search(r'-?[\d.]+(?:,\d+)?', t.replace('−', '-').replace('- ', '-'))
    return float(m.group().replace('.', '').replace(',', '.'))

with sync_playwright() as p:
    chrome = '/usr/bin/google-chrome'
    nav = p.chromium.launch(executable_path=chrome if os.path.exists(chrome) else None)

    def abrir(pagina, fecha):
        g = nav.new_page(viewport={'width': 390, 'height': 844})
        g.errores = []
        g.on('pageerror', lambda e: g.errores.append(str(e)))
        g.route('**/*', lambda r: r.continue_() if r.request.url.startswith(BASE) else r.abort())
        g.clock.set_fixed_time(fecha + 'T10:00:00')
        g.goto(BASE + pagina)
        return g

    # 1) Carga sin errores
    paginas = sorted(sum((glob.glob(x) for x in ('calculadora-*.html', 'simulador-*.html', 'compara*.html', 'comprobador-*.html', 'verificador-*.html')), []))
    for fecha in ('2026-12-31', '2027-01-07', '2027-04-10', '2028-01-10'):
        for pag in paginas:
            g = abrir(pag, fecha); g.wait_for_timeout(100)
            hechas += 1
            if g.errores or 'NaN' in g.inner_text('body'):
                fallos.append(f'{pag} {fecha}'); print('FALLO', pag, fecha, g.errores or 'aparece NaN')
            g.close()
    print(f'{len(paginas)} herramientas abiertas en 4 fechas')

    # 2) Modelo 130, 4T 2026: 24.000 x 10 % = 2.400; (24.000 - 2.400) x 20 % = 4.320 (RDL 43/2026)
    g = abrir('calculadora-modelo-130.html', '2027-01-07')
    comprobar('130 se abre en 4T en enero', g.input_value('#periodo'), '4T')
    g.click('.mod-btn:has-text("Simplificada")')
    g.fill('#c01', '30000'); g.fill('#c02', '6000')
    comprobar('130 4T dificil justificacion', num(g.inner_text('#c04b')), 2400)
    comprobar('130 4T casilla 04', num(g.inner_text('#c08')), 4320)
    g.fill('#c01', '60000'); comprobar('130 4T tope 3.000', num(g.inner_text('#c04b')), 3000)
    g.fill('#c01', '30000'); g.select_option('#periodo', '1T')
    comprobar('130 1T al 5 %', num(g.inner_text('#c04b')), 1200)
    g.close()

    # Baja: 1.000 € de base, 30 días. 17 días x 33,33 x 60 % + 10 x 33,33 x 75 % = 590; cuota 31,5 % / 31,6 %
    for fecha, cuota in (('2026-12-31', 315), ('2027-01-07', 316)):
        g = abrir('simulador-baja-enfermedad.html', fecha)
        g.fill('#base_cot', '1000'); g.fill('#dias_baja', '30')
        comprobar(f'baja prestacion {fecha}', num(g.inner_text('#res-total')), 590)
        comprobar(f'baja cuota {fecha}', f'{cuota},00€/mes' in g.inner_text('#dias-grid'), True)
        g.close()

    # Asalariado 30.000 € brutos: 6,50 % en 2026 y 6,52 % en 2027
    for fecha, ss in (('2026-12-31', 1950), ('2027-01-07', 1956)):
        g = abrir('calculadora-autonomo-vs-asalariado.html', fecha)
        g.fill('#asal-bruto', '30000')
        comprobar(f'asalariado SS {fecha}', abs(num(g.inner_text('#s-ss'))), ss)
        comprobar(f'asalariado texto SS {fecha}', ('6,50%' if fecha < '2027' else '6,52%') in g.inner_text('body'), True)
        g.wait_for_selector('#na-vigencia')
        comprobar(f'asalariado aviso de año {fecha}', g.inner_text('#na-vigencia')[:15].strip(), 'Cifras de ' + fecha[:4])
        g.close()

    # SL: beneficio 60.000, sueldo 30.000. IS 2026: 30.000 x 19 % = 5.700; 2027: x 17 % = 5.100
    # Cuota autónomo: 60.000 x 0,93 / 12 = 4.650 -> tramo 11, base 1.732,03 -> 545,59 / 547,32 al mes
    # Societario: 30.000 x 0,97 / 12 = 2.425 -> tramo 7 (1.356,21), manda la mínima 1.424,40 / 1.500,33 -> 448,69 / 474,10
    for fecha, cuota, soc, isoc in (('2026-12-31', 545.59, 448.69, 5700), ('2027-01-07', 547.32, 474.10, 5100)):
        g = abrir('simulador-autonomo-vs-sl.html', fecha)
        c = g.eval_on_selector_all('#desglose-body tr', 'r=>r.map(t=>[...t.cells].map(c=>c.innerText))')
        comprobar(f'SL cuota autonomo {fecha}', abs(num(c[1][1])), round(cuota * 12, 2))
        comprobar(f'SL cuota societario {fecha}', abs(num(c[1][2])), round(soc * 12, 2))
        comprobar(f'SL sociedades {fecha}', abs(num(c[5][2])), isoc)
        g.close()

    # Cuota de autónomo 2027: 30.000 - 0 -> tramo del BOE; tipos y bases de los extremos
    g = abrir('calculadora-cuota-autonomo.html', '2027-01-07')
    c = g.evaluate("[653.59,960.78,1209.15,1928.10].map(b=>NA2026.cuotaReta(b,2027))")
    for real, esp in zip(c, (206.53, 303.61, 382.09, 609.28)): comprobar(f'cuota 2027 {esp}', real, esp)
    # Deducción por trabajo (RDL 38/2026): SMI 2027 -> 1.033,58; 20.000 -> 1.033,58 - 0,2 x 1.996 = 634,38
    comprobar('deduccion trabajo 2027 SMI', g.evaluate('NA2026.deduccionTrabajo(18004,2027)'), 1033.58)
    comprobar('deduccion trabajo 2027 20.000', g.evaluate('NA2026.deduccionTrabajo(20000,2027)'), 634.38)
    g.close()

    # Aviso de vigencia: normal en enero, naranja cuando caduca
    g = abrir('calculadora-modelo-130.html', '2027-04-10'); g.wait_for_selector('#na-vigencia')
    comprobar('130 avisa en abril del 19 %', '19 %' in g.inner_text('#na-vigencia'), True); g.close()

    if '--capturas' in sys.argv:
        for pag in ('calculadora-modelo-130', 'simulador-autonomo-vs-sl'):
            g = abrir(pag + '.html', '2027-01-07'); g.wait_for_timeout(300)
            g.screenshot(path=f'/tmp/{pag}.png'); g.close()
    nav.close()

print(f'\n{hechas} comprobaciones, {len(fallos)} fallos'); [print(' -', f) for f in fallos]
sys.exit(1 if fallos else 0)
