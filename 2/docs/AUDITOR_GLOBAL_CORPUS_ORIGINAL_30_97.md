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

## Resultado de CI sobre main — 3 de diciembre de 2026

Commit medido: `434175ff5f34f6bd43c40068c9cb45251dacbd9e`. El modo estructural confirmó **2.989 documentos únicos**, 30 archivos JSONL, 16 familias de dataset, 30 idiomas base y 97 tags. El modo que ejecuta `acquireSourceText` procesó **2.989/2.989 completos, 0 parciales**, con 0 discrepancias de escritura y 0 de dirección.

| Métrica | Resultado |
|---|---:|
| Puntos de código | 973.074 |
| Grafemas | 930.195 |
| Unidades de texto | 329.996 |
| Grafemas no resueltos | 46.124 |
| Documentos parciales | 0 |
| Discrepancias de escritura/dirección | 0 / 0 |

Los residuos agregados se distribuyeron así: `ja` 6.746/11.028 grafemas; `th` 13.210/17.101; `zh` 26.168/36.424. Los otros 27 códigos base presentaron cero residuos conforme al clasificador/lexicón vigente. **Cero residuos en este nivel no certifica conocimiento nativo, morfología ni semántica**; indica solo que la implementación actual no marcó grafemas como no resueltos.

CI: [Área 2→3, run 47128926440](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47128926440) y [transversal, run 47128926472](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47128926472), ambos success. La suite de Área 2 reportó 1.135/1.135 pass; la suite transversal de Área 2 reportó 2.303/2.303 pass; las pruebas reales 2→3 reportaron 16/16 pass.

Informe completo sin texto fuente, IDs ni hashes: `reports/data109-owned-written-corpus-acquisition-ci.json`.

**Límite de aceptación:** todos los documentos del inventario son originales asistidos por IA/no humanos/no gold. El procesamiento 2.989/2.989 no incrementa `G-DATA-30` ni `G-EXTRACT-30` (ambos 0/30), y no desbloquea interpretación.

---
