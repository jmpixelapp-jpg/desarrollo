# DATA-30 — corrección de cobertura externa por fuente (15 de diciembre de 2026)

## Incidente reproducido

La ejecución de GitHub Actions **49288062597** (PR #836, paso «Train both autoregressive candidates on DATA-77 only») terminó con error en `2/scripts/train-neural-character-language-model.mjs`. El control de la rama exigía que el conjunto de fuentes externas aportara muestras a los 30 idiomas base, aunque el lote IndicCorpV2 admitido para esa ejecución cubría solo bengalí (`bn`), hindi (`hi`), tamil (`ta`) y urdu (`ur`).

El resultado fue un falso bloqueo: se rechazó el entrenamiento por los otros 26 idiomas, que no formaban parte de ese lote externo. No era una prueba de que sus datos propios no estuvieran disponibles; el corpus original DATA-77 ya se valida por separado en train/calibration/test con los 30 idiomas y 97 variantes.

## Cambio aplicado en PR #836

- Nuevo helper `findMissingSampledExternalLanguages` en `2/scripts/training-source-coverage.mjs`.
- El chequeo de cobertura externa compara los idiomas preparados por las fuentes admitidas con los contadores reales del optimizador. Una fuente parcial no tiene que simular datos para los idiomas que no ofrece.
- Se conserva el fallo estricto cuando cualquier idioma presente en el lote externo no aporta muestras reales al optimizador.
- El recibo del entrenamiento deja explícitos los idiomas externos disponibles y muestreados, su cantidad, el objetivo de 30 idiomas y si la cobertura externa es parcial.
- La cobertura del corpus propio y las pruebas de calibración/evaluación 30/97 permanecen independientes; este cambio no rebaja esos controles ni convierte cobertura parcial en cobertura completa.

## Pruebas nuevas

`2/tests/training-source-coverage.test.mjs` incorpora pruebas para:
1. admitir una fuente de cuatro idiomas cuando los cuatro aportan muestras;
2. detectar un idioma disponible que no llegó al optimizador;
3. no interpretar idiomas ausentes de una fuente como fallo de adquisición;
4. rechazar idiomas duplicados, etiquetas mal formadas y contadores inválidos.

## Estado honesto

- **Corrección de código:** comprometida en la rama de la PR #836.
- **Pruebas unitarias:** añadidas; la confirmación de ejecución queda pendiente del nuevo CI de GitHub Actions.
- **Entrenamiento efectivo del modelo:** aún no se acredita con esta corrección; requiere que el run posterior complete el entrenamiento y publique su recibo privado/agregado.
- **Cobertura externa:** la fuente IndicCorpV2 de esta tanda cubre cuatro idiomas base, no 30/30.
- **Cobertura global DATA-30:** esta incidencia no demuestra ni modifica por sí sola la aceptación de los 30 idiomas y 97 variantes.

No se modificaron rutas fuera de `2/`, no se añadieron secretos ni claves API y no se publicaron textos de corpus privados.

## Segundo bloqueo corregido: orden de muestreo v8

La auditoría de las ejecuciones fallidas anteriores también detectó una regresión en la prueba del sampler v8: la asignación por variante regional se realizaba antes de agrupar por familia de procedencia. En el caso controlado inglés, el presupuesto de 80 muestras consumía diez ejemplos regionales originales antes de completar la cuota externa de la etiqueta base, dejando 35 muestras de Tatoeba en lugar de las 40 que permitía el presupuesto balanceado.

El código de `2/scripts/neural-character-language-model.mjs` ahora aplica a v8 la misma agrupación por familia de fuente a través de las variantes exactas antes de limitar el presupuesto por idioma. Las etiquetas `en` y `en-US` siguen siendo distintas; no se transfiere ni se renombra texto entre regiones. La prueba existente conserva la expectativa de 40 muestras CC0, por lo que este cambio se valida contra el comportamiento funcional esperado y no mediante la relajación de la aserción.

La validación definitiva de ambos arreglos depende de que la nueva ejecución CI complete el conjunto de pruebas y el entrenamiento.

El recibo JSON del entrenamiento expone ahora esa cobertura tanto en cada candidato como en el modelo seleccionado: idiomas disponibles, idiomas realmente muestreados, cantidad cubierta, universo de 30 idiomas y bandera explícita de cobertura parcial. Así el informe no oculta que una tanda externa puede cubrir solo una parte del universo lingüístico.

## Recuperación independiente de archivos MOT v1.11

El importador MOT se ha ajustado para que un archivo con descarga, hash, formato TAR, estructura o validación de artículos fallida no descarte los otros ocho idiomas. Las descargas siguen limitadas a dos simultáneas; la extracción y validación continúan secuenciales. Los documentos de cada asset se mantienen en un staging de candidatos separado y solo pasan al corpus train-only cuando el asset completo supera sus controles.

El recibo diferencia los nueve idiomas esperados, los archivos realmente auditados, los idiomas admitidos para entrenamiento, los assets fallidos y los idiomas excluidos por no alcanzar 32 documentos candidatos únicos. El índice de hashes acepta únicamente el subconjunto de assets que realmente superó sus pins SHA-256, tamaño, idioma, tag y licencia CC-BY-4.0; no admite nombres, hashes ni metadatos sustituidos. En la admisión neuronal, todos los idiomas MOT realmente ofrecidos deben aportar al menos 32 documentos únicos train-only y muestras al tokenizador/BPE. Un resultado parcial se etiqueta como parcial y no se presenta como 9/9.

El informe JSON del modelo expone los contadores MOT de manera explícita: idiomas esperados, idiomas auditados, cobertura parcial, cantidad/lista de archivos fallidos, idiomas sin archivo e idiomas excluidos por no alcanzar el mínimo de documentos. Así la evidencia de cobertura parcial permanece en el checkpoint/informe de entrenamiento y no solo en el informe interno del importador.
