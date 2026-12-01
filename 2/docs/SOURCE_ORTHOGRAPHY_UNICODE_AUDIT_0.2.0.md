# Auditoría de coherencia de muestras ortográficas — 0.2.0

**Área:** 2 — adquisición de señales observables  
**ID relacionado:** DATA-13.1 (extensión de DATA-13)  
**Módulo:** `src/source-orthography-unicode-jsonl-ingestion.ts`  
**Versión del paquete:** 0.12.47  
**Fecha:** 2026-12-01

## Objetivo

La recepción estructural anterior comprobaba que cada paquete incluyera seis etiquetas de muestra y que la lista declarada de puntos de código coincidiera exactamente con el texto. No comprobaba que la etiqueta `mixed-script-sample` tuviera dos escrituras de letras distintas. La auditoría añade esa comprobación como diagnóstico, sin cambiar el texto ni modificar el estado de revisión.

## Comportamiento

- Recorre únicamente la muestra `mixed-script-sample`.
- Detecta escrituras mediante un subconjunto explícito de rangos internos para Latn, Grek, Cyrl, Hebr, Arab, Deva, Beng, Taml, Thai, Hani, Hira, Kana y Hang.
- Excluye de la señal de escritura los candidatos locales de marcas combinantes, dígitos, puntuación y espacios.
- Devuelve `signal-present` cuando reconoce al menos dos escrituras de letras; devuelve `warning` si reconoce menos de dos.
- Devuelve solo estado, etiquetas de escritura reconocidas, recuento, código de advertencia y alcance del clasificador. No devuelve texto, IDs de muestra, notas ni secuencias U+.
- No rechaza el recurso ni lo convierte en aprobado. El estado permanece `pending-review`, la revisión del recurso y de las muestras sigue pendiente, y `gateEffect` permanece `none`.

## Hallazgo en el snapshot auditado

La prueba viva de los 30 paquetes observa una advertencia en 16 idiomas: `cs, da, de, en, es, fr, id, it, nl, no, pl, pt, ro, sv, tr, vi`. En esos recursos la muestra rotulada como mezcla no presenta dos escrituras de letras reconocibles; la secuencia latina junto con números ASCII no cuenta como segunda escritura.

Los otros 14 recursos presentan al menos dos escrituras reconocibles en esa muestra. Este resultado solo describe la señal mínima identificable por el clasificador limitado; no certifica su corrección lingüística, representación, adecuación dialectal ni cobertura de Unicode.

## Seguridad y propiedad

El clasificador, sus rangos, las reglas de diagnóstico y las pruebas son código y especificaciones originales del proyecto. No se usan paquetes, servicios, diccionarios, corpora ni datos de terceros. Las muestras fuente permanecen en el área propietaria de sus archivos; esta auditoría de Área 2 solo lee el recurso durante el intake y conserva diagnósticos sin contenido.

## Validación requerida y límites

- Typecheck, build y suite de Área 2 deben ejecutarse en CI sobre el commit final.
- La prueba viva comprueba los 30 paquetes y el conjunto esperado de 16 advertencias para el snapshot actual.
- Los rangos no constituyen una implementación completa del Unicode Character Database, no reconocen todos los scripts ni resuelven variantes.
- El hallazgo no se usa para cambiar `G-DATA-30` ni `G-EXTRACT-30`. Ambas puertas permanecen cerradas hasta disponer de recursos y corpus propios revisados por variante y métricas de extracción reales.

## Resultado CI del paquete 0.12.47

Validado en commit `dc5d1c658b6cde326ea87e7ea3055e0a7c167ac5`:
- typecheck/build de Área 2: correcto.
- suite Área 2: **821/821**, 0 fallidas.
- integración real 2→3: **15/15**; integración cruzada 1→2→3: **21/21**.
- workflows globales no verdes por fallos ajenos en suites de Área 1 y Área 3.

Esta validación no aprueba las muestras. Las 16 advertencias siguen pendientes de revisión/corrección autorizada en el área propietaria de los recursos. G-DATA-30 y G-EXTRACT-30 no cambian.
