# DATA-30 — adquisición pública en paralelo y ejecución neuronal

**Fecha:** 2026-12-08  
**Área exclusiva:** `2/`  
**Rama:** `feature/data30-massive-training-integration-test-20261208`  
**PR:** https://github.com/jmpixelapp-jpg/desarrollo/pull/548

## Trabajo implementado en esta intervención

### 1. MASSIVE 1.1 — entrenamiento neuronal auxiliar real

- Se mantuvo el workflow de adquisición MASSIVE y se añadió la rama de integración actual a su disparador push.
- El workflow ejecuta pruebas del importador y del entrenador, descarga el corpus público MASSIVE, prepara sus particiones y ejecuta `train:massive-intent-neural-head` sobre el split train real.
- El informe separado valida las métricas de validation/test, baseline mayoritario, pesos de clase, calibración posterior, hash de origen y modelo privado.
- Se aisló la concurrencia por ref para evitar que ejecuciones de otras ramas se cancelen mutuamente.
- Se añadió una prueba end-to-end sintética aislada para el entrenador. Verifica 29 locales, las tres particiones, artefactos y ausencia de textos del fixture en el modelo. Este fixture solo prueba código y no cuenta como datos reales ni entrenamiento real.

### 2. Tatoeba CC0 — segunda vía pública sin credenciales

Se añadió `.github/workflows/area2-tatoeba-cc0-acquisition.yml`:

- Se activa en la rama de integración y en main cuando cambian el importador, la política, el catálogo, sus pruebas o el workflow.
- Descarga el export oficial `sentences_CC0.csv` por HTTPS sin API key ni secretos.
- El importador existente comprueba host oficial, tamaño, UTF-8, licencia CC0, mapeo lingüístico, deduplicación y filtros de datos personales directos.
- Prepara JSONL privado y perfiles de n-gramas auxiliares; no incorpora audio ni identidad de hablantes.
- Publica únicamente informe agregado y perfil derivado, nunca el export crudo ni frases en el repositorio.
- La verificación registra idiomas presentes y ausentes; la cobertura de Tatoeba no se extrapola a las 97 variantes.

### 3. Estado operativo al documentar

- El workflow Tatoeba fue aceptado por Actions. Las pruebas de política y parser terminaron SUCCESS; la descarga y preparación del export oficial seguían en ejecución en el último chequeo.
- El workflow MASSIVE quedó en cola para la rama/PR de integración. La adquisición anterior de 479.109 registros MASSIVE no se presenta como entrenamiento neuronal: esa ejecución anterior no llegó a ejecutar el paso de entrenamiento.
- La PR #548 contiene además el test de integración y las auditorías de corpus candidatos. CI debe confirmar los nuevos pasos antes de marcar el trabajo como completo.

## Límites deliberados

- Common Voice v27 requiere token/API key del Mozilla Data Collective y aceptación de términos. No se usa ni se introduce una credencial porque el proyecto debe continuar sin claves.
- FLORES+ es benchmark de evaluación; no se usa como entrenamiento.
- Common Corpus/Parquet conserva su bloqueo de adquisición de texto individual verificable. No se elude la política de la carpeta 1 desde carpeta 2.
- BYOB queda como candidato de auditoría por obra y jurisdicción; la etiqueta CC0 del conjunto no sustituye el examen de derechos de las transcripciones y ediciones.
- MASSIVE solo supervisa clasificación auxiliar de intención/escenario/slots; no equivale a entrenamiento de comprensión narrativa.
- Tatoeba ofrece frases y perfiles de superficie; no equivale a libros, narraciones extensas ni gold humano.

## Próximas acciones

1. Esperar y verificar el resultado completo de Tatoeba; corregir el importador/workflow ante cualquier fallo real.
2. Verificar el entrenamiento MASSIVE completo, descargar sus informes agregados y registrar validation/test por clase y locale.
3. Ampliar fuentes públicas independientes con licencia verificable para checo, ucraniano y los idiomas con menor volumen.
4. Ampliar Wikisource por obra y no por scraping indiscriminado: manifiesto, edición, licencia de transcripción, jurisdicción, tag exacto y SHA-256.
5. Conectar los datos elegibles con el entrenamiento narrativo solo cuando exista esquema supervisado correcto para las tareas narrativas; no convertir etiquetas de intención en gold narrativo.
6. Mantener evaluación por idioma y variante; los tags registrados no cuentan como cobertura demostrada.
