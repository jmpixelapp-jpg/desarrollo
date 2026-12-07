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
| *A Moreninha* — Joaquim Manuel de Macedo | Biblioteca Brasiliana Guita e José Mindlin/USP: primera edición, Typographia Franceza, Rio de Janeiro, 1844; ficha declara dominio público y ofrece PDF del ejemplar. Autor: 1820–1882. https://digital.bbm.usp.br/handle/bbm/4000 | Candidato prioritario: obra original y ejemplar de primera edición identificados; el plazo patrimonial de Brasil habría expirado. Aún falta revisión documentada del archivo digital, condiciones de acceso/descarga y capas de transcripción/compilación. | Preparar revisión por capas; no adquirir hasta aprobación. |
| *O Cortiço* — Aluísio Azevedo | Biblioteca Brasiliana Guita e José Mindlin/USP: edición B. L. Garnier, Rio de Janeiro, 1890; ficha declara dominio público y ofrece PDF. Autor: 1857–1913. https://digital.bbm.usp.br/handle/bbm/4817 | Candidato prioritario: primera edición identificada y estado de dominio público declarado por la biblioteca. Debe verificarse el archivo digital y que la transcripción derive exclusivamente de esa edición, sin normalización o aparato editorial protegido. | Preparar revisión por capas; no adquirir hasta aprobación. |
| *Dom Casmurro* — Machado de Assis | Wikisource identifica H. Garnier, 1899, pero su galería indica “Revisão pendente”. https://pt.wikisource.org/wiki/Galeria:Dom_Casmurro-1899.pdf | No usar la transcripción actual: la revisión de transcripción está pendiente. La digitalización original atribuida al Senado puede estudiarse por separado; verificar acceso, procedencia y fidelidad antes de admitir. | Excluir transcripción no revisada; candidato solo para investigación del facsímil. |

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
