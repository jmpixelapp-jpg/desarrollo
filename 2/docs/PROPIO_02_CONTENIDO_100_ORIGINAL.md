# PROPIO-02 — Regla de contenido 100 % original del proyecto

**Ámbito:** Motor Literario completo (áreas 1, 2 y 3).  
**Prioridad:** obligatoria, transversal y superior a las excepciones documentales anteriores.  
**Vigencia:** 2026-11-30.

## Regla innegociable

Todo contenido incorporado como activo del proyecto debe haber sido creado originalmente dentro del proyecto y ser de titularidad del proyecto. No se incorpora contenido de terceros bajo ninguna finalidad.

Quedan prohibidos, incluso como material temporal o de evaluación: corpus públicos o privados, datasets abiertos, obras de dominio público, manuscritos ajenos, scraping, textos descargados, traducciones de terceros, ejemplos copiados o adaptados, contenido licenciado, contenido cedido por terceros y encargos a autores externos. El permiso, la licencia o la cesión no convierten el contenido externo en contenido propio.

La regla comprende corpus literarios, diálogos, ejemplos, pruebas, fixtures, gold, anotaciones, léxicos, glosarios, taxonomías, reglas, tablas, demostraciones y material de entrenamiento/validación/test.

## Procedencia permitida

- DATA-10: únicamente `origin: project-created`.
- DATA-11: únicamente `origin: project-authored`.
- Recursos: `rightsHolderReference: project`.
- Documentos JSONL: `rightsBasis: author-owned`, `sourceOrigin: original`, `recordKind: single-language`.
- Las referencias `creatorReference`, `sourceReference`, `sourceId` y `sourceOwnerId` deben apuntar a registros internos de creación del proyecto.
- Cada original debe ser monolingüe en la variante declarada, creado específicamente dentro del proyecto y conservar historial/hash/fecha de creación.

## Material generado por IA

Un texto generado por IA puede ser material original creado para el proyecto solo si se registra con procedencia veraz como generado por IA, con su autoría y revisión reales. Nunca se marca como `human-authored`, nunca se atribuye a una persona que no lo escribió y nunca se presenta como observación empírica de escritura humana.

Los documentos sintéticos o generados pueden utilizarse para pruebas internas del software si permanecen etiquetados como sintéticos; no satisfacen la adquisición de corpus humanos ni suman cobertura gold de G-DATA-30/G-EXTRACT-30. Para acreditar datos empíricos se requieren documentos originales creados por autores internos humanos del proyecto y su evidencia real.

## Rechazo obligatorio

Área 2 rechaza `project-commissioned`, `direct-permission`, licencias externas y todo origen no propio. La aceptación técnica del archivo no sustituye la revisión de originalidad ni la titularidad. No se puede elevar el estado de un recurso para sortear estas reglas.

Área 1 actualmente tiene un CLI de staging cuyo esquema histórico acepta `project-commissioned`; debe alinearse en su propia carpeta antes de considerarse cerrada la aplicación transversal de PROPIO-02. Área 2 ya rechaza esa modalidad en los módulos DATA-10/DATA-11. Esta enmienda no modifica archivos de otras áreas.

## Efecto sobre la adquisición 30 idiomas

La prioridad no cambia: primero entrada/adquisición original en los 30 idiomas y sus variantes; después interpretación. No se llenan los huecos con corpus externos, traducciones, textos encargados ni datos ficticios. Un idioma sin originales internos recibidos sigue en cero. Los textos sintéticos no convierten la cobertura en empírica.
