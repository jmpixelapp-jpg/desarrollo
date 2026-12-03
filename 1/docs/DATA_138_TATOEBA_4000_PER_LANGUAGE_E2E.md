# DATA-138 — ensayo ampliado de corpus externo Tatoeba (30 × hasta 4.000)

**Fecha de preparación:** 2026-12-02  
**Área:** Carpeta 1 — datos lingüísticos  
**Rama:** `main`  
**Tipo:** adquisición real temporal de datos externos, solo para entrenamiento

## Objetivo

Repetir la cadena real que ya se validó en DATA-130 y DATA-137, elevando el límite del ensayo desde 2.000 a un máximo de 4.000 registros aceptados por idioma base. El objetivo teórico es 120.000 registros; el resultado efectivo depende de disponibilidad, licencia, aprobación, estado de orfandad, deduplicación y filtros preventivos por idioma.

## Ejecución automatizada

El workflow `.github/workflows/area-1-runtime-and-corpus.yml` contiene un paso de una sola ejecución, activado únicamente por el mensaje de commit:

`[live-private-external-training-data-4000]`

Invoca el orquestador propio `preparePrivateExternalTrainingData` con:

- 30 idiomas objetivo.
- Máximo de 4.000 registros aceptados por idioma.
- 500 registros por página.
- Licencias permitidas por el registro de fuentes y el importador.
- Almacenamiento bajo `RUNNER_TEMP`, nunca en una ruta versionada.
- Auditoría Tatoeba, manifiesto de metadatos y lector streaming completo.

## Puertas de aceptación

El ensayo solo pasa si:

1. El orquestador devuelve `prepared-and-reader-verified`.
2. Los 30 idiomas tienen al menos un registro; ningún idioma supera 4.000.
3. La adquisición no registra errores.
4. La auditoría acepta el corpus sin incidencias y confirma el mismo total.
5. El manifiesto está listo y coincide en recuento con la adquisición.
6. El lector consume todos los registros, verifica los bytes y confirma el mismo SHA-256 del manifiesto.
7. El corpus permanece en almacenamiento temporal privado del runner, sin commit ni artefacto.
8. No se ejecuta entrenamiento ni se crean datos de validación o prueba.

## Límites

El resultado no equivale a persistencia en el PC del propietario, entrenamiento de parámetros, revisión nativa, representatividad equilibrada, calidad gold ni aceptación de DATA-30/RUNTIME-30/COMPRENSIÓN-30. No se mezclan estos registros con los borradores originales asistidos por IA ni con manuscritos. Cada registro conserva procedencia, idioma, licencia y atribución cuando corresponde.

## Estado

**Preparado para ejecutar en CI; resultado pendiente.** El commit de activación de este ensayo incluye el marcador `[live-private-external-training-data-4000]`, que dispara únicamente el paso ampliado. No se contabilizarán registros como adquiridos hasta leer el resultado del workflow y confirmar todas las puertas anteriores. Si el ensayo excede el límite de tiempo o encuentra errores de fuente, se documentará el resultado parcial sin rebajar los criterios.
