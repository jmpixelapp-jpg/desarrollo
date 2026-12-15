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
