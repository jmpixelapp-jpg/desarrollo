# DATA-222 — auditoría del entrenamiento neuronal DATA-30 (8 de diciembre de 2026)

**Área:** 2 — DATA-30  
**Rama de trabajo:** `data30/verified-neural-smoke-audit-2026-12-08`  
**Base inspeccionada:** `main` en `c28cf0d1558c7f7834310cdbc9e562bcee6a549a`  
**Alcance:** verificación documental del smoke de lenguaje autoregresivo y sus dependencias. No modifica corpus, checkpoints ni ramas de otros colaboradores.

## Evidencia inspeccionada

- Último commit de `main`: [c28cf0d](https://github.com/jmpixelapp-jpg/desarrollo/commit/c28cf0d1558c7f7834310cdbc9e562bcee6a549a), que añade los cambios del adaptador Common Voice a los disparadores del workflow.
- Ejecución CI: [DATA-30 autoregressive neural LM smoke training #11](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48111168631), ejecución **48111168631**, finalizada con `success`.
- Job: `train-and-evaluate-data77-only`, job ID `147636270727`.
- Pasos CI observados: instalación de dependencias de Áreas 2 y 3, build de contratos del área 3, entrenamiento de dos candidatos, verificación de calibración/evaluación/generación y limpieza de artefactos privados.

## Resultado real del smoke

| Métrica | Resultado observado |
|---|---:|
| Documentos de entrenamiento | 457 |
| Documentos de calibración | 187 |
| Candidatos entrenados y comparados | 2 |
| Idiomas con generación comprobada | 30/30 |
| Cobertura de pares idioma/variante en calibración y test | 97/97 |
| Mejor cross-entropy macro de calibración | 4,048305 |
| Exactitud siguiente carácter en calibración | 17,5425 % |
| Cross-entropy en holdout | 4,170724 |
| Perplexity en holdout | 64,7623 |
| Exactitud siguiente carácter en holdout | 17,16 % |
| Targets desconocidos en holdout | 156 |
| Elegible para producción | **No** |

La selección favoreció `baseline-v0.2` frente a `expanded-vocabulary-context-v0.3` usando exclusivamente calibración. La configuración seleccionada fue vocabulario 2.048, embedding 8, hidden 16, contexto 8, dos épocas, learning rate 0,035 y 16.000 muestras máximas.

**Interpretación correcta:** CI demuestra que el entrenamiento experimental se ejecutó y que el modelo pudo generar al menos un carácter en cada idioma base. La exactitud de siguiente carácter de 17,16 % en holdout y la perplexity 64,76 muestran que el modelo sigue siendo una línea base débil. La generación por idioma no prueba competencia lingüística, comprensión, razonamiento ni calidad de las 97 variantes.

## Brecha de adquisición externa detectada

El workflow #11 declara explícitamente que entrena **DATA-77 only**. Aunque `train-neural-character-language-model.mjs` tiene una ruta opcional para Tatoeba CC0 y otra para paquetes externos con revisión de derechos, el workflow de smoke inspeccionado no configura:

- `COMPRENSION30_TATOEBA_PREPARED` y `COMPRENSION30_TATOEBA_REPORT`;
- `COMPRENSION30_EXTERNAL_PACKAGE`.

Por tanto, esta ejecución no acredita que Common Voice, Tatoeba ni Wikisource hayan aportado ejemplos al entrenamiento. El smoke no debe presentarse como entrenamiento con corpus externos. La evidencia de Tatoeba CC0 y su recibo de adquisición son independientes y deben conectarse a una ejecución posterior con artefactos privados, manifiesto y hashes verificados.

## Dependencia técnica a resolver

El trainer de Área 2 importa contratos y utilidades desde `3/dist` y `3/scripts`. El workflow compila Área 3 antes de entrenar. Esto funciona en CI, pero significa que el entrenamiento de Área 2 no es actualmente autónomo respecto de la compilación de Área 3. No se cambia esa frontera en esta auditoría para evitar duplicar contratos ni alterar el trabajo de otros colaboradores.

## Próximas acciones verificables

1. Conectar el recibo y paquete privado Tatoeba CC0 ya aprobado al flujo de entrenamiento; no publicar texto ni identificadores privados.
2. Incorporar una fuente externa adicional solo tras validar licencia por obra/release y procedencia; Wikisource conserva revisión y licencia fijadas por página. PleIAs continúa bloqueado para adquisición de texto por el límite del lector de row-groups documentado en el registro.
3. Reportar ejemplos reales por idioma y tag, fuente, partición y tarea; no contar un tag si solo existe metadata o un perfil vacío.
4. Aumentar la capacidad del modelo mediante experimentos reproducibles y selección en calibración, conservando el test sellado para evaluación final.
5. Mantener las etiquetas débiles separadas de gold humano y abstenerse de declarar producción hasta mejorar métricas macro y contar con evaluación independiente adecuada.
6. Ejecutar build, pruebas y workflow tras cada cambio de código y registrar IDs de ejecución y resultados.

## Límites de esta entrega

Esta auditoría **no** ejecutó localmente npm, no descargó corpus, no realizó una nueva época de entrenamiento ni publicó un checkpoint. Se basa en el workflow y sus logs de GitHub Actions indicados arriba. No se declara ningún avance adicional de adquisición o entrenamiento. El próximo paso técnico es enlazar una fuente externa aprobada al trainer y ejecutar un nuevo job con evidencia por idioma/variante.

---
