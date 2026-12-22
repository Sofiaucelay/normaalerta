#!/usr/bin/env python3
"""Escribe en cada herramienta el bloque "También te puede servir".

Los enlaces a otras herramientas quedan escritos en el HTML (Google los lee sin
ejecutar JavaScript). Las alertas relacionadas las rellena /js/relacionados.js
con las palabras clave de data-kw.

Uso: python3 scripts/relacionados.py   (desde la raíz del repositorio)
Se puede ejecutar varias veces: sustituye el bloque anterior.
"""
import html
import pathlib
import re
import sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent

# Nombre corto y una línea de qué resuelve cada herramienta.
H = {
    'calculadora-smi-2027': ('Calculadora SMI 2027', 'Sueldo neto y coste para la empresa con el nuevo salario mínimo.'),
    'simulador-nomina': ('Simulador de nómina', 'Lo que cuesta de verdad un empleado y el neto que cobra.'),
    'calculadora-cuota-autonomo': ('Cuota de autónomo 2027', 'Cuánto pagas según tus rendimientos, por tramos.'),
    'calculadora-modelo-303': ('Modelo 303 (IVA)', 'Cuánto IVA pagas este trimestre.'),
    'calculadora-modelo-130': ('Modelo 130 (IRPF)', 'El pago fraccionado del IRPF de cada trimestre.'),
    'calculadora-modelo-111': ('Modelo 111 (retenciones)', 'Retenciones de trabajadores y profesionales.'),
    'calculadora-modelo-115': ('Modelo 115 (alquiler)', 'La retención del alquiler de tu local u oficina.'),
    'calculadora-modelo-200': ('Modelo 200 (Sociedades)', 'Impuesto sobre Sociedades de tu SL.'),
    'calculadora-ahorro-fiscal': ('¿Cuánto me dejo sin deducir?', 'Deducciones que se suelen olvidar.'),
    'calculadora-autonomo-vs-asalariado': ('¿Autónomo o asalariado?', 'El neto real en cada caso con tus números.'),
    'calculadora-objetivo-facturacion': ('¿Cuánto tengo que facturar?', 'Lo que facturar para ganar lo que quieres.'),
    'calculadora-provision-impuestos': ('¿Cuánto apartar para impuestos?', 'Lo que reservar cada mes para IVA, IRPF y cuota.'),
    'calculadora-reparto-trabajo': ('Pago a un colaborador', 'Cuánto te queda si pagas a otro autónomo.'),
    'calculadora-sanciones': ('Recargos y sanciones', 'Cuánto cuesta presentar tarde.'),
    'calculadora-subcontratacion': ('¿Me compensa subcontratar?', 'Si sale rentable pasar trabajo a otro.'),
    'calendario-fiscal': ('Calendario fiscal 2027', 'Tus plazos de impuestos, según tu caso.'),
    'comparador-ed-modulos': ('¿Estimación directa o módulos?', 'Qué régimen te conviene más.'),
    'comprobador-verifactu': ('¿Me afecta Verifactu?', 'Si te afecta y desde cuándo.'),
    'comprobador-alta-autonomo': ('¿Tengo que darme de alta?', 'Trabajos puntuales sin ser autónomo.'),
    'guia-nuevos-autonomos': ('Guía de los primeros 90 días', 'Las tareas de un nuevo autónomo, en orden.'),
    'simulador-autonomo-vs-sl': ('¿Me conviene pasar a SL?', 'Autónomo frente a sociedad con tus números.'),
    'simulador-baja-enfermedad': ('¿Cuánto cobro de baja?', 'La prestación por baja siendo autónomo.'),
    'simulador-inspeccion': ('Riesgo de inspección', 'Test orientativo de 10 preguntas.'),
    'traductor-cartas-hacienda': ('Traductor de cartas de Hacienda', 'Qué significa la carta y qué hacer.'),
    'verificador-gastos-deducibles': ('¿Me puedo deducir esto?', '36 gastos con porcentaje y condiciones.'),
    'auditoria-fiscal': ('Auditoría fiscal con IA', 'Posibles deducciones y puntos a revisar.'),
    'asistente-fiscal': ('Asistente fiscal con IA', 'Dudas generales sobre modelos y plazos.'),
}

