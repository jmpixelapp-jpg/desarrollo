# Exclusión de Common Voice/Mozilla — RUNTIME-30

**Fecha:** 2026-12-06  
**Ámbito:** RUNTIME-30 y regla transversal de las áreas 1, 2 y 3.

## Decisión del propietario

Common Voice/Mozilla queda excluido. No se permite buscar, consultar, descargar, adquirir, verificar, importar, entrenar, calibrar ni evaluar con sus datos. La afirmación de que un recurso es CC0 no anula esta exclusión expresa.

## Corrección aplicada en RUNTIME-30

- Se retiraron **31 entradas** de tipo `common-voice-sentence-collector` de `1/data/external-corpus/authorized-literature-sources-v1.json`.
- La allowlist pasó de 136 a **105 fuentes**, conservando cobertura declarada de los 30 idiomas base: 102 archivos CC0 del repositorio de literatura fijado, dos obras Project Gutenberg y un escaneo de dominio público indonesio.
- Se añadió metadata explícita `excludedSourceTypes` y `excludedSourceReason` al registro.
- Se eliminó del entrenador el código de adquisición Common Voice, la comprobación de términos Mozilla y el host Mozilla de la lista de hosts permitidos.
- Se añadió un bloqueo fail-closed: si reaparece una fuente Common Voice/Mozilla en el registro, el entrenador falla con `SOURCE_NOT_ALLOWLISTED` antes de adquirir cualquier texto.
- Se actualizaron las pruebas para exigir cero entradas Common Voice/Mozilla y rechazar una entrada reintroducida artificialmente.
- Se actualizaron las instrucciones globales del repositorio para impedir que otros trabajos vuelvan a incorporar esa fuente.

## Ejecuciones afectadas y alcance

- [RUNTIME-30 #47650876394](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47650876394) terminó cancelado durante el paso principal de adquisición/entrenamiento. El paso de limpieza del runner terminó correctamente. No se produjo ni publicó checkpoint. El log del paso cancelado no pudo recuperarse, por lo que no afirmo que ninguna petición transitoria hubiera comenzado; cualquier texto temporal del runner se eliminó con la limpieza.
- [RUNTIME-30 #47652071877](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47652071877) fue cancelado antes de crear jobs. No inició entrenamiento.
- La corrección queda aislada en la rama `fix/runtime30-exclude-commonvoice-20261206` para revisión. La nueva ejecución de validación debe confirmar que el entrenador acepta las 105 fuentes restantes y rechaza una entrada Common Voice/Mozilla inyectada.

## Criterio de aceptación

No se vuelve a lanzar el entrenamiento RUNTIME-30 hasta integrar esta exclusión y pasar las pruebas. El siguiente entrenamiento usa exclusivamente las fuentes CC0/dominio público que permanezcan individualmente verificadas en la allowlist corregida. La adquisición y entrenamiento reales deben registrar cada fuente usada y conservar el checkpoint privado cifrado cuando el almacenamiento esté configurado.
