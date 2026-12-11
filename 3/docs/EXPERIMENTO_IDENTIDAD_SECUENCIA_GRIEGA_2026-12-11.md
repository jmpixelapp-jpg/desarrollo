# COMPRENSIÓN-30 — identidad de capítulos con numeración griega

**Fecha:** 2026-12-11  
**Área:** 3 — secuencias de corpus narrativo  
**Estado:** corrección implementada en rama experimental; CI, integración y entrenamiento pendientes.

## Hallazgo

El manifiesto de Wikisource contiene el título griego «Η Φόνισσα, Κεφάλαιο Α (1903)». El parser de secuencias reconocía el marcador «Κεφάλαιο», pero solo aceptaba números romanos latinos o dígitos árabes. Por ello, los numerales griegos se interpretaban como parte del título completo y no como un índice de capítulo.

Esto puede dividir una misma obra en workId diferentes cuando se incorporan capítulos griegos sucesivos, impidiendo que la construcción de contexto recupere el capítulo anterior.

## Corrección

- Se añade conversión de numerales griegos aditivos (Α=1, Β=2, ΙΑ=11, ΙΒ=12, etc.).
- Se eliminan marcas diacríticas antes de interpretar el numeral.
- Se conserva la identidad de obra mediante idioma base, autor y título sin marcador de capítulo.
- No se descarga, copia ni añade texto externo; el cambio solo procesa metadatos de título y secuencia.

## Regresiones

El test wikisource-greek-chapter-sequence.test.mjs comprueba que:
1. Κεφάλαιο Α y Κεφάλαιο Β se agrupan en el mismo workId con índices 1 y 2.
2. ΙΑ e ΙΒ se interpretan como 11 y 12.

## Límite de la evidencia

Esta corrección mejora la identificación de secuencias para títulos griegos, pero no demuestra mejora neuronal. El manifiesto actual contiene un único capítulo griego; para entrenar memoria con evidencia griega se necesitan capítulos adicionales del mismo trabajo, con revisión de derechos y pins exactos. El paquete multilingüe actual tiene 35 páginas y 33 obras, por lo que solo dos obras aportan más de un capítulo.

La validación de comprensión sigue requiriendo entrenamiento y evaluación comparables; no se declara mejora de memoria ni de coherencia por esta corrección de metadatos.
