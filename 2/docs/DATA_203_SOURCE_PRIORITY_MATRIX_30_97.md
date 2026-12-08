# DATA-203 — matriz accionable de brechas de fuentes 30/97

**Fecha:** 2026-12-08  
**Estado:** implementación validada por workflow dedicado; integración general de Área 2–3 en curso.

## Objetivo

Convertir los recibos agregados de MASSIVE 1.1 y Tatoeba CC0, junto con el catálogo publicado Common Voice v27 CC0, en una cola reproducible de adquisición para los 30 idiomas y 97 tags exactos. La matriz no descarga datos ni modifica corpus; evita que la presencia de una fuente o un idioma base se presente como cobertura de una variante.

## Implementación

- `scripts/report-data30-source-priority-matrix.mjs` consume el registro de fuentes, el informe de unión de cobertura y el catálogo local 30/97.
- Emite `reports/data30-source-priority-matrix.json` con una fila por idioma base y una fila por tag exacto.
- Separa MASSIVE (clasificación auxiliar de 60 intenciones), Tatoeba (identificación lingüística provisional) y Common Voice (candidatos de texto CC0).
- Solo reconoce un locale regional cuando el tag de fuente coincide exactamente con el catálogo DATA-30.
- Verifica licencia CC0, release v27.0, recibos y consistencia de fuentes antes de construir la matriz.
- Lee el límite real `MAX_ARCHIVE_BYTES` del importador Common Voice y separa los candidatos de catálogo que caben en el límite de los que exceden el tamaño máximo; no recomienda descargar paquetes imposibles para el pipeline actual.
- Los estados `downloaded=false` e `imported=false` de Common Voice se conservan; la presencia en el catálogo no se cuenta como adquisición.

## Prioridad derivada del informe vigente

1. **P0 — cs:** no hay locale exacto MASSIVE y Tatoeba solo tiene volumen bajo.
2. **P1 — uk:** no hay locale exacto MASSIVE; Tatoeba aporta solo identificación provisional.
3. **P2 — el, fa, id, ko, ro, ta, th, tr, ur, vi:** Tatoeba no tiene documentos representados; MASSIVE sigue siendo únicamente clasificación de intención.
4. **P3 — idiomas con Tatoeba de bajo volumen:** ampliar textos y dominios sin convertir el perfil auxiliar en validación narrativa.
5. **P4 — idiomas con perfil Tatoeba provisional:** ampliar fuentes y exigir evaluación independiente.

La cola se ordena por prioridad y código base, y agrega candidatos Common Voice exactos disponibles en el catálogo. Cada tag indica si el paquete completo cabe en el límite de 2 GiB del importador actual; los candidatos que lo superan requieren una fuente alternativa o un diseño de adquisición distinto, no un reintento del mismo descargador.

## Validación y límites

- Pruebas unitarias: `tests/report-data30-source-priority-matrix.test.mjs`.
- Ejecución manual: `node 2/scripts/report-data30-source-priority-matrix.mjs`.
- Workflow de CI: `.github/workflows/area2-data203-source-priority-matrix.yml`; genera y publica solo el informe agregado con retención de 30 días.
- La matriz informa 97 tags registrados, no 97 variantes entrenadas.
- MASSIVE no se presenta como corpus narrativo ni como comprensión.
- Tatoeba no proporciona etiquetas regionales.
- Common Voice no se considera descargado hasta que exista recibo privado validado.
- No se modifica DATA-30 original, ni el runtime de producto, ni el inventario de autoría humana propia.

## Próximo paso

Usar la cola para seleccionar lotes Common Voice pequeños dentro de los límites del importador, adquirirlos con `MDC_API_KEY` en el workflow privado y actualizar la matriz únicamente desde recibos verificados. En paralelo, ampliar fuentes narrativas licenciadas para `cs` y `uk`.


## Ejecución CI — 2026-12-08

- Workflow DATA-203 #48081186040: **success**.
- Pruebas específicas: **3/3 pass**.
- Matriz 30/97 generada y validada; artifact agregado #16177507080, 2.946 bytes, retención hasta 2027-01-07.
- MASSIVE: 29 tags objetivo con locale exacto de clasificación de intención; no equivale a comprensión narrativa.
- Common Voice v27: 33 candidatos exactos en catálogo, **0 descargados y 0 importados** en esta ejecución.
- Tatoeba: 20 idiomas representados, 10 ausentes; los registros no demuestran cobertura regional.
- Sin evidencia exacta de locale de clasificación de intención: 68/97 tags.
- Prioridad calculada: cs=P0; uk=P1; el/fa/id/ko/ro/ta/th/tr/ur/vi=P2.

La generación del informe terminó correctamente. La adquisición Common Voice sigue siendo un paso privado separado que requiere el secreto MDC_API_KEY y un lote de tags autorizado por el importador; no se cuenta como realizado en este workflow.


## DATA-203.1 — filtro de tamaño de adquisición Common Voice

El importador privado exporta `MAX_ARCHIVE_BYTES` = 2 GiB. La matriz ahora contrasta el tamaño exacto de cada paquete publicado con ese límite y distingue candidatos descargables de los que lo exceden. En el catálogo v27 auditado hay 33 tags exactos: 11 paquetes dentro del límite y 22 por encima. En particular, los paquetes de `cs` y `uk` exceden el límite actual, por lo que la prioridad P0/P1 de esos idiomas requiere otra fuente licenciada o un mecanismo de adquisición rediseñado; no se afirma que Common Voice pueda descargarlos con el importador vigente.


### Verificación del filtro de tamaño — workflow #48081832752

- Resultado: **success**; pruebas específicas **4/4 pass**.
- El informe generado confirmó 33 candidatos Common Voice exactos: **11 dentro** del límite de 2 GiB y **22 por encima**.
- cs y uk aparecen como candidatos de catálogo, pero sus archivos completos exceden el límite del importador vigente; se requieren fuentes alternativas o una vía de adquisición distinta.
- Artifact agregado #16176663037 (3.649 bytes), con retención hasta 2027-01-07.
