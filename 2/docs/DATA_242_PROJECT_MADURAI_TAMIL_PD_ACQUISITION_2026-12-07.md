# DATA-242 — Adaptador Project Madurai para tamil clásico PD

Fecha: 2026-12-07  
Rama: `work/data30-eltec-rom-acquisition-20261207`

## Implementación

Se añade `scripts/acquire-project-madurai-pd.mjs` y el comando `npm run acquire:project-madurai-pd -- <directorio-privado>`.

El adaptador usa una allowlist pequeña y explícita de cuatro obras clásicas en Unicode:
- `pmuni0001.html`: Tirukkural — Tiruvalluvar;
- `pmuni0002.html`: obras de Auvaiyar;
- `pmuni0004.html`: Tirumantiram — Tirumular;
- `pmuni0150.html`: Tevaram — Tirugnanasambandar.

Antes de admitir una página, verifica el marcador de autor, la atribución Project Madurai, los términos de distribución gratuita con encabezado intacto y texto Unicode Tamil. Los documentos que no pasan la verificación quedan en cuarentena.

Se conserva el HTML original completo, incluidos logo, encabezados y créditos, en la carpeta privada `raw/`. El texto Unicode Tamil se extrae para construir ejemplos de continuación weakly-supervised. La procedencia incluye URL, autor, obra, hash SHA-256, evidencia PD, split y condiciones de preservación del encabezado. El split es por obra, nunca por bloque.

El constructor multitarea admite ahora un argumento opcional adicional `<project-madurai-pd-dir-or-dash>` y añade los ejemplos a `generation` sin convertirlos en etiquetas gold.

## Política de derechos

Project Madurai declara que su archivo contiene obras de dominio público o textos incorporados con permiso, y sus páginas permiten redistribución gratuita conservando el encabezado. Este adaptador no hace un barrido general del catálogo: limita la ingesta a cuatro obras clásicas seleccionadas y exige sus marcadores de autor y encabezado. Se conserva el HTML completo para no separar los créditos de la obra.

La licencia/condición de distribución de la edición electrónica se registra separadamente de los derechos del texto subyacente. Si una página no conserva los términos requeridos, se excluye.

## Supervisión y limitaciones

La única tarea generada es continuación de bloques de versos. Es una señal autoregresiva débil, no una anotación experta de comprensión, semántica, sintaxis o traducción. Los textos son clásicos y no representan por sí solos tamil contemporáneo ni variantes regionales.

## Integración de entrenamiento

**No se admite actualmente en entrenamiento.** La condición de Project Madurai permite redistribuir el archivo conservando su encabezado, pero no formula expresamente una licencia de adaptación/uso derivado para la edición electrónica. Por prudencia, este adaptador queda como candidato de investigación y no se incluye en el workflow ni en el conjunto de entrenamiento DATA-30 hasta obtener confirmación de derechos. El entrenamiento activo usa ELTeC-rom y MOT v1.11; ver DATA-243.

## Pruebas

Se añaden pruebas para extracción Unicode Tamil, exclusión de créditos ingleses, validación del encabezado/autor, procedencia PD y entrada de los dos corpus en el constructor multitarea.

## Estado

- [x] Adaptador Tamil implementado.
- [x] HTML original con encabezado preservado.
- [x] Integración opcional en el constructor.
- [ ] Uso en entrenamiento: retenido hasta aclaración expresa de derechos de adaptación.
- [x] Pruebas unitarias y de integración escritas.
- [ ] Confirmación expresa de derechos de adaptación/entrenamiento.
- [ ] Verificar conteos aceptados/rechazados y métricas held-out.
- [ ] Incorporar fuentes adicionales para completar el resto de los idiomas y las nueve tareas.
