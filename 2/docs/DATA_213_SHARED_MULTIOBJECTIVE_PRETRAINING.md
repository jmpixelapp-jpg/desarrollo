# DATA-213 — ciclo compartido de objetivos múltiples para DATA-30

**Fecha:** 2026-12-06  
**Estado:** preparador y comando incorporados en PR #395; CI pendiente; ninguna corrida real confirmada.  
**Ámbito:** solo `2/` (DATA-30).

## Objetivo de coordinación

El motor ejecuta en un solo ciclo round-robin los objetivos presentes en el JSONL, actualizando embeddings, codificador y decodificador compartidos. No se crean nueve modelos aislados. Las actualizaciones se equilibran por tarea: cada objetivo activo recibe el mismo número de pasos por época y los conjuntos más pequeños se recorren cíclicamente. El checkpoint identifica las tareas activas y registra pérdidas y número de actualizaciones por tarea; las ausentes quedan en `null`.

Comando:

```bash
npm --prefix 2 run prepare:owned-multitask-proxies
npm --prefix 2 run train:owned-multitask-proxies
```

El segundo comando prepara el conjunto y ejecuta ocho épocas con semilla fija y requisito de cobertura de los 97 tags. Los archivos y checkpoints quedan en el workspace privado, no en Git.

## Objetivos disponibles a partir del corpus propio

El preparador `scripts/prepare-owned-multitask-proxies.mjs` divide primero por documento/tag y después deriva ejemplos. Política DATA213-v1: por cada tag, 14 documentos de entrenamiento, 3 de validación y 3 de test (1.358/291/291). El corpus declara 1.940 escritos asistidos por IA, no humanos y no gold.

| Objetivo | Señal derivada | Límite |
|---|---|---|
| Reconocimiento lingüístico | etiqueta `baseLanguage` del registro | Clasificación desde metadatos; exige evaluación independiente para descartar atajos |
| Variante regional | etiqueta exacta `variantTag` | No demuestra dominio regional; posible fuga por estilo/fuente |
| Generación | prefijo → continuación del mismo texto | Continuación textual, no calidad generativa demostrada |
| Contexto | oración(es) previas → oración adyacente siguiente | Predicción local; no demuestra comprensión discursiva |
| Morfología | recuperar palabra enmascarada | Proxy de reconstrucción de forma, no análisis morfológico ni anotación de morfemas |
| Sintaxis | recuperar orden original desde tokens mezclados | Proxy débil de orden de palabras, no árbol sintáctico ni juicio gramatical |
| Comprensión | recuperar tramo enmascarado de una oración | Cloze; no equivale a QA, inferencia o comprensión profunda |

Los ejemplos derivados llevan un campo `objective` durante la preparación para identificar la señal; ese campo se elimina del JSONL de entrenamiento porque el motor actual solo consume los campos de tarea/texto. El manifiesto privado conserva los objetivos por documento.

## Objetivos bloqueados — no fabricar etiquetas

- **Semántica:** no existe todavía un conjunto validado de relaciones, equivalencias, paráfrasis, contradicciones o pares positivos/negativos anotados. No se generarán objetivos semánticos inventados a partir del mismo texto.
- **Traducción:** no se dispone de pares paralelos aprobados y alineados para los 30 idiomas/97 tags. No se usará el mismo texto como traducción ni se inventará una traducción.

Por tanto, esta etapa activa siete objetivos proxy en un ciclo compartido. No satisface todavía el requisito final de nueve capacidades. El preparador no incluye semántica ni traducción; la suite debe mantener esos objetivos explícitamente ausentes.

## Riesgos y evaluación obligatoria

- La clasificación lingüística/variante usa etiquetas del registro; los splits por documento no eliminan necesariamente sesgo de autor, plantilla o fuente. La evaluación posterior debe agrupar por fuente y controlar artefactos.
- Los objetivos de morfología, sintaxis y comprensión son tareas de denoising/cloze generadas automáticamente. La pérdida puede bajar sin que exista competencia lingüística general.
- El corpus asistido por IA no puede ser gold ni evaluación independiente.
- Validación y test permanecen separados del optimizador. La etapa siguiente debe evaluar sobre validation, mantener test sellado y producir métricas por objetivo/tag con baseline y errores.
- El motor v0.1 es una red compacta CPU experimental; sus pérdidas de token no son métricas estándar de clasificación, sintaxis, comprensión o traducción.

## Estado de ejecución

- Preparador de siete objetivos proxy añadido.
- Calendario multitarea equilibrado: igual número de actualizaciones por objetivo activo y métricas con contador de actualizaciones.
- CLI admite `--require-all-tags`, semilla y procedencia explícita.
- Comando de entrenamiento multitarea añadido.
- Prueba unitaria de las señales derivadas añadida; CI pendiente.
- **No se afirma que el motor esté entrenando:** no se ha lanzado el comando en un runner real desde esta sesión.
- **No existe checkpoint DATA-213 confirmado** hasta que un ejecutor autorizado complete el comando y se inspeccionen manifiesto, hashes, configuración y métricas.

## Próximos pasos

1. Completar CI de Área 2 e integración.
2. Ejecutar el comando en runner autorizado y archivar checkpoint/logs de forma privada.
3. Construir evaluación retenida por documento, fuente, idioma y variante.
4. Obtener corpus paralelo/licenciado y alineado para traducción.
5. Crear anotaciones semánticas revisadas y trazables.
6. Sustituir progresivamente los proxies de morfología, sintaxis y comprensión por tareas lingüísticas específicas con datos fiables.
7. Entrenar las nueve tareas en el mismo ciclo compartido cuando existan señales válidas para las nueve, con muestreo equilibrado y métricas independientes.
