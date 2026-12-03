# Validación de revisión lingüística y autorización de admisión

**Alcance:** Área 3 / COMPRENSIÓN-30. Este documento describe controles estructurales; no certifica identidad, consentimiento, derechos, bytes originales ni calidad lingüística humana.

## Secuencia exigida

1. El registro de evidencia identifica una respuesta, su idioma base y variante regional, autoría referenciada, estado de bytes y consentimiento, y referencias de las revisiones.
2. Dos revisores primarios independientes emiten decisiones sobre la misma respuesta, idioma, variante y versión de guía. Si discrepan, una tercera persona adjudica. Una abstención primaria no se resuelve por adjudicación: requiere reemplazar esa revisión y volver a evaluar el par primario.
3. Una adjudicación solo puede registrarse después de ambas revisiones primarias.
4. La autorización de admisión debe ser emitida por una referencia distinta del autor y de todas las personas revisoras, incluida la persona adjudicadora si existe. Su marca temporal debe ser posterior a todas las revisiones.
5. La decisión autorizada todavía requiere un ledger append-only independiente antes de que cualquier consumidor pueda considerar el registro admitido.

## Controles automatizados en Área 3

- Las marcas UTC deben ser calendáricamente válidas y no se aceptan fechas imposibles normalizadas por Date.parse.
- No se acepta una adjudicación anterior o simultánea a cualquiera de las revisiones primarias.
- Una abstención primaria bloquea el flujo hasta que exista una revisión sustitutiva; el evaluador no la confunde con un segundo voto ni con un desacuerdo adjudicable.
- No se acepta una autorización anterior o simultánea a cualquiera de las revisiones del lote.
- Las referencias de identidad deben ser distintas entre autor, revisores y autoridad de admisión.
- El idioma y la variante de cada revisión deben coincidir con el registro que se evalúa.
- La respuesta de los evaluadores conserva admittedToCorpus: false y countsAsHumanCorpus: false, incluso cuando el resultado sea elegible o la decisión sea admit.

## Límites explícitos

Estos módulos evalúan declaraciones estructuradas y referencias. No verifican credenciales, no consultan un registro de consentimiento, no abren los originales, no recalculan hashes, no autentican firmas, no detectan colusión ni escriben un registro append-only. Por ello, eligible-for-admission significa únicamente que los campos evaluados superan esta puerta de software; no significa que el corpus haya sido admitido ni que Puerta A esté superada.

Las pruebas de regresión se incorporaron al repositorio, pero no se afirma que se hayan ejecutado localmente. La CI debe confirmar el resultado del HEAD correspondiente.
