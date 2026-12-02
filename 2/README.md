# Carpeta 2 — Adquisición y preparación de escritos en 30 idiomas

**Prioridad DATA-30:** crear escritos originales directamente en los 30 idiomas, incorporarlos como datos propios, prepararlos y ejecutar sobre ellos el observador del programa. No esperar textos humanos certificados para avanzar.

## Punto de entrada

- [Índice operativo](INDICE_OPERATIVO.md)
- [Mandato de trabajo](INSTRUCCIONES_IA.md)
- [Plan y criterios de aceptación](RESPONSABILIDAD_Y_PLAN_FASE_2_DATA_30.md)
- [Ficha DATA-53: corpus original 30 idiomas](docs/DATA_53_ORIGINAL_WRITTEN_CORPUS_30.md)
- [Escritos originales](data/original-written-corpus-30/README.md)
- [Arquitectura maestra y lista fija](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md)

## Estado DATA-30

Existe un lote concreto de **60 escritos originales**: 30 narrativos y 30 dialogales, dos por cada idioma base. El contenido fue creado directamente en cada idioma, sin semilla común traducida ni reutilización entre idiomas. El ejecutor `scripts/prepare-written-corpus-30.mjs` procesa cada documento mediante `acquireSourceText` y genera métricas/hash por idioma y documento.

Comando: `npm --prefix 2 run prepare:written-corpus-30`.

Los escritos son originales de proyecto creados con asistencia de IA; se identifican como tales, no como autoría humana ni gold. No se necesita certificación humana para continuar creando, almacenando y procesando los datos originales del proyecto. El gate humano/gold conserva su propio significado y no bloquea esta línea de desarrollo.

## Responsabilidad

Producción propia de escritos, preparación por idioma, adquisición de señales, procedencia, integridad, almacenamiento, versionado y datasets trazables. La prioridad es producir más escritos y mejorar su procesamiento real en los 30 idiomas antes de abrir interpretación.
