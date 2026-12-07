# DATA-30 — Auditoría del primer checkpoint Tatoeba CC0

Fecha: 2026-12-07  
Ejecución: [GitHub Actions #47769565693](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47769565693)  
Rama de documentación: `docs/data30-tatoeba-checkpoint-audit-20261207`

## Resultado confirmado

El job `Acquire Tatoeba CC0 original sentences and train five-task multilingual pilot` terminó con conclusión `success`. Se descargó el artefacto privado `data30-tatoeba-cc0-multilingual-five-task-pilot` y se inspeccionaron su resumen, manifiesto, datos de entrenamiento y checkpoint.

- Fuente: exportación oficial Tatoeba `sentences_CC0.tar.bz2`, limitada a frases originales CC0.
- Base jurídica registrada: CC0-1.0.
- Frases originales aceptadas: 1.558.
- Idiomas base representados: 20/30.
- Ausentes: `el, fa, id, ko, ro, ta, th, tr, ur, vi`.
- Ejemplos de entrenamiento derivados: 5.028.
- División reportada: train 5.028 ejemplos; evaluación dev/test separada en el manifiesto.
- Checkpoint creado: `data30-multitask-1796627744417.json`, 1.022.780 bytes dentro del artefacto.
- Entrenamiento: 2 épocas, embedding 8, vocabulario 256.
- Tareas activas: language-recognition, syntax, context, comprehension, generation.
- No contiene traducciones, audio ni tags regionales inferidos.
- El checkpoint no contiene pesos preentrenados.

## Métricas held-out observadas

Evaluación teacher-forced; estas métricas no demuestran competencia lingüística ni calidad de generación libre.

| Tarea | Dev accuracy token | Test accuracy token | Test ejemplos |
|---|---:|---:|---:|
| language-recognition | 9,76% | 13,95% | 86 |
| syntax (proxy de orden) | 56,10% | 56,21% | 74 |
| context (proxy intrafrase) | 54,82% | 49,57% | 13 |
| comprehension (cloze proxy) | 38,22% | 40,49% | 74 |
| generation (continuación proxy) | 49,48% | 48,33% | 74 |

La identificación de idioma está muy por debajo de un resultado aceptable: 13,95% top-1 en test para 20 clases. Las otras métricas son exactitud de token bajo teacher forcing, no puntuaciones de comprensión semántica ni de calidad narrativa. El modelo presenta sobreajuste/limitación de generalización y requiere un baseline robusto y un rediseño de objetivos.

## Limitaciones del piloto

1. El corpus cubre 20 idiomas base y cero variantes regionales supervisadas.
2. Morfología, semántica, traducción y regional-variant no fueron entrenadas.
3. Syntax, context, comprehension y generation se construyen con señales automáticas débiles; no son etiquetas expertas.
4. El motor actual utiliza el mismo objetivo autoregresivo genérico para siete tareas; separar matrices por tarea no crea objetivos especializados.
5. El tamaño del piloto es únicamente una prueba de integración y aprendizaje CPU, no un entrenamiento final.

## Correcciones prioritarias

- Añadir baseline de mayoría y baseline léxico/heurístico para reconocimiento de idioma; medir macro-F1 y matriz de confusión por clase.
- Mejorar la identificación de idioma con balance por clase, ejemplos de longitud variable y particiones por documento/origen; evitar que plantillas o pistas triviales filtren la etiqueta.
- Definir pérdidas y decodificadores específicos por tarea antes de etiquetar una capacidad como aprendida.
- Incorporar corpus con anotación morfológica/sintáctica y pares paralelos con licencias verificadas; no inferir traducción desde frases monolingües.
- Mantener splits independientes por documento/obra y evaluar generalización por fuente y variante.
- Ampliar cobertura con adquisición autorizada de los diez idiomas ausentes y fuentes separadas para las variantes regionales.

## Estado de los otros frentes en la misma ejecución

En la última consulta de GitHub Actions, ambos jobs seguían activos y sin fallos reportados:

- Multilingual Classics: adquisición CC0 exact-locale completada; paso activo de entrenamiento/evaluación del piloto de siete tareas.
- ELTeC/MOT/Tamil: adquisición ELTeC rumano completada; paso activo de adquisición de los ocho idiomas MOT. Tamil y entrenamiento conjunto aún no completados.

Los jobs activos no se han modificado ni cancelado. Los logs de ejecución todavía no estaban disponibles para descarga, por lo que no se atribuyen conteos ni checkpoints a esos frentes.

## Puerta de aceptación para integrar modelos

No integrar como modelo candidato hasta que cada frente aporte: manifiesto y procedencia/licencia por documento, conteos por idioma y variante, splits sin fuga, checkpoint verificable, baseline, métricas dev/test por tarea y revisión de calidad. La cobertura de 30/30 idiomas y 97/97 variantes debe demostrarse por adquisición y evaluación, no inferirse del catálogo.
