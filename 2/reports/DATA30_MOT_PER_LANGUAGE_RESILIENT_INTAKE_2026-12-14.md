# DATA-30 — admisión MOT v1.11 resistente por idioma

**Fecha:** 2026-12-14  
**Ámbito:** exclusivamente `2/`  
**Estado:** implementación en rama aislada; pendiente de que CI ejecute la adquisición MOT y confirme muestras efectivas del optimizador.

## Evidencia que motivó el cambio

En la ejecución externa de GitHub Actions [#49113325515](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49113325515), el entrenamiento consumió fuentes Tatoeba CC0, Wikisource e IndicCorpV2, pero MOT v1.11 terminó con:

- `motTrainingStatus=skipped-optional-source-gate`
- `motTrainingFailureClass=unsafe-archive-or-layout`
- `motTrainingDocuments=0`

La ejecución continuó correctamente con las demás fuentes; por tanto, los datos MOT no se cuentan como adquiridos ni como usados por el optimizador. El recibo no identificaba qué asset ni qué etapa falló. No había evidencia para determinar si falló la descarga, el listado TAR, la extracción, la búsqueda de artículos o la validación del contenido.

## Cambio implementado

1. Primero se descargan secuencialmente los nueve archivos y se comprueba el tamaño y SHA-256 contra los pins inmutables del registro. No se extrae ningún archivo hasta que los nueve recibos de integridad hayan pasado; si falla uno, se bloquea la fuente MOT completa y se conserva el diagnóstico saneado. Esta compuerta global mantiene la regla de derechos del registro.
2. Solo después del preflight global de hashes, cada uno de los nueve assets se audita estructural y lingüísticamente por separado. Un fallo de TAR, extracción, estructura o contenido deja un diagnóstico agregado para ese idioma, sin detener los otros idiomas que superen las compuertas posteriores.
3. La etapa queda clasificada mediante códigos constantes: descarga, staging privado, listado/estructura TAR, extracción, descubrimiento de artículos o validación de artículos. Los errores originales se conservan solo como causa interna; los recibos no exponen rutas privadas, nombres internos de miembros, URL de artículos ni texto fuente.
4. Si una inspección falla después de haber leído algunos artículos, se descartan todos los candidatos parciales de ese idioma. No se permite que texto de un asset fallido llegue al alimentador.
5. La selección train-only exige al menos 32 documentos únicos por idioma después del filtro de calidad del corpus MOT y vuelve a aplicar el mismo mínimo tras deduplicar y excluir solapamientos con el train del proyecto y otras fuentes. Si un idioma no alcanza el mínimo en cualquiera de las dos etapas, solo ese asset se excluye; los demás idiomas válidos pueden continuar. Si ninguno queda apto, el informe conserva los nueve hashes verificados, recuentos de auditoría y motivos por idioma aunque no se admita texto MOT.
6. El índice para el optimizador exige simultáneamente los nueve recibos globales verificados y un subconjunto de assets cuya SHA-256 vuelve a coincidir con su recibo global, tamaño, tag y licencia. No se debilita ningún control de derechos o integridad.
7. El recibo distingue `verifiedArchiveAssets` (los nueve archivos cuya integridad global se verificó), `auditedAssets` (los assets cuya inspección de estructura y contenido terminó) y `assets` (los idiomas que alcanzaron el mínimo y pueden entrar al entrenamiento). Publica `failedAssets` con etapa, idioma y clase de fallo. El entrenador registra los tres recuentos y verifica que los documentos y el índice de hashes correspondan exactamente a los idiomas admitidos.

## Pruebas añadidas

- Verificación obligatoria de los nueve SHA-256 globales antes de admitir cualquier subconjunto de idioma.
- Admisión de subconjuntos de assets solo cuando sus hashes coinciden con el preflight completo e inmutable.
- Clasificación de fallos de adquisición sin filtrar rutas o texto privado.
- Selección por idioma con mínimo de 32 documentos tanto antes como después de deduplicar contra las otras fuentes; un idioma por debajo del umbral queda excluido sin eliminar los idiomas con 32 o más.
- Conservación de recuentos de preflight, auditoría y exclusiones cuando ningún idioma pasa el umbral final.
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
