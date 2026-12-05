# Política del propietario — adquisición autorizada de textos humanos y corpus licenciados

**Política vigente:** `OWNER-AUTHORIZED-HUMAN-CORPUS-DATA30-2026-12-05`  
**Fecha:** 5 de diciembre de 2026  
**Sustituye:** `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` y cualquier instrucción histórica que prohíba de forma general adquirir o procesar corpus externos.

## Autorización vigente

El propietario autoriza expresamente buscar, identificar, consultar, adquirir, descargar, almacenar en staging privado y procesar **textos humanos reales y recursos lingüísticos externos** cuando sean de dominio público o estén cubiertos por una licencia/permiso compatible con la operación prevista.

La autorización se aplica al desarrollo práctico de DATA-30 y a las pruebas y validaciones posteriores de COMPRENSIÓN-30 en los 30 idiomas base y sus 97 tags/variantes. Incluye recepción, identificación, preparación, validación de integridad, Unicode/UTF-8, estructura, párrafos, diálogos, puntuación, segmentación, deduplicación, auditorías y generación de informes técnicos.

No volver a pedir autorización general para esta actividad. Un recurso individual puede quedar bloqueado únicamente cuando no se demuestre que la licencia, los derechos, los términos de acceso o la privacidad permiten la operación concreta; en tal caso se registra el motivo y se continúa con otras fuentes válidas.

## Condiciones obligatorias por recurso

Antes de descargar o procesar una obra, revisar separadamente, cuando existan:

1. Obra original y autoría humana.
2. Edición, adaptación o traducción concreta.
3. Transcripción digital, corrección editorial u OCR.
4. Compilación, corpus, base de datos, anotaciones y metadatos.
5. Licencia exacta, versión, URL/evidencia, atribución y obligaciones de compartir igual.
6. Jurisdicción aplicable, términos de uso, método de acceso y restricciones técnicas.
7. Idioma original, tag BCP 47 y evidencia regional suficiente para asignar una variante.

Dominio público y CC0 pueden utilizarse dentro del alcance efectivamente comprobado. CC BY exige atribución y avisos. CC BY-SA requiere respetar sus obligaciones en derivados/distribución. NC, ND u otras condiciones se evalúan frente al uso concreto; no se rechaza ni se aprueba un recurso en bloque por su etiqueta. Una licencia desconocida o contradictoria mantiene ese recurso en espera, no la adquisición completa.

No eludir paywalls, autenticación, DRM, cuotas, límites de API ni términos del proveedor. No recolectar datos personales innecesarios.

## Separación de inventarios y finalidades

- **Corpus humano externo de prueba/validación:** contenido de terceros conservado en staging privado y registrado bajo su licencia. Puede alimentar pruebas y validaciones técnicas de DATA-30 y COMPRENSIÓN-30 dentro del permiso comprobado.
- **Corpus original del proyecto:** solo escritos realmente creados por autores del proyecto. Los textos externos no se etiquetan como propios, no se suman al inventario author-owned y no sustituyen las declaraciones y revisiones de DATA-178/179/180.
- **Corpus asistido por IA:** permanece identificado como asistido por IA; nunca se presenta como autoría humana.
- **Gold/revisión nativa:** ninguna adquisición, licencia o CI convierte automáticamente una obra en gold ni acredita una variante dialectal. Requiere revisión humana competente independiente.

El alcance de esta autorización cubre el desarrollo, las pruebas y las validaciones indicadas. Entrenamiento de modelos, integración en producto, publicación o redistribución requieren que los derechos de cada capa permitan expresamente esa modalidad y que la finalidad esté registrada en el manifiesto; no se presume ese permiso por el mero hecho de poder descargar una obra.

## Staging, privacidad y trazabilidad

Mantener los textos completos de terceros fuera de Git, en staging privado y con acceso restringido, salvo que una licencia permita expresamente publicarlos. Todo recurso recibido conserva proveedor, título, autor, URL exacta, release/revisión, fecha de adquisición, idioma y tag, originalidad/idioma fuente, licencia y URL, jurisdicción revisada, atribución, finalidad, partición, transformaciones, estado de calidad, número de bytes y SHA-256.

Los informes publicados en CI deben omitir texto fuente, datos personales, rutas privadas e identificadores sensibles; publicar solo métricas agregadas y estados necesarios. Los archivos privados se eliminan de runners efímeros al terminar el trabajo.

## Operación y responsabilidad

- DATA-30 puede buscar y adquirir material humano real autorizado en los 30 idiomas y ampliar progresivamente la cobertura regional donde exista evidencia.
- Implementar y utilizar lectores/importadores específicos de fuente cuando tengan controles de licencia, revisión, tamaño, seguridad, idioma y hashes.
- Los adaptadores heredados que aún carezcan de manifiesto o validación suficiente pueden permanecer deshabilitados individualmente hasta completarlos; eso no constituye una prohibición global de corpus externos.
- Los recursos externos se mantienen separados de las obras originales del proyecto y de los datos sintéticos.
- Las áreas RUNTIME-30, DATA-30 y COMPRENSIÓN-30 avanzan simultáneamente. Los gates regulan aceptación e integración dependiente, no el inicio del trabajo independiente.

## Autoridad y continuidad

Esta es la política rectora para agentes, workflows, scripts y documentación del repositorio. Las fichas históricas que indiquen `REFERENCE-ONLY`, cuarentena general o prohibición total quedan supersedidas en lo relativo a la adquisición de textos humanos con derechos compatibles. Mantener esas fichas solo como historial, con una nota de supersesión visible.

Véanse [AGENTS.md](AGENTS.md), [DATA-159 — autorización de materiales lingüísticos externos](2/docs/DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md), [DATA-163 — corpus humano PD/CC0](2/docs/DATA_163_OWNER_AUTHORIZED_PD_CC0_HUMAN_TEST_CORPUS.md) y [DATA-178 — procedimiento DATA-30](2/docs/DATA_178_DATA30_SIX_STEP_ACQUISITION_RUNBOOK.md).
