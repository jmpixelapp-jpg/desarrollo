# DATA-30 — candidatos de narrativa brasileña para revisión de derechos (2026-12-07)

## Alcance y estado

Este documento registra **candidatos de investigación**, no aprobaciones legales ni adquisiciones. No se descargaron ni copiaron textos, no se generó JSONL y no se ejecutó entrenamiento con estas obras. Ningún candidato entra al paquete privado hasta que exista un registro `BRAZIL-PD-REVIEWS.json` aprobado para la ruta exacta y para cada capa exigida por el validador de DATA-30.

La regla general brasileña para derechos patrimoniales es vida del autor + 70 años, contados desde el 1 de enero del año siguiente al fallecimiento (Lei 9.610/1998, art. 41). Los derechos morales permanecen inalienables e irrenunciables; deben preservarse autoría e integridad. La regla no sustituye el examen de edición, traducción, transcripción, compilación ni anotaciones.

Fuente legal primaria:
- https://www.planalto.gov.br/ccivil_03/leis/l9610.htm
- https://www.gov.br/cultura/pt-br/assuntos/direitos-autorais/perguntas-frequentes/perguntas-frequentes

## Candidatos prioritarios

| Obra | Evidencia primaria localizada | Evaluación preliminar | Acción permitida ahora |
|---|---|---|---|
| *A Moreninha* — Joaquim Manuel de Macedo | Biblioteca Brasiliana Guita e José Mindlin/USP: primera edición, Typographia Franceza, Rio de Janeiro, 1844; ficha declara dominio público y ofrece PDF. Autor: 1820–1882. https://digital.bbm.usp.br/handle/bbm/4000 | La obra subyacente es candidata a dominio público en Brasil. **El archivo digital de USP no está aprobado para nuestro uso comercial**: las orientaciones del propio acervo limitan el uso de la copia a fines no comerciales y prohíben la republicación en internet sin autorización. La ficha PD no anula esas condiciones de acceso/reutilización. | No descargar ni entrenar desde el PDF USP. Buscar un facsímil independiente con permisos compatibles o solicitar autorización escrita. |
| *O Cortiço* — Aluísio Azevedo | Biblioteca Brasiliana Guita e José Mindlin/USP: edición B. L. Garnier, Rio de Janeiro, 1890; ficha declara dominio público y ofrece PDF. Autor: 1857–1913. https://digital.bbm.usp.br/handle/bbm/4817 | La obra subyacente es candidata a dominio público en Brasil. **El archivo digital de USP no está aprobado para nuestro uso comercial**: las orientaciones del acervo limitan el uso de la copia a fines no comerciales y prohíben republicarla en internet sin autorización. | No descargar ni entrenar desde el PDF USP. Buscar un facsímil independiente con permisos compatibles o solicitar autorización escrita. |
| *Dom Casmurro* — Machado de Assis | Biblioteca Brasiliana/USP identifica el ejemplar de 1899 y declara la obra PD: https://digital.bbm.usp.br/handle/bbm/4828. Wikisource identifica un escaneo del ejemplar del Senado, pero la galería de transcripción figura pendiente: https://pt.wikisource.org/wiki/Galeria:Dom_Casmurro-1899.pdf | La obra subyacente es candidata PD; el PDF USP está sujeto a las restricciones no comerciales y de no republicación indicadas arriba. El item del Senado declara licencia Creative Commons, pero la ficha consultada no permite identificar con certeza la variante/licencia exacta. La transcripción de Wikisource no está revisada. | No admitir aún ningún archivo/transcripción. Solicitar al Senado confirmación escrita de la licencia exacta y permisos comerciales o localizar un archivo alternativo CC0/PD con condiciones compatibles. |

## Restricción importante detectada en los archivos USP

Las orientaciones de uso incluidas en los PDF de la Brasiliana Digital dicen que las copias se utilicen solo con fines no comerciales, prohíben el uso comercial de sus imágenes y piden no republicar el contenido en internet sin autorización expresa. Esto afecta al archivo digital/fotográfico y a sus condiciones de reutilización; no convierte por sí solo en protegida la obra literaria subyacente. Como el gate de DATA-30 exige permiso de uso comercial para cada capa, los PDF de USP quedan **bloqueados para esta campaña** hasta obtener autorización escrita que cubra expresamente el uso previsto. No se descargaron ni procesaron.

