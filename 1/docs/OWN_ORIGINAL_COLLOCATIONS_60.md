# OWN-BASE-COLLOCATIONS-60 — colocaciones originales en 30 idiomas

**Fecha:** 2026-12-02  
**Rama:** `main`  
**Archivo:** `data/own-language-packs/drafts/own-original-collocations-60-v0.1.0.jsonl`  
**Estado:** borradores originales asistidos por IA (`candidate`), fuera de paquetes activos.

## Contenido incorporado

Se añadieron **60 oraciones y anotaciones originales**, dos por cada uno de los 30 idiomas base:

| Tipo de colocación | Registros | Cobertura |
|---|---:|---:|
| Verbo–objeto: plegar un mapa | 30 | 30/30 |
| Adjetivo–sustantivo: niebla densa | 30 | 30/30 |
| **Total** | **60** | **30/30 idiomas** |

Cada oración se redactó directamente en la lengua objetivo. No se tradujo una frase pivote en serie ni se copió contenido de corpus o terceros. Los marcos semánticos comunes facilitan la comparación, pero las formas superficiales y el orden de los componentes se expresan según cada lengua.

## Anotación

Cada registro contiene el idioma/tag, nombre, escritura ISO 15924, dirección, ID, familia, tipo de colocación, oración completa, dos componentes con offsets UTF-16, orden superficial, procedencia y estados de revisión.

- **Verbo–objeto:** se marcan por separado el verbo de plegar/doblar y el nombre que designa el mapa. La anotación conserva el orden observado, incluso cuando el objeto precede al verbo o la expresión verbal tiene más de una palabra.
- **Adjetivo–sustantivo:** se marcan el modificador que expresa densidad y el nombre de niebla. El orden puede ser adjetivo–nombre o nombre–adjetivo según la construcción.

La etiqueta *colocación candidata* describe la combinación elegida para revisión. No afirma que su frecuencia, preferencia regional o estatus fraseológico hayan sido medidos.

## Verificación reproducible

- Verificador: `scripts/verify-own-collocations-60.mjs`
- Pruebas: `tests/own-collocations-60.test.mjs`
- Comando: `npm run verify:collocations`
- Filas JSONL: 60
- IDs únicos: 60
- Oraciones únicas: 60
- Cobertura: 30/30 idiomas, dos clases por idioma
- Integridad: componentes y oración completa comprobados mediante offsets UTF-16
- Regresiones: cobertura, escritura/dirección, orden de componentes, procedencia, estados y corrupción deliberada

## Límites

Estos datos son borradores originales asistidos por IA, no corpus humano/empírico, no gold, no evidencia de frecuencia y no recursos aprobados o integrados. La revisión por hablantes competentes debe confirmar elección léxica, naturalidad, régimen, colocabilidad, orden, variedad local y alternativas preferidas. Derechos y privacidad siguen pendientes.

El lote suma únicamente CONTENIDO-30. No cambia DATA-30, G-DATA-30, RUNTIME-30 ni COMPRENSIÓN-30. No modificar Carpetas 2 o 3.

## Prevalidación de construcción

La generación comprueba 60 registros, cobertura 30/30, 60 IDs y oraciones únicas y todos los spans UTF-16 calculados sobre la oración literal. La verificación de recuperación desde `main`, así como la ejecución Node.js, type-check, build, suite completa y CI, se documentarán después de comprobar sus resultados reales.


## Resultado de lectura de vuelta desde main — 2026-12-02

Se recuperó nuevamente el archivo publicado y se comprobó su estructura: **60 filas JSONL, 30/30 idiomas, 30 colocaciones verbo–objeto, 30 colocaciones adjetivo–sustantivo, 60 IDs únicos, 60 oraciones únicas y cero errores detectados en los spans, orden superficial, metadatos, procedencia o estados**. Se confirmó que el verificador, los diez casos de prueba y el comando `verify:collocations` están publicados; el README, índice, mandato y orden maestra incluyen la ruta del lote.

Esta lectura de vuelta y la auditoría estructural realizada sobre el contenido recuperado no equivalen a ejecutar Node.js, type-check, build, la suite completa ni GitHub Actions. **CI de DATA-68 queda pendiente de resultado observable**. La calidad lingüística y la preferencia de cada colocación también requieren revisión competente; la anotación no es evidencia de frecuencia.
