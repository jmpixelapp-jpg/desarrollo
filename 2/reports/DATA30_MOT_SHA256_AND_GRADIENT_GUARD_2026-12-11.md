# DATA-30 — corrección del importador MOT y control de gradientes por idioma

**Fecha:** 2026-12-11  
**Rama:** `data30/fix-mot-sha256-training-evidence-20261211`  
**Base:** `e1b21fc21ea9ed23a276dae1c7421c04dc7c88e8`

## Incidencia corregida

La primera ejecución del entrenamiento posterior a la integración MOT falló al seleccionar artículos: `addDeterministicMotCandidate` utilizaba `sha256` sin que el módulo definiera esa función. La corrección define un helper SHA-256 UTF-8 y agrega una prueba con el vector conocido de `"abc"`.

## Control adicional de entrenamiento efectivo

El entrenador ahora concilia `samplesByLocaleAndSource` y exige al menos una muestra real atribuida a MOT para cada uno de sus nueve idiomas (`bn, el, fa, ko, pt, th, ur, vi, zh`) en los tres candidatos generativos: modelo de caracteres, BPE-MLP y Transformer. El informe agrega los conteos por idioma y candidato.

Este control evita que MOT figure como documento admitido pero no llegue al muestreo del gradiente en uno de los idiomas o candidatos. No considera las nueve etiquetas como nuevas variantes regionales y no modifica las particiones de validación o test.

## Estado de validación

- Prueba unitaria SHA-256 añadida en `tests/audit-mot-v1-11-public-corpus.test.mjs`.
- Entrenamiento y evaluación completa: pendiente de la ejecución CI de esta rama/PR.
- No se afirma ninguna mejora de pérdida, perplejidad o generación hasta tener el informe postentrenamiento comparable.
