# DATA-30 — admisión MOT v1.11 resistente por idioma

**Fecha:** 2026-12-14  
**Ámbito:** exclusivamente `2/`  
**Estado:** implementación en rama aislada; pendiente de ejecutar la adquisición MOT y el entrenamiento externos con el cambio.

## Evidencia que motivó el cambio

En la ejecución externa de GitHub Actions [#49113325515](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49113325515), el entrenamiento consumió fuentes Tatoeba CC0, Wikisource e IndicCorpV2, pero MOT v1.11 terminó con:

- `motTrainingStatus=skipped-optional-source-gate`
- `motTrainingFailureClass=unsafe-archive-or-layout`
- `motTrainingDocuments=0`

La ejecución continuó correctamente con las demás fuentes; por tanto, los datos MOT no se cuentan como adquiridos ni como usados por el optimizador. El recibo no identificaba qué asset ni qué etapa falló. No había evidencia para determinar si falló la descarga, el listado TAR, la extracción, la búsqueda de artículos o la validación del contenido.

## Cambio implementado

1. Cada uno de los nueve assets fijados de MOT v1.11 se procesa de forma independiente. Un asset fallido deja un diagnóstico agregado para su idioma, sin detener los otros assets que aún pueden superar todas las compuertas.
2. La etapa queda clasificada mediante códigos constantes: descarga, listado/estructura TAR, extracción, descubrimiento de artículos o validación de artículos. Los errores originales se conservan solo como causa interna; los recibos no exponen rutas privadas, nombres internos de miembros, URL de artículos ni texto fuente.
3. Si una inspección falla después de haber leído algunos artículos, se descartan todos los candidatos parciales de ese idioma. No se permite que texto de un asset fallido llegue al alimentador.
4. La selección train-only exige al menos 32 documentos únicos preparados por idioma. Si un idioma no alcanza el mínimo, solo ese asset se excluye; los demás idiomas válidos pueden continuar.
5. El índice SHA-256 acepta únicamente el subconjunto de assets que pasó la auditoría, pero vuelve a comprobar cada asset contra su tamaño, tag, licencia y hash inmutables registrados. No se debilita ningún control de derechos o integridad.
6. El recibo distingue `auditedAssets` (assets cuya inspección terminó) de `assets` (assets que alcanzaron el mínimo y pueden entrar al entrenamiento), y publica `failedAssets` con etapa, idioma y clase de fallo. El entrenador verifica que los documentos y el índice de hashes correspondan exactamente a los idiomas admitidos.

## Pruebas añadidas

- Admisión de subconjuntos de assets solo con coincidencia exacta de los pins inmutables.
- Clasificación de fallos de adquisición sin filtrar rutas o texto privado.
- Selección por idioma con mínimo de 32 documentos; un idioma con 31 queda excluido sin eliminar los idiomas con 32 o más.
- Rechazo de recuentos de documentos inválidos.

Comando local previsto:

```bash
node --test 2/tests/audit-mot-v1-11-public-corpus.test.mjs
```

**Límite de validación:** estas pruebas están añadidas, pero todavía no se ha obtenido una ejecución de Node sobre esta rama. El smoke DATA-77 por sí solo no ejercita la adquisición MOT. Hace falta una nueva ejecución del flujo externo con Tatoeba/IndicCorp activados para demostrar que los assets MOT admitidos llegaron al optimizador y medir su impacto en el test reservado.

## Qué no se declara

- No se declara que MOT haya sido descargado por este cambio.
- No se cuentan los assets auditados como documentos entrenados.
- No se infieren variantes regionales a partir del idioma base MOT.
- No se declara mejora de bits/byte, pérdida ni generación hasta tener un recibo de optimizador y una evaluación retenida comparable.
- No se modifica el corpus propio, los conjuntos de evaluación ni la política de licencias.
