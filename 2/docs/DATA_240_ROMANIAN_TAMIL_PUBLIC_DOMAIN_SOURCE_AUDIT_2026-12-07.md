# DATA-240 — Fuentes candidatas PD para rumano y tamil

Fecha: 2026-12-07  
Rama: `work/data30-coverage-audit-main-20261207`

## Rumano (ro): ELTeC-rom

Repositorio oficial: https://github.com/COST-ELTeC/ELTeC-rom  
Versión documentada: v0.9.0, abril de 2021  
DOI: https://doi.org/10.5281/zenodo.4662599

El README de ELTeC-rom declara que todos los textos incluidos son de dominio público y que el marcado textual/TEI se distribuye bajo CC BY 4.0. La colección contiene novelas rumanas publicadas entre el siglo XIX y comienzos del XX; el repositorio contiene 100 XML TEI en el árbol actual y una tabla TSV de metadatos con autor, título, año de primera edición, idioma y recuento de palabras. La versión descrita en el README v0.9.0 indica 95 novelas; el número real debe calcularse desde el manifiesto fijado al commit, no asumir que todas las entradas son elegibles.

Ejemplo inspeccionado: `level1/ROM001.xml`
- idioma TEI: `ro`;
- primera edición: 1894;
- contiene metadatos TEI, fuente bibliográfica y cuerpo narrativo;
- el XML declara CC BY 4.0 para el marcado;
- el README declara el texto subyacente PD.

**Regla de admisión:** extraer solo el contenido textual PD, conservar atribución y metadatos de ELTeC, registrar por separado `rightsBasis: "public-domain"` y `collectionLicense: "CC-BY-4.0"`. No eliminar la atribución ni presentar el marcado TEI como PD. Fijar el commit y los hashes de cada XML. Excluir entradas cuya evidencia de dominio público no pueda comprobarse.

Uso DATA-30 previsto:
- fuente narrativa real para `generation` con continuación de párrafos, etiquetada como supervisión `machine-derived`/weak continuation, no gold;
- contexto y comprensión solo si se generan tareas separadas con evidencia y etiquetas explícitas; no etiquetar automáticamente los párrafos como respuestas semánticas;
- no usarla para variantes regionales rumanas sin evidencia de cada tag.

## Tamil (ta): Project Madurai

Fuentes oficiales:
- https://www.projectmadurai.org/
- https://www.projectmadurai.org/faq.html
- https://www.projectmadurai.org/full_index.html
- https://www.projectmadurai.org/pm_etexts/utf8/pmuni0002.html

Project Madurai publica ediciones electrónicas de clásicos tamiles. Su FAQ afirma que las obras son de dominio público o cuentan con consentimiento de los titulares; la portada del sitio permite descargar y leer los etextos, y las páginas de cada obra conservan encabezado, créditos y fuente. Los términos permiten redistribución gratuita del archivo siempre que se conserve intacta la página de encabezado; la FAQ de preparación de nuevos textos pide aprobación de coordinadores para nuevas contribuciones.

Ejemplo inspeccionado: `pmuni0002.html` (obras de Auvaiyar), Unicode Tamil. La página incluye créditos de preparación y corrección, identifica el formato Unicode y conserva la atribución a Project Madurai.

**Regla de admisión:** incluir únicamente obras que sean verificablemente de dominio público, no obras incorporadas por consentimiento privado; conservar el encabezado y los créditos de cada archivo; registrar título, autor, URL exacta, fecha/edición, checksum y evidencia de PD por obra. No republicar un corpus derivado sin respetar las condiciones de atribución/encabezado y, cuando corresponda, contactar a los coordinadores. Los archivos Unicode se prefieren a TSCII; convertir solo con decodificación verificada.

Uso DATA-30 previsto:
- textos clásicos tamiles para aprendizaje de escritura, segmentación, morfología y continuación;
- el estilo clásico no debe confundirse con tamil contemporáneo;
- no asignar tags regionales (p. ej., ta-IN) solo por idioma o procedencia geográfica.

## Estado de admisión y próximos pasos

| Idioma | Fuente candidata | Evidencia | Estado |
|---|---|---|---|
| ro | ELTeC-rom | README PD + metadatos/TEI y release versionada | Candidata; falta pin final de commit, checksum y revisión de cada XML |
| ta | Project Madurai | FAQ PD/consent + encabezado/atribución por obra | Candidata; falta inventario y validación PD individual de cada obra |

Con estas fuentes se identifican candidatos concretos para los dos idiomas que no aparecían en MOT v1.11. Esto no equivale a cobertura obtenida: ambos siguen pendientes hasta que los archivos se descarguen, validen y transformen.

## Próximos pasos técnicos

- [ ] Crear adaptador ELTeC-rom que lea TEI, extraiga párrafos y preserve metadatos.
- [ ] Crear adaptador Project Madurai que admita solo HTML Unicode con evidencia PD por obra y preserve encabezados.
- [ ] Calcular SHA-256 de cada archivo descargado y de cada texto extraído.
- [ ] Hacer split por documento, nunca por párrafo, para impedir fuga entre train/dev/test.
- [ ] Generar únicamente objetivos de continuación weakly-supervised; no inventar gold labels.
- [ ] Incorporar los registros admitidos al dataset multitarea y medir su aporte real a cada tarea.
