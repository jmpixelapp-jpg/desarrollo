# LitBank — muestra externa licenciada para DATA-30 y COMPRENSIÓN-30

## Procedencia y licencia

- Dataset: LitBank, repositorio oficial https://github.com/dbamman/litbank
- Revisión fijada: `3e50db0ffc033d7ccbb94f4d88f6b99210328ed8`
- Licencia declarada de anotaciones/dataset: Creative Commons Attribution 4.0 International (CC BY 4.0): https://creativecommons.org/licenses/by/4.0/
- Atribución: David Bamman, Sejal Popat, Sheng Shen, Matthew Sims, Jong Ho Park, Olivia Lewke y Anya Mansoor, *LitBank* (2019–2020), anotaciones literarias de entidades, acontecimientos, correferencia y atribución de citas.
- Obra: Lewis Carroll, *Alice's Adventures in Wonderland* (1865). El autor falleció en 1898. La regla general del art. 41 de la Lei 9.610/1998 de Brasil fija 70 años desde el 1 de enero siguiente al fallecimiento; el plazo patrimonial de la obra original terminó antes de esta incorporación. La revisión se limita a esta obra y a Brasil/EE. UU.; no se extiende a otras obras o ediciones.
- Fuente y archivos exactos: repositorio oficial LitBank, revisión fijada arriba.

## Archivos

- `alice/chapter-1.txt`: texto de muestra.
- `alice/coreference.ann`: menciones y correferencia.
- `alice/entities.ann`: entidades literarias.
- `alice/events.ann`: acontecimientos.
- `alice/quotations.ann`: citas y atribución de hablante.
- `manifest.json`: revisión, licencia, jurisdicción, rutas, hashes Git y conteos.

## Uso

- DATA-30 es propietario del almacenamiento y manifiesto de esta fuente externa.
- COMPRENSIÓN-30 consume esta muestra desde `3/scripts/evaluate-litbank-sample.mjs`.
- Uso previsto: evaluación y desarrollo de adaptadores para entidades, eventos, correferencia y diálogo; entrenamiento también permitido por CC BY 4.0 después de mapear etiquetas a contratos internos.
- Mantener atribución, enlace a licencia e indicación de cambios; no presentar como material creado por el proyecto.
- Separar esta fuente de los datos sintéticos propios y de datos humanos recopilados por el proyecto.
- Alcance: una muestra inglesa, no una validación multilingüe. El evaluador actual comprueba alineación de spans y atribución, no precisión predictiva de COMPRENSIÓN-30.
- No usar GLUCOSE CC BY-NC sin verificar primero compatibilidad no comercial.

## Referencias

- LitBank: https://github.com/dbamman/litbank
- Tatoeba no es parte de esta muestra; sus licencias se registran por separado.
- Lei 9.610/1998, art. 41: https://planalto.gov.br/ccivil_03/leis/l9610.htm
