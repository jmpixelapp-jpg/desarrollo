# Perfil de escrituras a nivel de libro canónico

**Capacidad:** LNG-009  
**Módulo:** \`src/canonical-book-script-profile.ts\`  
**API pública:** \`profileCanonicalBookScripts\`  
**Estado:** VALIDADA como agregador técnico de escrituras por libro canónico en CI integrada #46497860157; detección de idioma y corpus multilingüe siguen pendientes.

## 1. Objetivo

Extender LNG-008 al libro completo. La operación recibe un \`CanonicalBookModel\` y los \`CanonicalTextDocumentModel\` que referencia, en el orden editorial declarado por el libro. Ejecuta el perfil de cada documento canónico y consolida las escrituras y direcciones observadas.

No vuelve a abrir ni extraer archivos. Puede consumir directamente las formas de importación ya existentes:
- EPUB: \`{ book, documents }\`, donde cada elemento del spine lineal tiene su modelo de documento;
- DOCX: \`{ book, document }\`;
- PDF digital: \`{ book, document }\`;
- libros compuestos: \`{ book, documents }\`.

La entrada \`documents[]\` puede llegar en cualquier orden; el perfil siempre sigue \`book.structure.readingOrder\`. Para DOCX/PDF se admite también la propiedad singular \`document\`.

## 2. Correspondencia y procedencia

Antes de analizar texto se valida:
- versión, contrato, identidad, estado y métricas del libro;
- raíz \`book\`, árbol, padres/hijos, jerarquía permitida y ausencia de ciclos/nodos huérfanos;
- array de nodos en preorden y orden editorial de documentos;
- IDs documentales únicos y coincidencia exacta entre referencias del libro y documentos entregados;
- proyecto, ID, revisión, raíz documental, versión de esquema, estado, formato de texto canónico, bytes y unidades UTF-16.

Cada resultado documental conserva el ID del nodo hoja del libro, título, ID/revisión del documento y perfil LNG-008. El texto analizado sigue siendo el slice literal de cada modelo canónico; no se reconstruye ni normaliza.

## 3. Límites globales

Los presupuestos son compartidos por todo el libro y no se reinician por documento.

| Límite | Predeterminado | Máximo |
|---|---:|---:|
| Documentos perfilados | 2.000 | 100.000 |
| Bloques terminales examinados | 25.000 | 100.000 |
| Texto realmente perfilado | 64 Mi unidades UTF-16 | 100 Mi unidades UTF-16 |
| Nodos de libro aceptados | — | 500.001 |
| Detalles de documentos omitidos | — | 10.000 |

Se hereda de LNG-008 el límite de 256 Ki unidades UTF-16 por bloque. Un documento que rebasa el presupuesto de documentos se omite completo; los límites de bloques/texto pueden producir omisiones dentro del perfil del documento. Toda omisión tiene razón explícita y hace que el resultado sea parcial.

## 4. Agregación y estados

El resultado entrega por separado:
- documentos totales, perfilados, omitidos y parcialmente perfilados;
- conteos de bloques y unidades UTF-16 realmente perfiladas u omitidas;
- unidades fuente no cubiertas por modelos documentales parciales;
- sumas de letras por script y letras no clasificadas;
- flujo direccional observado, primera dirección fuerte y alcance de esa primera señal;
- documentos con letras, sin letras y con cobertura insuficiente para decidirlo.

\`sourcePartialDocuments\` corresponde al estado que ya tenían los modelos documentales al componer el libro. \`profilePartialDocuments\` cuenta perfiles documentales parciales por estructura o por presupuesto; no deben sumarse sin tener en cuenta que pueden referirse al mismo documento.

\`firstStrongScope\` distingue \`complete-book\` de \`observed-documents-only\`. Si hay documentos o bloques omitidos, la primera dirección encontrada no se presenta como la primera de todo el libro.

El idioma siempre permanece \`und\`. Identificar Latín, Árabe, Han o una mezcla de escrituras no decide si el contenido es español, portugués, árabe, urdu, persa, chino, japonés ni ninguna variante.

### Promoción controlada a parcial en adaptadores

El adaptador PDF puede marcar el `CanonicalBookModel.documentRef` como parcial cuando la extracción general tiene advertencias aunque el snapshot `document` adjunto conserve estado completo. El agregador admite esa única dirección de discrepancia solo si el resultado exterior del adaptador también declara `status: "partial"`. No permite la promoción inversa ni acepta un documento de otro proyecto, revisión, raíz, formato o longitud. Se añadió una regresión positiva y otra negativa para mantener acotada esta excepción.

## 5. Alcance por formato

La operación puede consumir los modelos canónicos que entregan los adaptadores EPUB, DOCX y PDF digital. La etiqueta \`canonicalTextFormat\` describe el snapshot textual derivado (TXT/Markdown), no el formato original del contenedor.

Los mapas página/coordenadas, referencias XML/HTML, saltos de página, TOC y metadatos específicos continúan en los resultados originales de cada adaptador. LNG-009 no los elimina ni los sustituye y todavía no produce perfiles por página, región o palabra. Los PDF escaneados y OCR no se consideran cubiertos por el hecho de aceptar el perfil de un libro canónico.

## 6. Pruebas

\`tests/canonical-book-script-profile.test.mjs\` define 27 escenarios:
- orden editorial independiente del orden del array de entrada;
- agregación de Latín, Árabe, Han e Hiragana entre documentos;
- compatibilidad con entradas plurales EPUB y singulares DOCX/PDF;
- jerarquía de capítulos, títulos e IDs de nodo;
- presupuestos globales de documentos, bloques y texto;
- documentos/modelos parciales, caracteres no clasificados y bloques sin letras;
- alcance de primera dirección cuando hay omisiones;
- revisión, proyecto, raíz, integridad, jerarquía y referencias documentales corruptas;
- límites, inmutabilidad, determinismo y texto Unicode malformado.

**Ejecución:** 27/27 escenarios aprobados en CI integrada #46497860157, incluidos dentro de Área 1 611/611. Type-check/build 1/2/3 y las suites completas 1/2/3 también aprobaron en el mismo snapshot.

## 7. Pendientes

- Mantener el contrato del perfil por libro estable; la compilación y suite integradas se encuentran validadas por CI #46497860157.
- Añadir cobertura por página/bloque espacial cuando los adaptadores expongan contratos de evidencia compatibles.
- Integrar OCR local y separar texto OCR de texto digital.
- Completar detección independiente de idioma/variante/mezcla y abstención (LANG-02).
- Crear corpus legales y validación real por idioma, variante, formato y operación para los 30 idiomas.
- Configurar CI para dispararse por cambios en \`1/**\`; la propuesta está en \`docs/PROPUESTA_CI_AREA_1.md\`.


El agregado distingue una mezcla de escritura reconocida y letras no clasificadas (`mixed-script`) de una falta de cobertura (`coverage-incomplete`). La dirección se conserva como `partially-determined`; la incertidumbre de script no se convierte en idioma. La suite LNG-009 alcanza 27 escenarios y todos se ejecutaron/aprobaron en CI #46497860157.


## 8. Validación CI — LNG-009

CI [Cross-area contract integration #46497860157](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46497860157), snapshot a0b599141c5cabd15c2db1b3c17ce29f6009280c, terminó SUCCESS. Type-check/build 1/2/3 aprobados; Área 1 611/611, Área 2 546/546, Área 3 989/989 e integración real 21/21. Los 27 nombres de escenario de esta suite aparecen en los logs del run, todos aprobados.

**Cierre:** LNG-009 VALIDADA como agregador de perfiles de escritura por documento/orden editorial, presupuestos globales, correspondencia de identidades/revisiones, parcialidad y cobertura. No produce perfiles espaciales/página ni OCR y no valida detección de idioma ni los 30 idiomas/870 pares.
