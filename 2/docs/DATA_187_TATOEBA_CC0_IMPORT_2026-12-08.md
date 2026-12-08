# DATA-187 — importación Tatoeba CC0 del 8 de diciembre de 2026

**Estado:** importación y perfil auxiliar completados en GitHub Actions.  
**Workflow:** `48047857789`  
**Versión:** `2026-12-08`

## Resultado de adquisición

- Export oficial: `sentences_CC0.csv`
- Licencia: CC0-1.0.
- Bytes descargados: 41.873.598.
- SHA-256: `93b98ffd37a3cf122fc7737831bea294c0f0bcee0339ad202a9fb5f43634596f`.
- Filas aceptadas: 86.954.
- Idiomas base representados: 20 de 30.
- Tags objetivo representados: 20 de 97; no se infieren variantes regionales.
- Rechazados: 475.361 (475.350 fuera del catálogo de 30 idiomas, 7 posibles datos de contacto y 4 vacíos/demasiado cortos).
- Textos duplicados: 0.
- Audio, identidades de hablantes y metadatos demográficos: excluidos.

## Entrenamiento y evaluación

Se entrenó el perfil auxiliar de n-gramas de caracteres. Solo cinco idiomas tuvieron volumen suficiente para estado provisional de entrenamiento: bn, en, fr, ru y uk. Otros quince idiomas quedaron como baja cobertura; diez idiomas base siguen ausentes: el, fa, id, ko, ro, ta, th, tr, ur y vi.

El holdout determinista se evaluó en cinco idiomas:
- 8.651 ejemplos puntuados de 8.715 elegibles.
- Top-1 accuracy global: 98,3586%.
- Macro-average top-1: 98,7847%.
- Accuracy provisional por idioma: bn 100%, en 99,927%, fr 99,932%, ru 94,065%, uk 100%.

Estas cifras corresponden a identificación de idioma por perfil de n-gramas sobre frases Tatoeba; no miden comprensión semántica, razonamiento, traducción ni generación. La evaluación provisional no debe confundirse con validación de producción.

## Privacidad y alcance

Los textos preparados, export original y perfiles de entrenamiento permanecen en staging privado del runner. El artefacto público contiene únicamente informe agregado y perfil auxiliar. La importación no modifica el inventario DATA-30 ni el corpus de producto.

El resultado se registró en `data/external-training-sources/registry.json`, preservando la importación anterior como historial.
