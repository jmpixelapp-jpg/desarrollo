# DATA-197 — cobertura exacta del entrenamiento externo 30/97

**Área:** 2 — DATA-30 / motor neuronal propio  
**Fecha:** 8 de diciembre de 2026  
**Estado:** implementado en la rama de trabajo apilada sobre PR #516; pendiente de CI y revisión.

## Problema

El informe del entrenador enumeraba los tags con documentos de entrenamiento, pero no mostraba explícitamente el denominador completo del catálogo 30/97 ni los tags que quedaron sin datos aceptados. Un listado parcial podía interpretarse erróneamente como cobertura completa.

## Cambio

- El plan de corpus expone la lista exacta de tags objetivo del catálogo cargado.
- Calcula missingLanguageTags como los tags sin plan de entrenamiento aceptado, sin inferir variantes regionales.
- El informe privado incluye targetLanguageTagCount, trainedLanguageTagCount, languageTagCoveragePercent y missingLanguageTags.
- El orden de hashes usa comparación ordinal explícita para mantener el orden independiente de configuración regional.
- Se añade una regresión con un catálogo de tres tags y datos de uno: demuestra cobertura 1/3 y enumera exactamente los dos ausentes.

## Interpretación correcta

La cobertura representa tags con un plan de entrenamiento creado a partir de registros que superaron la validación de fuente/licencia y presupuesto. No demuestra calidad lingüística, comprensión, razonamiento ni disponibilidad en producción. El número de idiomas base se sigue informando por separado de los tags/variantes exactos.

## Validación y datos

La prueba nueva se añadió, pero su ejecución queda pendiente de GitHub Actions. Este cambio no descarga corpus, no consume datos sintéticos como reales y no ejecuta entrenamiento. La adquisición Common Voice continúa requiriendo credenciales y aceptación de términos por parte del operador.

## Próximos pasos

1. Verificar CI de PR #516 y de esta actualización.
2. Con credenciales MDC configuradas como secret, adquirir únicamente los tags CC0 con atestación exacta, dentro del límite diario del proveedor.
3. Preparar y auditar cada paquete en staging privado; registrar versión, licencia, checksum y cantidad de registros.
4. Ejecutar el entrenamiento por tag y conservar el informe de cobertura real.
5. No iniciar la fase de interpretación multilingüe hasta demostrar adquisición fiable en los 30 idiomas objetivo y sus 97 variantes.
