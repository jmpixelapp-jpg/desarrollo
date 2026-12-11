# COMPRENSIÓN-30 — identidad de capítulos con numeración griega

**Fecha:** 2026-12-11  
**Área:** 3 — secuencias de corpus narrativo  
**Estado:** parser corregido; CI de Área 3 superada (3.068/3.068); gate de derechos y adquisición en ejecución en CI externa #500; entrenamiento y evaluación independiente pendientes.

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

Esta corrección mejora la identificación de secuencias para títulos griegos, pero no demuestra mejora neuronal. El manifiesto ampliado contiene Η Φόνισσα, capítulos Β y Γ, con pins exactos 1570/164922 y 1571/164920 y transcripción CC BY-SA 4.0; la obra subyacente se revisó como dominio público en Brasil. El paquete contiene ahora 41 páginas, 33 obras y 30 idiomas. Tres obras aportan secuencias de varios capítulos (profundidades 4, 4 y 3). La CI #500 ha pasado build y gate de derechos y continúa con la adquisición privada. Todavía no hay checkpoint entrenado con esta ampliación.

La suite completa de Área 3 aprobó 3.068 pruebas. Además, se corrigió el muestreo de contexto de entrenamiento para distribuir la ventana entre capítulos anteriores y no descartar por completo la historia antigua. La validación de comprensión sigue requiriendo entrenamiento real y evaluación independiente comparable; no se declara mejora de memoria ni de coherencia por estas correcciones.
