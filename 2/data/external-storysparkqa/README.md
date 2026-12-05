# StorySparkQA — muestra de comprensión narrativa y conocimiento contextual

## Fuente, autores y licencia

- Dataset: StorySparkQA, paper *A Dataset for Narrative Comprehension with External Commonsense Knowledge for Children Education*, EMNLP 2024.
- Repositorio: https://github.com/neuhai/StorySparkQA
- Revisión fijada: `ad161e9cd2ecc1a926adc144ce39a5416996aea9`
- Autores del dataset: Jiaju Chen, Yuxuan Lu, Shao Zhang, Bingsheng Yao, Yuanzhe Dong, Ying Xu, Yunyao Li, Qianwen Wang, Dakuo Wang y Yuling Sun.
- Licencia del material StorySparkQA: MIT, copyright 2024 Jiaju Chen. Se conserva el archivo `LICENSE` completo.
- El README del proyecto describe StorySparkQA como 5.868 pares pregunta-respuesta expertos, basados en FairytaleQA, y afirma que los textos fuente proceden de 278 cuentos de Project Gutenberg. Esta carpeta contiene solo una muestra, no el dataset completo.

## Obra subyacente de esta muestra

- Historia: *The Tale of Peter Rabbit*.
- Autora: Beatrix Potter (1866–1943).
- Primera publicación: 1902.
- Fuente textual de referencia: Project Gutenberg, eBook #14304, https://www.gutenberg.org/ebooks/14304.
- Project Gutenberg identifica la obra y a su autora y la marca como dominio público en EE. UU.
- Revisión de Brasil: Lei 9.610/1998, art. 41, plazo de 70 años desde el 1 de enero del año siguiente al fallecimiento. Para la autora fallecida en 1943, el plazo patrimonial terminó el 31-12-2013; la obra original está en dominio público en Brasil desde 01-01-2014.
- Esta revisión se limita a la obra original en inglés y a Brasil/EE. UU.; no se extiende a ilustraciones, otras ediciones, traducciones ni otras obras de la autora.

## Contenido importado

- Archivo: `peter-rabbit.csv`.
- 19 pares QA, 9 secciones narrativas, 19 conceptos únicos y 5 tipos de relación.
- Campos: sección y texto, índice de palabra/concepto, concepto fuente, relación, concepto externo, pregunta y respuesta.
- Las preguntas y respuestas conectan conceptos presentes en la historia con conocimiento cotidiano externo, lo que permite estudiar comprensión contextual más allá de la extracción de entidades.
- La muestra conserva los textos de sección incluidos en la fuente; no se importaron imágenes ni audio.

## Uso autorizado y límites

- Uso permitido para entrenamiento y evaluación conforme a la licencia MIT de StorySparkQA y al estado de dominio público de la obra original en las jurisdicciones revisadas.
- Mantener el aviso MIT y la atribución a los autores de StorySparkQA.
- Separar las anotaciones expertas de los datos sintéticos propios y de datos humanos recopilados por el proyecto.
- Los 19 pares son anotaciones de terceros descritas por sus autores como elaboradas por expertos; aún requieren revisión/adjudicación independiente antes de declararse gold interno.
- El evaluador de COMPRENSIÓN-30 debe medir respuestas, cobertura de evidencia y uso de conocimiento externo; la mera importación de los pares no demuestra rendimiento del modelo.
- No usar el resto de FairytaleQA ni otras obras de StorySparkQA sin revisión de derechos por obra/edición y por jurisdicción.