# Página -> (3 herramientas relacionadas, palabras clave para las alertas)
REL = {
    'calculadora-smi-2027': (['simulador-nomina', 'calculadora-modelo-111', 'calendario-fiscal'],
                             'smi,salario minimo,nomina,trabajador,contrat,cotizacion,mei,empleado'),
    'simulador-nomina': (['calculadora-smi-2027', 'calculadora-modelo-111', 'calculadora-autonomo-vs-asalariado'],
                         'nomina,trabajador,contrat,cotizacion,mei,salario,smi,empleado'),
    'calculadora-cuota-autonomo': (['calculadora-provision-impuestos', 'simulador-baja-enfermedad', 'guia-nuevos-autonomos'],
                                   'cuota,autonomo,reta,tarifa plana,base de cotizacion,cotizacion,mei'),
    'calculadora-modelo-303': (['calculadora-provision-impuestos', 'calculadora-modelo-130', 'comprobador-verifactu'],
                               'iva,303,factura,verifactu,trimestr'),
    'calculadora-modelo-130': (['calculadora-modelo-303', 'calculadora-provision-impuestos', 'verificador-gastos-deducibles'],
                               'irpf,130,pago fraccionado,rendimiento,trimestr'),
    'calculadora-modelo-111': (['simulador-nomina', 'calculadora-modelo-115', 'calculadora-reparto-trabajo'],
                               'retencion,111,irpf,nomina,trabajador'),
    'calculadora-modelo-115': (['calculadora-modelo-111', 'calculadora-modelo-303', 'verificador-gastos-deducibles'],
                               'alquiler,arrendamiento,115,retencion'),
    'calculadora-modelo-200': (['simulador-autonomo-vs-sl', 'calculadora-modelo-303', 'calculadora-sanciones'],
                               'sociedades,200,202,pago fraccionado,sociedad'),
    'calculadora-ahorro-fiscal': (['verificador-gastos-deducibles', 'auditoria-fiscal', 'calculadora-modelo-130'],
                                  'deduccion,deducir,deducible,gasto,irpf'),
    'calculadora-autonomo-vs-asalariado': (['calculadora-cuota-autonomo', 'simulador-autonomo-vs-sl', 'calculadora-objetivo-facturacion'],
                                           'autonomo,cuota,irpf,salario,cotizacion'),
    'calculadora-objetivo-facturacion': (['calculadora-provision-impuestos', 'calculadora-cuota-autonomo', 'calculadora-modelo-303'],
                                         'cuota,irpf,iva,factura'),
    'calculadora-provision-impuestos': (['calculadora-modelo-303', 'calculadora-modelo-130', 'calendario-fiscal'],
                                        'plazo,303,130,iva,irpf,trimestr,cuota'),
    'calculadora-reparto-trabajo': (['calculadora-subcontratacion', 'calculadora-modelo-111', 'calculadora-objetivo-facturacion'],
                                    'retencion,factura,irpf,iva'),
    'calculadora-sanciones': (['calendario-fiscal', 'traductor-cartas-hacienda', 'simulador-inspeccion'],
                              'recargo,sancion,plazo,hacienda,aeat,requerimiento'),
    'calculadora-subcontratacion': (['calculadora-reparto-trabajo', 'simulador-autonomo-vs-sl', 'calculadora-modelo-303'],
                                    'factura,iva,retencion,subcontrat'),
    'calendario-fiscal': (['calculadora-provision-impuestos', 'calculadora-modelo-303', 'calculadora-sanciones'],
                          'plazo,calendario,presentar,modelo,trimestr,renuncia'),
    'comparador-ed-modulos': (['calculadora-modelo-130', 'calculadora-modelo-303', 'verificador-gastos-deducibles'],
                              'modulos,estimacion,renuncia,irpf,simplificado'),
    'comprobador-verifactu': (['calculadora-modelo-303', 'calendario-fiscal', 'traductor-cartas-hacienda'],
                              'verifactu,factura electronica,factura,facturacion'),
    'comprobador-alta-autonomo': (['calculadora-cuota-autonomo', 'guia-nuevos-autonomos', 'calculadora-autonomo-vs-asalariado'],
                                  'alta,reta,tarifa plana,autonomo,cuota'),
    'guia-nuevos-autonomos': (['calculadora-cuota-autonomo', 'calendario-fiscal', 'verificador-gastos-deducibles'],
                              'alta,tarifa plana,autonomo,cuota,reta'),
    'simulador-autonomo-vs-sl': (['calculadora-modelo-200', 'calculadora-autonomo-vs-asalariado', 'calculadora-cuota-autonomo'],
                                 'sociedad,sociedades,autonomo,irpf'),
    'simulador-baja-enfermedad': (['calculadora-cuota-autonomo', 'simulador-nomina', 'guia-nuevos-autonomos'],
                                  'baja,incapacidad,prestacion,cotizacion,cuota'),
    'simulador-inspeccion': (['calculadora-sanciones', 'traductor-cartas-hacienda', 'verificador-gastos-deducibles'],
                             'inspeccion,aeat,hacienda,sancion,comprobacion,requerimiento'),
    'traductor-cartas-hacienda': (['calculadora-sanciones', 'simulador-inspeccion', 'calendario-fiscal'],
                                  'aeat,hacienda,requerimiento,notificacion,sancion,recargo'),
    'verificador-gastos-deducibles': (['calculadora-ahorro-fiscal', 'calculadora-modelo-130', 'auditoria-fiscal'],
                                      'gasto,deduc,irpf'),
    'auditoria-fiscal': (['calculadora-ahorro-fiscal', 'verificador-gastos-deducibles', 'calendario-fiscal'],
                         'deduc,irpf,gasto,renta'),
    'asistente-fiscal': (['calendario-fiscal', 'verificador-gastos-deducibles', 'traductor-cartas-hacienda'],
                         'irpf,iva,plazo,cuota'),
}

