# DATA-30 — cola priorizada de adquisición Wikisource

Fecha: 2026-12-15

## Propósito

Generar una cola reproducible para decidir dónde buscar obras Wikisource adicionales, usando los conteos de páginas y de obras independientes del auditor de equilibrio. La cola evita que capítulos de una misma obra aparenten diversidad documental.

## Regla de prioridad

1. Mayor déficit de obras independientes hasta el mínimo operativo de dos.
2. En caso de empate, mayor déficit de páginas hasta el mínimo de dos.
3. En caso de empate, orden canónico de los 30 idiomas del catálogo DATA-30.

Cada entrada muestra páginas actuales, obras agrupadas, páginas adicionales y obras adicionales requeridas para alcanzar ambos mínimos. La cola es una herramienta de planificación; no añade páginas ni declara que una fuente sea legalmente utilizable.

## Ejecución

```bash
npm --prefix 2 run build:wikisource-acquisition-priority-queue
```

Salida agregada: `2/reports/wikisource-acquisition-priority-queue.json`.

## Límites y salvaguardas

- Solo utiliza el manifiesto Wikisource aprobado y el auditor de balance.
- No descubre páginas, no descarga textos, no modifica el manifiesto y no aprueba derechos.
- Cada nuevo texto requiere pins exactos de página/revisión, evidencia de dominio público de la obra y licencia de la transcripción, separados.
- La cola no infiere cobertura de las 97 variantes a partir de los 30 idiomas base.
- La cola no mide consumo por el optimizador ni calidad lingüística del texto.

## Validación

Se añadieron pruebas para prioridad por déficit de obras, déficit de páginas, límites de conteos, rechazo de datos faltantes/no enteros y catálogo incorrecto. La validación automatizada de CI para esta propuesta queda pendiente; no se considera aprobada hasta que terminen los workflows de esta rama.
