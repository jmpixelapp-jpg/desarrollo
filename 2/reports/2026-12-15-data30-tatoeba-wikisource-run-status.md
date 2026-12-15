# DATA-30 — seguimiento de adquisición y entrenamiento CC0 (2026-12-15)

**Ámbito:** exclusivamente `2/`  
**Ejecución observada:** [GitHub Actions #49500730335](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49500730335)  
**Commit ejecutado:** `9b13211458d44e32ff8d2f15c9977a3dcc2e7839`  
**Tipo de registro:** fotografía operativa durante una ejecución; no es un resultado final.

## Estado verificado al consultar la ejecución

| Etapa | Estado |
|---|---|
| Instalación de dependencias de Área 2 y Área 3 | completada |
| Política de fuentes y pruebas de importación Tatoeba | completada |
| Descarga de exportación oficial Tatoeba CC0 y preparación de texto train-only | completada |
| Descarga de páginas Wikisource fijadas y sin claves API | en ejecución |
| Conversión de páginas revisadas al contrato estricto de entrenamiento | pendiente |
| Entrenamiento autoregresivo con Tatoeba, Wikisource e IndicCorpV2 | pendiente |
| Verificación del consumo efectivo por fuente y métricas held-out | pendiente |
| Publicación de métricas agregadas y limpieza de artefactos privados | pendiente |

## Interpretación y límites

- La descarga/preparación Tatoeba terminó correctamente en esta ejecución. Esto acredita la etapa de adquisición/preparación, no que sus documentos hayan sido consumidos por el optimizador.
- Wikisource todavía no había terminado al tomar esta fotografía.
- No se atribuyen ejemplos, épocas, mejoras de pérdida ni métricas de evaluación al entrenamiento porque esos pasos aún no habían comenzado.
- La aceptación requiere recibos que distingan muestras adquiridas, preparadas y realmente consumidas, con fuente, licencia, idioma/tag, partición y hashes; además, la evaluación debe usar particiones reservadas comparables.
- Los textos y checkpoints privados deben permanecer fuera de Git y eliminarse del runner al finalizar; sólo se publican agregados y evidencia de integridad.

## Próxima condición de cierre

Esperar el resultado del job y comprobar, en este orden: adquisición completa; contrato y procedencia de cada fuente; conteos reales del feed por idioma/tag/fuente; entrenamiento autoregresivo; evaluación held-out antes/después; limpieza de staging. Si una fuente falla, el informe debe conservar el motivo y no contabilizarla como consumida.