CSS = """<style>
#na-relacionados{max-width:720px;margin:32px auto 48px;padding:0 0;box-sizing:border-box;font-family:inherit;color:#1c1b18}
#na-relacionados h2{font-size:20px;font-weight:600;margin:0 0 14px;line-height:1.3}
#na-relacionados h3{font-size:16px;font-weight:600;margin:24px 0 10px}
.na-rel-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.na-rel-card,.na-rel-alerta{display:block;padding:14px 16px;border:1px solid rgba(28,27,24,.12);border-radius:12px;background:#fff;text-decoration:none;color:inherit}
.na-rel-card:hover,.na-rel-alerta:hover{border-color:#1a7a4a}
.na-rel-card strong{display:block;font-size:15px;margin-bottom:4px;color:#1a7a4a}
.na-rel-card span{font-size:13px;color:#5a5850;line-height:1.45}
.na-rel-alerta{margin-bottom:10px}
.na-rel-meta{display:block;font-size:12px;color:#5a5850;margin-bottom:4px;text-transform:uppercase;letter-spacing:.03em}
.na-rel-tit{display:block;font-size:15px;line-height:1.4}
.na-rel-todas{font-size:14px;color:#1a7a4a}
.na-rel-mas{display:inline-block;margin-top:12px;font-size:14px;color:#1a7a4a}
@media (max-width:760px){#na-relacionados{margin:24px 16px 40px}.na-rel-grid{grid-template-columns:1fr}}
</style>"""

INI, FIN = '<!-- relacionados:inicio -->', '<!-- relacionados:fin -->'


def bloque(pagina):
    herramientas, kw = REL[pagina]
    tarjetas = '\n'.join(
        f'    <a class="na-rel-card" href="/{h}.html"><strong>{html.escape(H[h][0])}</strong>'
        f'<span>{html.escape(H[h][1])}</span></a>'
        for h in herramientas)
    return f"""{INI}
{CSS}
<section id="na-relacionados" data-kw="{html.escape(kw)}" aria-label="Herramientas y novedades relacionadas">
  <h2>También te puede servir</h2>
  <div class="na-rel-grid">
{tarjetas}
  </div>
  <a class="na-rel-mas" href="/#herramientas">Ver las {len(H)} herramientas →</a>
  <div id="na-alertas-rel" hidden></div>
</section>
<script defer src="/js/relacionados.js"></script>
{FIN}
"""


def main():
    errores = 0
    for pagina, (herramientas, _) in REL.items():
        for h in herramientas:
            if h not in H or not (RAIZ / f'{h}.html').exists() or h == pagina:
                print('ENLACE MAL:', pagina, '->', h); errores += 1
        ruta = RAIZ / f'{pagina}.html'
        if not ruta.exists():
            print('NO EXISTE:', ruta.name); errores += 1; continue
        s = ruta.read_text(encoding='utf-8')
        s = re.sub(re.escape(INI) + r'.*?' + re.escape(FIN) + r'\n?', '', s, flags=re.S)
        i = s.rfind('</body>')
        if i < 0:
            print('SIN </body>:', ruta.name); errores += 1; continue
        ruta.write_text(s[:i] + bloque(pagina) + s[i:], encoding='utf-8')
    sin_bloque = sorted(p.stem for p in RAIZ.glob('*.html')
                        if p.stem in H and p.stem not in REL)
    if sin_bloque:
        print('Herramientas sin bloque:', sin_bloque)
    print('Hecho,', len(REL), 'páginas.' if not errores else f'con {errores} errores.')
    return 1 if errores else 0


if __name__ == '__main__':
    sys.exit(main())
