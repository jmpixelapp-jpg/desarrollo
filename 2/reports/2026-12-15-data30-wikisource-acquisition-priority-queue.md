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


## Endurecimiento de consistencia — 2026-12-15

La cola ahora valida también la integridad aritmética del informe de entrada:

- Exige mapas de conteo con exactamente los 30 códigos base esperados, sin códigos extra ni ausentes.
- Exige totales enteros de páginas y obras.
- Comprueba que la suma de páginas por idioma coincide con `pageCount`.
- Comprueba que la suma de obras independientes por idioma coincide con `uniqueWorkCount`.
- Recalcula cuántos idiomas tienen al menos una página y exige que coincida con `representedBaseLanguageCount`.
- Rechaza un total de obras superior al total de páginas.
- Las pruebas incluyen totales agregados incorrectos y claves de idioma inesperadas.

Esto impide que un informe parcialmente corrupto produzca una cola aparentemente válida. No añade obras ni páginas al corpus. Validación CI de esta revisión: pendiente.
