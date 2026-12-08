# DATA-30 — auditoría ejecutable de coherencia de permisos externos

**Fecha:** 5 de diciembre de 2026  
**Estado:** implementación en rama independiente; CI y revisión pendientes.  
**Alcance:** carpeta 2/ únicamente. No cambia permisos, licencias ni guards de adquisición.

## Motivo

El main revisado contiene una política raíz que limita el uso externo a RUNTIME-30 (1/), mientras 2/INSTRUCCIONES_IA.md y DATA-159 describen operaciones externas para DATA-30 y 2/README.md mantiene el alcance anterior de referencia únicamente.

También existe la PR #361:
https://github.com/jmpixelapp-jpg/desarrollo/pull/361

Esa propuesta sustituye la política raíz por OWNER-AUTHORIZED-HUMAN-CORPUS-DATA30-2026-12-05. Permite adquisición privada y procesamiento de textos humanos reales con derechos compatibles para desarrollo, pruebas y validación de DATA-30/COMPRENSIÓN-30. Distingue expresamente el entrenamiento de modelos, la integración en producto, la publicación y la redistribución: cada capa de derechos debe permitir la modalidad concreta y la finalidad debe constar en el manifiesto.

Esta auditoría reconoce ambos estados: el main antiguo y el régimen condicional propuesto por la PR #361. No presupone que la PR esté integrada.

## Implementación

Se añade scripts/audit-data30-external-policy.mjs, una lectura local de seis documentos. Comprueba disponibilidad, UTF-8 estricto, SHA-256 y señales de política para:
1. permiso raíz y alcance RUNTIME-30/DATA-30;
2. adquisición y preparación para desarrollo, pruebas y validación;
3. restricciones expresas para entrenamiento de modelos;
4. consistencia de AGENTS.md, instrucciones y README;
5. discrepancias históricas registradas en DATA-187.

La salida expone estados, señales booleanas, reglas operativas y hashes. No devuelve los documentos ni datos de corpus.

## Estados que puede informar

- conflict: la política raíz activa restringe DATA-30, pero sus instrucciones reclaman adquisición/entrenamiento; se bloquean ambas operaciones.
- conditionally-aligned: la política raíz autoriza adquisición privada para desarrollo/pruebas/validación, y deja el entrenamiento sujeto a derechos explícitos por cada capa y finalidad documentada.
- aligned-reference-only: los documentos coinciden en permitir solo consulta como referencia.
- unresolved: falta algún documento o no se reconoce una política inequívoca; se falla de forma cerrada.

El auditor nunca concede permisos. Aun en conditionally-aligned, cada fuente necesita revisión individual de obra, edición, traducción, transcripción/OCR, compilación, licencia, jurisdicción, atribución, privacidad y términos de acceso. El permiso para descargar no implica automáticamente permiso para entrenar.

## Resultado esperado

Sobre el main inspeccionado antes de integrar la PR #361:
- Estado: conflict.
- Adquisición/entrenamiento DATA-30: bloqueados hasta alinear la política raíz.
- Investigación bibliográfica y desarrollo independiente del código: pueden continuar.

Sobre una raíz ya alineada con el texto de política propuesto por la PR #361:
- Estado: conditionally-aligned.
- Adquisición/preparación para desarrollo, pruebas y validación: permitida por fuente, con staging privado y trazabilidad.
- Entrenamiento: solo cuando los derechos de cada capa permitan expresamente esa finalidad y el manifiesto lo registre.
- Producto/publicación/redistribución: necesitan su propia compatibilidad expresa.

El CLI devuelve código de salida 2 ante conflict o unresolved.

## Ejecución

Comando: node 2/scripts/audit-data30-external-policy.mjs

Las pruebas tests/data30-external-policy-consistency.test.mjs se incluyen automáticamente en el descubrimiento de scripts/run-project-tests.mjs.

## Límites

- No es un verificador de licencias por obra ni una opinión jurídica.
- No descarga ni procesa corpus, libros, diccionarios, traducciones, transcripciones u OCR.
- No autentica autores, titulares, revisores o firmas.
- No clasifica corpus externo como original propio, humano-gold o variante nativa.
- No altera cobertura, G-DATA-30, G-EXTRACT-30 ni las puertas de COMPRENSIÓN-30.
- No reemplaza la revisión de las PR de adquisición, entrenamiento y calidad.

## Próximos pasos

1. Integrar y validar la política rectora vigente en los documentos raíz y de DATA-30.
2. Ejecutar la auditoría y revisar su resultado sobre el main actualizado.
3. Revisar el permiso de cada fuente y finalidad; separar desarrollo/validación de entrenamiento.
4. Revalidar guards y workflows específicos antes de cualquier adquisición o entrenamiento.
