# DATA-56 — escena y diálogo en las 67 variantes regionales

**Fecha:** 2026-12-02 · **Área:** 2/ · **Prioridad:** DATA-30 P0.

## Entrega implementada

Se añadieron **67 diálogos originales**, uno para cada variante regional adicional. Cada una de las 67 variantes tiene ahora dos escritos propios: una escena y un diálogo. Los 30 códigos base mantienen sus cuatro géneros.

| Segmento | Documentos |
|---|---:|
| Idiomas base × 4 géneros | 120 |
| 67 variantes × escena + diálogo | 134 |
| **Total** | **254** |

Los 67 diálogos se compusieron directamente para el tag regional declarado. Tienen IDs de documento y fuente separados y cuerpos únicos. No se reutilizó ni tradujo una misma semilla entre idiomas.

## Cambios técnicos

- El corpus JSONL contiene 254 registros.
- El catálogo local comprueba que cada documento pertenece a uno de los 97 tags y al idioma base correcto.
- El preparador exige cuatro géneros para cada código base.
- Para cada tag regional adicional, exige exactamente una escena original y un diálogo original.
- Los contadores de familias y géneros distinguen el diálogo base de los diálogos de variante.
- Cada documento se ejecuta con `acquireSourceText`; el informe omite texto fuente y spans literales.
- El estado regional del informe sigue siendo `sample-present-not-dialect-certified`.

## Pruebas

La nueva prueba verifica 254 IDs, fuentes y cuerpos únicos, 120 documentos base, 134 regionales, 97 tags, cuatro géneros por idioma base y la pareja escena+diálogo por cada variante adicional. También valida los resultados del observador en todos los documentos.

Comando: `npm --prefix 2 run prepare:written-corpus-30`.

## Procedencia y límites

Contenido original de proyecto creado con asistencia de IA. No se declara autoría humana ni gold y no se incorpora contenido de terceros. No se requiere certificación humana para producir, almacenar o procesar estos datos propios.

Dos escritos por variante son un incremento tangible de cobertura de muestras, no una certificación dialectal completa. La siguiente prioridad es ampliar cada tag a descripción y correspondencia, y después crear muestras más largas y variadas para validar mejor la preparación regional.

## CI

La CI de la versión 0.21.0 está en ejecución al registrar esta ficha. No se declaran 254 extracciones completas hasta comprobar el resultado automatizado.
