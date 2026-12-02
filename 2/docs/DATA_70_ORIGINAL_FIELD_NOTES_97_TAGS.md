# DATA-70 — notas de campo originales para los 97 tags

**Fecha:** 2026-12-02  
**Área:** Carpeta 2  
**Rama:** `main`  
**Prioridad:** P0 — adquisición propia en 30 idiomas

## Objetivo

Añadir una nota de campo original para cada uno de los 97 tags del catálogo: 30 códigos base y 67 variantes regionales. Las notas fueron compuestas directamente para cada idioma/tag; no se obtuvieron traduciendo una plantilla común.

## Datos del shard

- Archivo: `data/original-written-corpus-30/written-corpus-30-data70.jsonl`.
- Registros: 97; 30 base y 67 regionales.
- Géneros: `original-field-note` y `original-variant-field-note`.
- Cada registro contiene un ID de documento y un ID de fuente propios.
- Cada texto es una nota de un párrafo, sin plantilla compartida.
- Procedencia: `assistant-generated-original-project-writing`, `humanAuthored=false`, `thirdPartyContentUsed=false`, `goldStatus=not-gold`.
- Sin fuente de traducción: `translationSource=null`, `sharedSeedReference=null`; no habilita intake productivo.

## Integración y aceptación

El preparador consume ocho shards y valida 1.261 escritos únicos en 97 tags (390 base y 871 regionales), trece por tag. La métrica `fieldNoteStructure` exige 97 registros y exactamente una nota por tag. Todas las notas atraviesan el observador integrado; el informe conserva métricas y hashes, no el manuscrito ni las superficies fuente.

Comandos desde la raíz:

```sh
npm --prefix 2 run prepare:written-corpus-30
npm --prefix 2 test
```

## Composición por tag

Tres narraciones cortas, tres descripciones, tres diálogos, dos cartas, una narración extendida y una nota de campo.

## Límites

Los datos son originales y asistidos por IA; no son autoría humana, gold ni certificación dialectal nativa. No se usa contenido o software de terceros. No eleva G-DATA-30 ni G-EXTRACT-30, no habilita intake productivo y no inicia interpretación.

## Validación

El CI DATA-70 inicial detectó una discrepancia entre la expectativa de tercera carta y el género real de este shard. Esta corrección alinea preparador, tests, métricas y registro maestro con las notas de campo existentes; validar en el siguiente CI antes de marcar la tanda como técnicamente validada.
