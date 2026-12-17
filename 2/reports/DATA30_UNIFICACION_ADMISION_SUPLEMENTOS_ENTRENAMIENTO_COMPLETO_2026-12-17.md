# DATA-30 — unificación de admisión de suplementos y recibos BPE del entrenador completo (2026-12-17)

## Alcance del cambio

La admisión de los 18 suplementos escritos originales se centraliza en `scripts/data30-owned-training-supplements.mjs`. El entrenador BPE nativo y el entrenador multifuente completo reutilizan el mismo allowlist, validador por registro, deduplicación y recibo de integridad; ya no mantienen dos copias independientes de la lista de shards.

El cambio queda restringido a archivos de `2/`. No modifica workflows, claves, secretos, carpetas 1/ o 3/, ni publica texto de los escritos.

## Particiones preservadas

El cargador devuelve tres colecciones separadas:
- `development` → `train`, único split que entra en el optimizador;
- `validation` → `calibration`, reservado a calibración/selección;
- `test` → `test`, conservado como evaluación suplementaria independiente.

El corpus base DATA-77 conserva sus propios conjuntos de calibración y evaluación. No se mezclan los registros `test` suplementarios con el test base. Las filas se normalizan en NFC y llevan identificador de fuente, versión `1.0.0` y licencia interna `project-original-no-third-party`.

## Integridad y trazabilidad

Para cada shard se valida y conserva:
- ruta relativa dentro de `2/`;
- tamaño real en bytes;
- SHA-256 de los bytes exactos del archivo;
- identidad del dataset, cantidad esperada y etiquetas 30/97;
- distribución de particiones;
- IDs únicos y SHA-256 del texto NFC para deduplicación contra el corpus base y los demás suplementos.

El recibo contabiliza documentos preparados, filas admitidas en cada partición y duplicados excluidos por split. Los documentos `validation` y `test` válidos no se contabilizan como duplicados: se conservan para calibración y evaluación suplementaria. Los conteos deben reconciliar con el inventario de 1.136 registros antes de continuar.

## Consumo neuronal real

El entrenador multifuente completo añade al reporte `projectSupplementBpeOptimizerSamplesByDataset`, con el conteo de muestras que cada optimizador BPE consumió por dataset, y `projectSupplementBpeOptimizerSamplesByLanguage`, con el agregado por idioma base y variante exacta:
- MLP;
- Transformer.

El paso de entrenamiento falla si cualquiera de los dos candidatos no consume ninguna muestra suplementaria, si deja un idioma base sin consumo o si los recibos por shard, idioma y variante no concilian. También publica el inventario y la integridad de los archivos en `projectSupplementFileIntegrity`. Esto separa claramente corpus preparado de muestras realmente usadas por cada optimizador y permite localizar idiomas/variantes subrepresentados.

Antes de iniciar los optimizadores, `validateNeuralSubwordEncodingCache` comprueba que la caché compartida de MLP/Transformer conserva la huella del tokenizador, identidad de origen, partición, bytes UTF-8 y reconstrucción exacta del texto. Su recibo agregado se publica como `subwordEncodingIntegrity`. Ante una discrepancia, el diagnóstico indica el índice, ID de documento y campos que no coinciden, sin imprimir el texto ni datos de la fuente.

La prueba de integración verifica que los dos modos de configuración del catálogo —el registro local de Área 2 y el mapa de tags BCP 47 usado por el entrenador multifuente— resuelven los mismos 18 shards, los mismos hashes y las mismas particiones.

## Adquisición pública y alcance de las métricas

El workflow público existente de adquisición de Tatoeba/Wikisource/IndicCorp es el camino de ejecución larga: descarga Tatoeba CC0 oficial, adquiere revisiones Wikisource fijadas y ejecuta los candidatos neuronales con fuentes externas en modo train-only. Este cambio no convierte una preparación en entrenamiento: el reporte final exige muestras positivas por fuente/optimizador y métricas held-out de 30 idiomas y 97 variantes.

La evaluación continúa separada del entrenamiento. Las fuentes externas no entran en test. No se declara comprensión humana, fluidez nativa ni elegibilidad de producción por haber completado una ejecución de entrenamiento.

## Validación

La aceptación de esta tanda requiere:
1. pruebas de Área 2, incluidas las pruebas de admisión de las tres particiones;
2. build/type-check e integración de Área 2–3;
3. entrenamiento largo con adquisición pública, con recibos reales de Tatoeba/Wikisource/IndicCorp;
4. consumo positivo de suplementos por ambos optimizadores BPE;
5. evaluación retenida por 30 idiomas/97 variantes y publicación solo de métricas agregadas/modelos autorizados.

Hasta que termine la ejecución pública de entrenamiento, no se atribuye una mejora cuantitativa de bits por byte al nuevo código.
