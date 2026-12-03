# DATA-136 — adquisición de notas originales de archivo comunitario en 30 idiomas

**Fecha:** 3 de diciembre de 2026  
**Alcance:** un escrito original por idioma base, 30 documentos en total.  
**Estado:** conjunto creado; adquisición integral verificada por el comando y la prueba del módulo.

## Contenido y procedencia

- 30 documentos JSONL, cada uno con tres párrafos y al menos 150 puntos de código.
- Cada documento se compuso directamente para uno de los 30 idiomas base; el lote no añade tags regionales.
- Los textos son originales asistidos por IA, no humanos revisados, no gold y no traducciones de una semilla común.
- Se validan IDs, unicidad textual interna, idioma, tag base, escritura, dirección y campos de procedencia.

## Preparación y adquisición

El comando `npm --prefix 2 run prepare:original-community-archive-restoration-notes-30` ejecuta los 30 textos por `acquireSourceText()` y requiere que el procesamiento y la evidencia ortográfica cubran el texto completo, sin discordancia de escritura o dirección.

El informe agrega puntos de código, grafemas, unidades, tramos no resueltos y estado ortográfico por idioma, pero no publica texto, superficies ni IDs documentales.

## Separación de cobertura y límites

DATA-136 es un suplemento separado; no modifica los 1.940 escritos del núcleo DATA-30 ni se suma a sus 97 tags regionales. Aporta 30 textos base adicionales al inventario de escritos propios, sin cambiar G-DATA-30/G-EXTRACT-30 ni habilitar COMPRENSIÓN-30. No certifica naturalidad, gramática ni autoría humana.

Prueba: `tests/original-community-archive-restoration-notes-30.test.mjs`.
