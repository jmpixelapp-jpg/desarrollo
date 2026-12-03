# OBS-MIX-01 — observación de mezcla de escrituras por unidad ortográfica

**Fecha:** 2026-12-03  
**Área:** 2 — adquisición de señales de texto  
**Implementación:** `src/source-surface-observations.ts`  
**Pruebas:** `tests/source-surface-observations.test.mjs`  
**Versión del observador:** 0.7.2

## Objetivo

La observación previa señalaba escrituras mezcladas a escala del documento. Esta ampliación conserva además la localización exacta de cada unidad ortográfica que contiene letras de más de una escritura reconocida por las tablas internas.

## Salida nueva

`SourceSurfaceObservationResult.mixedScriptUnits` contiene, para cada unidad detectada:

- ordinal y tipo de unidad de origen;
- offsets UTF-16 absolutos inclusivo/exclusivo y fragmento literal;
- escrituras distintas en orden de aparición;
- cantidad de puntos de código letra por escritura;
- cantidad de transiciones entre escrituras dentro de la unidad.

La implementación usa las observaciones de puntos de código y las unidades que ya genera el propio recorrido de adquisición. No hace una segunda lectura de texto, no normaliza ni translitera y no cambia ningún span original. La complejidad del cruce es lineal respecto de las observaciones y unidades ya producidas.

## Criterio de detección

Solo cuentan letras con una escritura reconocida por las tablas internas actuales: Latin, Greek, Cyrillic, Han, Hiragana, Katakana, Hangul, Arabic, Hebrew, Devanagari, Bengali, Thai y Tamil. Se excluyen espacios, puntuación, números, símbolos, controles y marcas heredadas para que una vocal diacrítica no cree por sí sola una segunda escritura.

Una unidad se emite cuando contiene dos o más escrituras distintas. Los tokens separados por espacios o puntuación no se fusionan: un documento puede ser mixto sin contener una unidad individual mixta.

## Interpretación y límites

- La salida es una **señal de adquisición**, no un diagnóstico de error, préstamo, transliteración, cambio de idioma, suplantación ni intención.
- El uso ordinario de varias escrituras en japonés (por ejemplo, Han + Hiragana/Katakana) también puede generar una observación. El consumidor debe conservar las etiquetas y no tratarla automáticamente como anomalía.
- Las tablas de escritura son parciales. Los caracteres clasificados como `common`, `inherited` u `other` no se adjudican a una escritura desconocida.
- La detección hereda el presupuesto y la parcialidad del observador/unidades; no convierte una cola no procesada en una ausencia.
- No se cambia RUNTIME-30, G-DATA-30, G-EXTRACT-30 ni el estado de interpretación. Las pruebas técnicas no constituyen corpus humano, gold ni revisión lingüística.

## Regresiones añadidas

1. Una unidad con emoji/puntuación previos, una letra latina con marca combinante y una letra Han conserva exactamente el span UTF-16 de la unidad mixta; la marca heredada no se contabiliza como otra escritura.
2. Un texto árabe y otro latino separados por un espacio mantiene el estado global de documento mixto, pero no fabrica una unidad mixta.

