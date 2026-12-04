# LitBank — muestra de evaluación narrativa en inglés

**Uso autorizado:** evaluación y desarrollo de adaptadores de COMPRENSIÓN-30. No presentar esta muestra como cobertura multilingüe ni como datos humanos recopilados por nuestro proyecto.

## Procedencia y licencia

- Dataset: **LitBank**, repositorio oficial https://github.com/dbamman/litbank
- Revisión fijada: `3e50db0ffc033d7ccbb94f4d88f6b99210328ed8` (2021-07-06)
- Licencia declarada por LitBank: **Creative Commons Attribution 4.0 International (CC BY 4.0)** — https://creativecommons.org/licenses/by/4.0/
- Atribución: David Bamman, Sejal Popat, Sheng Shen, Matthew Sims, Jong Ho Park, Olivia Lewke y Anya Mansoor, *LitBank* (2019–2020), conjunto de anotaciones literarias para entidades, acontecimientos, correferencia y atribución de citas.
- Obra subyacente: Lewis Carroll, *Alice's Adventures in Wonderland* (1865). El autor falleció en 1898. Para Brasil, la regla general del art. 41 de la Lei 9.610/1998 establece 70 años contados desde el 1 de enero del año siguiente al fallecimiento; el plazo patrimonial terminó antes de esta incorporación. La comprobación de dominio público se limita a esta obra y a esta jurisdicción; no se extiende automáticamente a otros títulos ni ediciones.
- Fuente de los archivos: rutas originales indicadas abajo, dentro del repositorio oficial y en la revisión fijada arriba.

## Archivos incorporados

| Archivo local | Fuente LitBank | Capa |
|---|---|---|
| `chapter-1.txt` | `coref/brat/11_alices_adventures_in_wonderland_brat.txt` | Texto de muestra |
| `coreference.ann` | `coref/brat/11_alices_adventures_in_wonderland_brat.ann` | Menciones y correferencia |
| `entities.ann` | `entities/brat/11_alices_adventures_in_wonderland_brat.ann` | Entidades literarias |
| `events.ann` | `events/brat/11_alices_adventures_in_wonderland_brat.ann` | Acontecimientos |
| `quotations.ann` | `quotations/tsv/11_alices_adventures_in_wonderland_brat.ann` | Citas y atribución de hablante |

## Restricciones y uso

- Conservar esta atribución y el enlace a CC BY 4.0 cuando se copie o redistribuya el material.
- Cualquier adaptación o redistribución debe respetar CC BY 4.0 e indicar cambios.
- Mantener separados los datos externos licenciados, los escritos sintéticos propios y cualquier futura muestra humana.
- La muestra es **solo inglés** y representa un extracto; no respalda afirmaciones de 30 idiomas.
- La anotación es una referencia gold externa para evaluar importación, detección de entidades/eventos, correferencia y atribución de diálogo. No se deben equiparar automáticamente sus etiquetas con todas las taxonomías internas.
- Este commit incorpora un extracto de prueba; la evaluación de calidad de COMPRENSIÓN-30 requiere adaptar explícitamente las anotaciones al contrato del analizador y reportar métricas por tarea. No afirmar que el motor ya supera el gold solo por almacenar estos archivos.

## Fuentes normativas

- Licencia LitBank: https://github.com/dbamman/litbank
- Texto legal brasileño, Lei 9.610/1998, art. 41: https://planalto.gov.br/ccivil_03/leis/l9610.htm
