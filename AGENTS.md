> **POLÍTICA VIGENTE — 2026-12-05:** leer [PROJECT_PERMISSIONS.md](PROJECT_PERMISSIONS.md). El propietario autoriza la búsqueda, adquisición privada y procesamiento de textos humanos reales PD/CC0 o con licencia compatible para el desarrollo y las pruebas/validaciones de DATA-30 y COMPRENSIÓN-30. La política `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` queda supersedida.

# Instrucciones obligatorias del propietario

## Material lingüístico externo autorizado

No declarar que corpus externos están prohibidos en general. Se pueden buscar y adquirir escritos humanos reales y procesarlos cuando los derechos de la obra, edición, transcripción, compilación y anotaciones, además de la licencia y términos de acceso, permitan la operación concreta. La autorización cubre el desarrollo práctico y las pruebas/validaciones de DATA-30 y COMPRENSIÓN-30 en 30 idiomas/97 tags.

Antes de cada adquisición, conservar evidencia por recurso: autor, título, URL/revisión exacta, idioma/tag, licencia y versión, jurisdicción, atribución, finalidad, fecha, bytes, SHA-256, privacidad y transformaciones. Separar staging privado y no publicar textos de terceros en Git. Respetar autenticación, cuotas, DRM y condiciones del proveedor. Si una fuente no reúne condiciones, bloquear solo esa fuente y continuar con alternativas lícitas.

Mantener separados:
- textos externos humanos autorizados para pruebas/validación;
- escritos originales humanos creados por el proyecto;
- escritos asistidos por IA;
- fixtures sintéticos;
- anotaciones revisadas/gold.

No atribuir al proyecto la autoría de obras externas. No sumar corpus externo a los slots de originales propios. No declarar gold, naturalidad nativa ni cobertura dialectal sin revisión humana competente.

La autorización de textos no concede permiso para copiar software, código, modelos, pesos o interfaces funcionales de terceros. La publicación, redistribución o entrenamiento requiere compatibilidad explícita con los derechos y condiciones de la fuente y una finalidad documentada. No extraer datos personales innecesarios.

## Desarrollo simultáneo

Las carpetas 1/ (RUNTIME-30), 2/ (DATA-30) y 3/ (COMPRENSIÓN-30) avanzan simultánea y continuamente. Ningún gate bloquea el desarrollo independiente de otra área. Los gates solo condicionan aceptación e integración dependiente.

## Registro obligatorio

Después de cada tanda, actualizar bitácora e índice del área afectada con rutas, commits, pruebas, resultados CI, límites y próximos pasos. Distinguir CI aprobada, fallida, cancelada y en ejecución. No declarar comprensión humana ni cobertura real de 30 idiomas por pruebas sintéticas. Distinguir datos sintéticos, corpus externo autorizado, escritos propios y revisión humana.

## Material histórico

Tatoeba, Common Voice, LitBank, StorySparkQA, Wikisource, PleIAs y demás recursos históricos deben revisarse por fuente y operación. La antigua etiqueta de cuarentena/reference-only no es una prohibición global vigente; cada pipeline puede mantenerse deshabilitado únicamente hasta disponer de manifiestos, derechos, licencias, privacidad y guardas adecuadas. No reactivar a ciegas pipelines sin esos controles.
