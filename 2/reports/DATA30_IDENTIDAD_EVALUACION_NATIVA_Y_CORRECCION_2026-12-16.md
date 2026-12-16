# DATA-30 — identidad de evaluación nativa y corrección de regresión

Fecha: 2026-12-16  
Rama: `data30-native-paired-evaluation-identity`  
PR: #910 — DATA-30: add paired held-out identity to native BPE receipts

## Cambio funcional

El entrenador nativo de subpalabras de Área 2 genera una identidad reproducible del conjunto de evaluación reservado del corpus original del proyecto. La huella SHA-256 se calcula sobre los IDs ordenados de documentos, las etiquetas exactas de idioma/variante y los hashes SHA-256 del texto normalizado NFC. Se exige un mínimo de 97 documentos y se rechazan IDs duplicados o metadatos incompletos.

El recibo incorpora esta identidad y mantiene la evaluación aislada de las fuentes externas: Wikisource, Tatoeba CC0 e IndicCorpV2 se declaran como entradas de entrenamiento; no se permite que alimenten el conjunto reservado de prueba. Se exponen métricas nativas del Transformer y desgloses por idioma y variante para comparación pareada.

## Regresión detectada y corrección

La ejecución de integración narrativa #16848 detectó una única aserción obsoleta en `2/tests/train-data30-native-wikisource-subword.test.mjs`. El test todavía esperaba la implementación anterior (`sha256(JSON.stringify(ownedTest.map(...)))`), mientras que el código ya delegaba el cálculo en `createData30NativeEvaluationIdentity(ownedTest)`.

Se corrigió el test para verificar tanto la llamada al helper como la inclusión de `evaluationIdentity` en el recibo. No se debilitó la validación de identidad ni se alteró el conjunto de evaluación.

Commit de corrección: `7b35b8ce7e64154a77f12c147ddb86cec85efd6b`.

## Validación observada

En el SHA anterior de la rama:
- Compilación independiente de Área 2: correcta.
- Auditoría de unión de corpus de 30 idiomas: correcta.
- Preparación del espacio privado de adquisición: correcta.
- Auditoría de disponibilidad/integridad de intake: correcta.
- Auditoría de calidad del corpus original y casi-duplicados: correcta.
- Auditoría del corpus QA original 30 idiomas / 97 variantes: correcta.
- Suite de pruebas de Área 3 e integración real Área 2 → Área 3: correctas.
- Suite de pruebas de Área 2: falló exclusivamente en la aserción obsoleta indicada.

La corrección está registrada, pero aún no hay una ejecución de CI confirmada para el nuevo commit. No se declara validada hasta que las Actions vuelvan a ejecutar y pasar la suite completa.

## Endurecimiento adicional del comparador

Se añadieron pruebas de regresión en `2/tests/compare-data30-neural-runs.test.mjs` para garantizar que el comparador rechaza: (1) informes con la misma huella pero distinto número de documentos reservados; (2) recibos externos cuyos totales de documentos no cuadran con la suma por fuente; y (3) fuentes externas marcadas indebidamente como usadas en evaluación. Commit: `9e0e3191327394af6b6edaa2c28e9756b183a059`. Estas son pruebas añadidas al repositorio; su ejecución queda pendiente de CI. El comparador `2/scripts/compare-data30-neural-runs.mjs` también exige ahora totales externos enteros positivos e IDs de fuente únicos tanto en la política como en los recibos. Se añadieron dos pruebas para rechazar IDs de fuente duplicados y cantidades fraccionarias. Commits: `5b49aab0103f9e60928b23bb6d908e85caf34246` (validador) y `1c8fdaeb185bc4d08bdfbb56c66fd5cbba12dd53` (tests).

## Límites y estado real

Este cambio aporta trazabilidad y comparación experimental reproducible; no demuestra por sí solo adquisición efectiva de corpus externos, entrenamiento con corpus públicos, comprensión lingüística, cobertura efectiva de 97 variantes ni aptitud de producción. No se publican textos de corpus ni checkpoints privados. El entrenamiento real y sus recibos deben ejecutarse y verificarse por separado.

## Siguiente paso

Reejecutar y revisar las Actions sobre el commit de corrección; si todas las verificaciones obligatorias pasan, revisar la comparación pareada baseline/candidato antes de integrar la PR.

## Canonicalización Unicode de la identidad de evaluación

Se añadió una regresión que construye dos conjuntos held-out con contenido Unicode canónicamente equivalente (caracteres precompuestos frente a secuencias descompuestas) y exige la misma huella. Esto protege la identidad del split ante diferencias de representación Unicode sin borrar la distinción entre idiomas, variantes, IDs ni cambios reales de texto. La huella continúa calculándose sobre el texto normalizado NFC; la prueba forma parte de la suite nativa de Área 2 y queda sometida a la nueva ejecución de CI.

Estado de esta ampliación: cambio de test y documentación enviado a la rama; no se declara aprobado hasta que Actions confirme el nuevo HEAD.
