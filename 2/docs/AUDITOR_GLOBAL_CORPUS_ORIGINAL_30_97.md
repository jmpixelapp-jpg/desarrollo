# Auditor global del corpus original — Área 2

**Fecha:** 3 de diciembre de 2026.  
**Alcance:** exclusivamente `2/`. No modifica los escritos ni altera DATA-30, puertas de salida o integración con otras áreas.

## Qué verifica

`scripts/audit-owned-written-corpus.mjs` descubre recursivamente los JSONL de todas las carpetas `data/original-written-*`. A diferencia de los preparadores individuales, consolida la comprobación entre el corpus DATA-30 y todos los suplementos presentes en la rama:

- UTF-8 estricto, JSONL sin líneas vacías, objetos JSON planos y archivos regulares sin enlaces simbólicos.
- esquema, idioma base, tag regional canónico, escritura declarada, dirección y metadatos obligatorios.
- procedencia declarada coherente: escritura original asistida por IA, sin contenido de terceros, sin atribución humana ni condición gold.
- unicidad global de `documentId`, `sourceId` y texto completo, incluso entre directorios/lotes.
- presencia efectiva de los 30 idiomas y los 97 tags del catálogo local.

Las huellas SHA-256 de los textos se usan solo en memoria para detectar duplicados. No se escriben al informe.

## Dos modos

**Auditoría estructural y de procedencia**

```bash
npm run audit:owned-written-corpus
```

Lee todos los JSONL, valida inventario, procedencia, cobertura y unicidad. No vuelve a ejecutar la adquisición lingüística. Su salida declara `acquisitionStatus: "not-run"`; no debe presentarse como una nueva prueba de `acquireSourceText`.

**Auditoría estructural más adquisición**

```bash
npm run audit:owned-written-corpus:acquire
```

Además de la validación anterior, pasa cada documento por `acquireSourceText` y agrega por idioma puntos de código, grafemas, unidades, residuos, documentos completos/parciales y discordancias de escritura/dirección. El estado queda en `needs-review` y el proceso termina con código 2 si hay documentos parciales o discordancias. Los grafemas no resueltos se conservan como métricas; no se fuerzan a entradas léxicas.

Opciones del ejecutable: `--no-report` evita escribir el archivo agregado; `--output PATH` cambia el destino del informe; `--help` muestra la ayuda.

## Privacidad y contabilización

El informe registra totales, métricas, nombres de datasets/géneros/tags y rutas de archivos; excluye texto, IDs de documentos/fuentes, hashes de contenido y referencias personales. No copia el corpus ni modifica los archivos de origen.

Los escritos incluidos siguen siendo material original asistido por IA para desarrollo y QA: **no son escritura humana certificada, no son gold y no acreditan revisión nativa/dialectal**. El auditor no eleva gates, no habilita el producto y no inicia interpretación narrativa.

## Pruebas

`tests/audit-owned-written-corpus.test.mjs` recorre el inventario real integrado en dos modos: validación estructural y adquisición completa mediante `acquireSourceText` para cada escrito; además cubre agregación simulada aislada, duplicados de texto e ID entre carpetas, procedencia falsa, UTF-8 inválido y estado de revisión ante discordancias. Las pruebas de inventario estructural y adquisición integral corren en CI dentro del paquete de Área 2.
