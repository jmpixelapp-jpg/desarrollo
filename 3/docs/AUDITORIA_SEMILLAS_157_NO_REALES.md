# Auditoría de los paquetes seed originales — 30 idiomas / 97 variantes

**Fecha de auditoría:** 2026-11-30  
**Ámbito:** exclusivamente `3/data/corpus-original-seed-30/`.  
**Propósito:** separar material original redactado para el proyecto de datos empíricos auténticos. Esta auditoría no cambia ningún estado de adquisición.

## Resultado de inspección

Se inspeccionaron los cuatro JSONL y sus manifiestos:

| Archivo | Registros | Idiomas base | Etiquetas de variante distintas |
|---|---:|---:|---:|
| `corpus.jsonl` | 30 | 30 | 30 |
| `expansion-60.jsonl` | 60 | 30 | 30 |
| `regional-expansion-20.jsonl` | 20 | 6 | 20 |
| `regional-expansion-47.jsonl` | 47 | 27 | 47 |
| **Total** | **157** | **30** | **97 etiquetas únicas en el conjunto** |

Comprobaciones sobre los registros inspeccionados:
- 157/157 declaran origen `originally_composed_for_this_project`.
- 157/157 declaran autoría del asistente para este proyecto.
- 157/157 declaran `ORIGINAL_AUTHORED_UNREVIEWED`.
- 157/157 declaran que no proceden de traducción de otra semilla.
- 157/157 declaran `thirdPartySource: false`.
- 157/157 declaran `countsTowardVerifiedRealWorldCorpus: false`.
- Los manifiestos consultados declaran contribución verificada al corpus real igual a cero.
- El manifiesto inicial fija SHA-256 para `corpus.jsonl`; no se extrapola ese digest a los demás archivos.

Los valores anteriores son una auditoría de metadatos y contenido del repositorio. No equivalen a auditoría legal independiente ni a revisión lingüística nativa.

## Decisión de clasificación

**Los 157 registros NO son datos reales obtenidos del mundo real.** Son textos originales compuestos para el proyecto por el asistente. Aunque fueron redactados separadamente y no se presentan como traducciones de una semilla común, no son documentos empíricos recibidos de autores humanos ni publicaciones auténticas. No son corpus gold y no acreditan autenticidad dialectal.

Se conservan como material propio de desarrollo, pero:
- no cuentan para los 3 documentos auténticos mínimos por variante;
- no cuentan para fuentes/titulares independientes, géneros empíricos, particiones ni gold humano;
- no cambian los contadores de recepción, derechos, privacidad, hashes verificados o READY_OFFLINE;
- no habilitan la Fase B ni la Puerta A.

## Cobertura aparente frente a cobertura acreditada

- Muestras originales internas presentes: 157.
- Etiquetas de variante representadas por al menos una muestra compuesta: 97/97.
- Variantes con datos auténticos recibidos y aceptados: 0/97.
- Idiomas con corpus empírico completo acreditado: 0/30.
- Paquetes de variante READY_OFFLINE: 0/97.

Una etiqueta BCP 47 en una muestra compuesta solo expresa el perfil previsto; no certifica que un hablante competente haya producido o validado la variedad.

## Próximo paso y bloqueo

El brief de encargo está en `docs/BRIEF_ENCARGO_RECURSOS_ORIGINALES_30_IDIOMAS.md` y el tablero en `docs/REGISTRO_OPERATIVO_97_VARIANTES_ADQUISICION_REAL.md`. La adquisición empírica requiere originales creados por el equipo o encargados específicamente con derechos expresos, recepción en almacenamiento privado autorizado, revisión de privacidad/derechos, procesamiento del productor de Área 1 y revisión lingüística independiente.

La evidencia disponible no muestra creadores identificados, encargos acordados ni archivos humanos recibidos. No se inventan contactos, documentos, hashes, licencias o revisiones. El siguiente paso real depende de recibir originales autorizados en el entorno privado de adquisición. No se incorporará material de corpus de terceros ni software funcional de terceros.

## Validación

Se añade una prueba automatizada para proteger la clasificación no empírica de los cuatro paquetes y verificar recuentos/variantes. La prueba se incorporó al repositorio, pero no se ejecutó en esta sesión remota. Typecheck, build y suite completa tampoco se declaran ejecutados.
