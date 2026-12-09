# DATA-223 — Resultado de entrenamiento externo y ablación controlada

**Fecha:** 2026-12-09  
**Área:** 2 — DATA-30 / motor neuronal propio  
**Workflow:** [run 48288390779](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48288390779)  
**Job:** 148249214649  
**Commit evaluado:** dc3aadb1bb21c96967fa50781a201d983f6ca46a

## Resultado operativo

La ejecución terminó correctamente. Adquirió y validó los corpus externos y completó el entrenamiento autoregresivo, la comparación controlada, las comprobaciones de generación y la limpieza del staging privado.

- DATA-77 propio: 457 documentos.
- Tatoeba CC0: 86.954 documentos, 20 idiomas base.
- Wikisource: 35 documentos, 30 idiomas base; 34 transcripciones CC BY-SA 4.0 y 1 CC BY-SA 3.0.
- Total: 87.446 documentos de entrenamiento.
- Cobertura de entrenamiento: 30 idiomas base y 97 variantes.
- Evaluación reservada: 5.000 muestras.
- Generación mecánica: 30/30 idiomas.
- Calibración y evaluación: 30 idiomas / 97 variantes.
- Los textos externos se mantuvieron en staging privado y solo en train; no se incorporaron al corpus original DATA-30 ni al holdout.

## Ablación con control

El mismo seed, hiperparámetros seleccionados y holdout se aplicaron a ambos modelos. El baseline se entrenó solo con los 457 documentos DATA-77 propios. El modelo aumentado utilizó esos 457 más Tatoeba y Wikisource.

| Métrica en holdout | DATA-77 propio | DATA-77 + Tatoeba + Wikisource |
|---|---:|---:|
| Documentos train | 457 | 87.446 |
| Cross-entropy | 4,17451 | 3,92408 |
| Perplejidad | 65,0080 | 50,6065 |
| Exactitud siguiente carácter | 16,82 % | 20,78 % |
| Objetivos desconocidos | 153 | 254 |

Deltas del modelo aumentado frente al baseline:
- Cross-entropy: −0,25043 (menor es mejor).
- Perplejidad: −14,40150 (menor es mejor).
- Exactitud siguiente carácter: +3,96 puntos porcentuales.
- Objetivos desconocidos: aumentan de 153 a 254; la ampliación de vocabulario/cobertura no elimina todos los caracteres desconocidos.

El candidato seleccionado por calibración fue `baseline-v0.2` (vocabulario 2.048, contexto 8, embedding 8, hidden 16, 2 épocas, seed 30120826). El candidato `expanded-vocabulary-context-v0.3` no fue seleccionado: obtuvo peor macro cross-entropy de calibración (4,26061 frente a 3,91173), aunque redujo el unknown-target-rate. Por tanto, no se cambió el candidato ganador solo por aumentar vocabulario.

## Interpretación y límites

Esta ablación muestra una mejora de predicción de caracteres en este holdout concreto al añadir los corpus externos al entrenamiento, bajo el diseño y configuración indicados. No demuestra por sí sola comprensión narrativa, razonamiento general, calidad humana, robustez fuera de muestra ni preparación para producción.

Se mantienen `humanGold=false` y `productionEligible=false`. Los 30/30 controles de generación solo acreditan que se generó una salida mecánica por idioma, no que la salida sea correcta o fluida.

## Próximos trabajos en paralelo

1. Añadir corpus CC0 o de dominio público con importación verificable para los 10 idiomas ausentes de Tatoeba, priorizando griego, farsi, indonesio, coreano, rumano, tamil, tailandés, turco, urdu y vietnamita.
2. Ampliar documentos narrativos por idioma y variantes con límites de equilibrio por idioma/variante, sin inferir etiquetas regionales.
3. Añadir evaluación lingüística por idioma/variante y conjuntos reservados de mayor tamaño; medir unknown-target-rate además de cross-entropy y exactitud.
4. Mejorar el candidato de arquitectura/tokenización con calibración, sin tocar el holdout para elegir hiperparámetros.
5. Mantener clasificación MASSIVE como tarea auxiliar separada; no mezclar sus etiquetas de intención con comprensión narrativa.
6. Continuar con adquisición, normalización Unicode, deduplicación, trazabilidad y controles de licencias en paralelo.

## Evidencia de CI

- Entrenamiento comparativo: [48288390779 — success](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48288390779).
- Integración entre áreas 2 y 3: [48288391098 — success](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48288391098).
- Staging privado de Tatoeba, Wikisource y reportes de entrenamiento eliminado al finalizar el job.
- No se requieren secretos para el flujo principal Tatoeba + Wikisource.
