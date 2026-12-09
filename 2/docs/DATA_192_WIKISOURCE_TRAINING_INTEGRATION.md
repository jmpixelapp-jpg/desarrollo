# DATA-192 — Wikisource multilingüe en entrenamiento DATA-30

**Fecha:** 2026-12-09  
**Área:** 2 — DATA-30  
**Estado:** adquisición, integración y entrenamiento multifuente completados en CI; evaluación smoke aprobada. El presupuesto rápido DATA-193 está documentado por separado y su nueva ejecución debe confirmarse.

## Fuente y selección

Se incorpora el manifiesto wikisource-data30-training-manifest-2026-12-09.json, con 35 páginas de Wikisource fijadas por edición, pageId y revisionId. Las obras son de dominio público; las transcripciones admitidas llevan CC BY-SA 3.0 o CC BY-SA 4.0 y requieren atribución. El manifiesto contiene revisión asistida por IA por obra y jurisdicción, con evidencia y pines exactos.

La página hebrea אל הציפור se excluyó porque una ejecución anterior detectó que no alcanzaba el mínimo de 120 puntos de código útiles. La cobertura del hebreo permanece mediante la segunda obra. El manifiesto resultante conserva 35 páginas y los 30 idiomas base, incluidos japonés, chino y tailandés.

## Uso en el entrenamiento

- Descarga únicamente las revisiones exactas declaradas en el manifiesto.
- Valida metadata MediaWiki, licencia, pageId, revisionId, título, idioma y derechos antes de extraer texto.
- El adaptador vuelve a validar el recibo, cada pin, hash de texto, licencia, evidencia de obra, revisión de derechos y atribución.
- Los 35 documentos se incorporan como train únicamente, con sourceId=wikimedia-wikisource y un máximo de 96 posiciones de muestreo por página.
- El informe registra páginas por idioma, conteos de licencia, hash del preparado y atribución por autor/obra/URL/licencia.
- El texto se adquiere directamente en RUNNER_TEMP, fuera del checkout, con permisos privados; el directorio completo se elimina al finalizar el workflow.


## Resultado comprobado de entrenamiento CI (run 48274138433)

El workflow completó con éxito adquisición, entrenamiento de cuatro candidatos, evaluación y limpieza de los datos privados. El informe de la ejecución confirma que el modelo seleccionado consumió muestras de las cuatro fuentes:

- Corpus original DATA-77: 12.525 muestras.
- MASSIVE 1.1: 6.130 muestras.
- Wikisource: 3.360 muestras, procedentes de las 35 obras adquiridas.
- Tatoeba CC0: 1.985 muestras.

Total: 24.000 muestras de entrenamiento. Se incorporaron 419.945 documentos candidatos antes del muestreo (1.940 propios + 86.954 Tatoeba + 332.499 MASSIVE + 35 Wikisource; el informe de entrenamiento indica 419.945 documentos por su conteo final de entrada).

El candidato seleccionado fue `multilingual-balanced-long-context-v0.4`. En la evaluación retenida: 5.000 muestras, cross-entropy 3,9944, perplexity 54,29 y exactitud de siguiente carácter 16,66 %. Se realizaron 30 comprobaciones de generación, una por idioma base. La calibración cubrió 30 idiomas y 97 variantes.

Esto demuestra que las fuentes externas llegaron al entrenamiento y que el pipeline multilingüe se ejecutó; **no** demuestra comprensión narrativa ni preparación para producción. El modelo mantiene `humanGold=false` y `productionEligible=false`. La ejecución también eliminó los artefactos privados temporales al terminar.

## Licencias y límites

Las transcripciones CC BY-SA requieren atribución; esa metadata se conserva en el informe. La revisión de derechos es asistida por IA y se declara explícitamente que no equivale a revisión humana independiente ni certificación legal. La fuente no modifica el corpus original de DATA-30 ni entra al runtime del producto.

La fuente aporta tags base, no las 97 variantes regionales. No se debe contabilizar como cobertura de variantes no presentes. La incorporación al entrenamiento no demuestra comprensión narrativa, razonamiento ni preparación para producción.

## Validación

La suite dedicada verifica pins, hashes, licencias, atribución y privacidad. El workflow DATA-30 adquiere la fuente, exige 35 páginas y 30 idiomas, confirma que la fuente aporta muestras reales al modelo y elimina el texto privado al terminar. La mejora de métricas se determinará con la evaluación retenida; no se presume.
