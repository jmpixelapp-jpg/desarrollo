# DATA-203 — matriz accionable de brechas de fuentes 30/97

**Fecha:** 2026-12-08  
**Estado:** implementación inicial; pendiente de ejecución CI en esta rama.

## Objetivo

Convertir los recibos agregados de MASSIVE 1.1 y Tatoeba CC0, junto con el catálogo publicado Common Voice v27 CC0, en una cola reproducible de adquisición para los 30 idiomas y 97 tags exactos. La matriz no descarga datos ni modifica corpus; evita que la presencia de una fuente o un idioma base se presente como cobertura de una variante.

## Implementación

- `scripts/report-data30-source-priority-matrix.mjs` consume el registro de fuentes, el informe de unión de cobertura y el catálogo local 30/97.
- Emite `reports/data30-source-priority-matrix.json` con una fila por idioma base y una fila por tag exacto.
- Separa MASSIVE (clasificación auxiliar de 60 intenciones), Tatoeba (identificación lingüística provisional) y Common Voice (candidatos de texto CC0).
- Solo reconoce un locale regional cuando el tag de fuente coincide exactamente con el catálogo DATA-30.
- Verifica licencia CC0, release v27.0, recibos y consistencia de fuentes antes de construir la matriz.
- Los estados `downloaded=false` e `imported=false` de Common Voice se conservan; la presencia en el catálogo no se cuenta como adquisición.

## Prioridad derivada del informe vigente

1. **P0 — cs:** no hay locale exacto MASSIVE y Tatoeba solo tiene volumen bajo.
2. **P1 — uk:** no hay locale exacto MASSIVE; Tatoeba aporta solo identificación provisional.
3. **P2 — el, fa, id, ko, ro, ta, th, tr, ur, vi:** Tatoeba no tiene documentos representados; MASSIVE sigue siendo únicamente clasificación de intención.
4. **P3 — idiomas con Tatoeba de bajo volumen:** ampliar textos y dominios sin convertir el perfil auxiliar en validación narrativa.
5. **P4 — idiomas con perfil Tatoeba provisional:** ampliar fuentes y exigir evaluación independiente.

La cola se ordena por prioridad y código base, y agrega candidatos Common Voice exactos disponibles en el catálogo. Los paquetes se mantienen sujetos a los límites de tamaño, cuotas y manifiestos del importador.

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