Evidencia institucional: https://digital.bbm.usp.br/bitstream/bbm/5807/1/019615-12_COMPLETO.pdf#page=17

El portal Domínio Público/MEC ofrece entradas separadas de *A Moreninha* y *O Cortiço* atribuidas a la Fundação Biblioteca Nacional (FBN). Esto es una ruta concreta de adquisición para revisar, no una autorización comercial automática: faltan condiciones de reutilización, identificación de edición y examen de los archivos. El Senado informa que su biblioteca digital contiene obras en dominio público o con derechos cedidos y ofrece descarga gratuita, pero esto no equivale automáticamente a licencia comercial para entrenamiento. El registro específico de *Dom Casmurro* indica que existe una licencia Creative Commons sin especificar en la ficha consultada la variante exacta. Se requiere confirmación del titular antes de usarlo.

- https://dominiopublico.mec.gov.br/pesquisa/DetalheObraForm.do?co_obra=2023&select_action=
- https://dominiopublico.mec.gov.br/pesquisa/DetalheObraForm.do?co_obra=2018&select_action=
- https://www12.senado.leg.br/institucional/biblioteca/faq-biblioteca
- https://www2.senado.leg.br/jspui/handle/id/242816
- https://www12.senado.leg.br/institucional/biblioteca/pdf/termo-geral-de-autorizacao-para-publicacao-digital-na-bdsf

## Capas obligatorias para cada candidato

Cada registro debe documentar por separado:
1. `underlying-work`: autoría, fecha de fallecimiento y cálculo del plazo bajo ley brasileña.
2. `edition`: identificación del ejemplar exacto, editor, imprenta, año y ausencia de aparato editorial protegido que se pretenda reutilizar.
3. `translation`: marcar `not-applicable` solo si el texto es el original portugués y justificarlo con evidencia.
4. `transcription`: fuente de la transcripción, método/OCR, revisión humana y evidencia de fidelidad al facsímil.
5. `dataset-compilation`: condiciones del repositorio, términos de acceso y derechos de la compilación.
6. `annotations`: mantenerlas como anotaciones internas originales del proyecto o verificar sus derechos de forma independiente.

Para cada capa se requieren evidencia HTTPS, revisor, fecha real, método y resultado aprobado/not-applicable con razón. El permiso interno de DATA-30 debe cubrir explícitamente descarga, almacenamiento privado, procesamiento, entrenamiento, evaluación y uso comercial, según el esquema de revisión vigente. Los permisos de uso no se deducen de que el PDF esté disponible públicamente.

## Uso de etiquetas y entrenamiento

- No convertir automáticamente texto de una novela en anotaciones gold.
- Si se generan etiquetas weak para character, memory, event, dialogue, reference, temporal, causal y coherence, registrar el método como weak y conservar la separación de obras entre train/calibration/test.
- Requerir varios fragmentos ordenados por obra en cada partición, sin fuga de obra entre particiones.
- Guardar textos, paquetes, informes detallados y checkpoints solo en almacenamiento privado fuera del repositorio.
- No incorporar texto fuente, extractos ni checkpoints a commits, PR, Actions artifacts o logs.
- El checkpoint de este pipeline permanece `productionEligible=false` hasta auditoría independiente.

## Recursos de nivel oración

Tatoeba publica un subconjunto de frases CC0 1.0, pero su export general es CC BY 2.0 FR; CC0 solo aplica a frases originales elegibles, no a traducciones ni audio. Puede servir a experimentos lingüísticos acotados si el filtro de licencia/procedencia por fila se mantiene, pero no satisface el requisito de narraciones largas ni las ocho tareas narrativas.

- https://tatoeba.org/pt-br/downloads
- https://tatoeba.org/en/terms_of_use
- https://en.jp.wiki.tatoeba.org/articles/show/cc0-contributions

## Criterio de promoción

Un candidato solo pasa de `candidate` a `approved` cuando el registro privado de Brasil contiene las seis capas aprobadas o justificadas como no aplicables, con evidencia comprobable para la obra y el archivo exactos. La ficha pública de dominio público es evidencia de apoyo, no una aprobación automática del paquete de entrenamiento.
