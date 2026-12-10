# DATA-30 — resultados de corpus externos y entrenamiento real (2026-12-10)

## 1. Adquisición y cabeza semántica auxiliar MASSIVE 1.1

<https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48448275688>

El workflow público terminó correctamente, sin secretos ni claves API:

- Archivo oficial MASSIVE 1.1; licencia CC BY 4.0 y atribución conservada.
- SHA-256 del archivo: `4cba5faa11c71437928e17cb1b9b3d8b8e727e7ea363a3a9a8045e19c0491577`.
- 479.109 registros adquiridos; 355.117.899 bytes preparados.
- 29 locales exactos y 28 idiomas base; MASSIVE no cubre checo ni ucraniano.
- 333.906 ejemplos reales de entrenamiento para 60 clases de intención.
- El test conserva su partición original y no se usa para optimización.
- El modelo y el informe agregado se publicaron como artefacto de Actions; el texto bruto se eliminó del runner.

| Métrica de test | Cabeza neuronal | Baseline mayoritario |
|---|---:|---:|
| Accuracy | 43,44% | 7,03% |
| Macro-F1 | 0,3930 | 0,00223 |

La mejora sobre el baseline es clara para esta tarea auxiliar de intención. No debe interpretarse como comprensión narrativa, generación ni cobertura de las 97 variantes DATA-30. La accuracy absoluta y el macro-F1 siguen indicando trabajo pendiente.

## 2. Entrenamiento narrativo externo con Wikisource

<https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48447786653>

El workflow de derechos, adquisición y entrenamiento terminó correctamente:

- Tatoeba CC0 fijado: 86.954 documentos, 20 idiomas.
- Wikisource: 1.436 documentos, 30 lenguas base, 33 obras.
- Corpus original: 457 documentos.
- Total admitido por el pipeline autoregresivo: 88.847 documentos, 6.521.956 puntos de código Unicode.
- Se generaron 2.465 ejemplos narrativos externos, todos train-only, procedentes de 33 obras; el RNN narrativo consumió 6.151 ejemplos en total.
- El RNN narrativo conserva particiones separadas y evaluó 10.368 ejemplos; la cobertura del conjunto de evaluación declarado fue 30/30 idiomas y 97/97 tags.

**Limitación detectada:** en la ejecución anterior no existía recibo de muestras por procedencia. El número de documentos admitidos no demostraba cuántas muestras de Tatoeba llegaron a los gradientes del LM autoregresivo. No se debe afirmar que todo el corpus externo contribuyó efectivamente a ese modelo.

En las tareas narrativas supervisadas por etiquetas débiles, el recall positivo fue bajo en algunas tareas: memoria 0, causalidad 0,086 y evento 0,142. Por tanto, la cobertura no equivale a comprensión demostrada.

## 3. Corrección del muestreo del LM

Se corrigió `makeSamples` para intercalar las fuentes dentro de cada locale antes de aplicar la cuota. El entrenador ahora falla explícitamente si Tatoeba o Wikisource fue admitido pero no aporta ninguna muestra a los gradientes. La selección ahora es jerárquica:

1. cuota global por locale exacto idioma/variante;
2. intercalado determinista por fuente dentro de ese locale;
3. registro agregado de muestras por fuente, locale y locale+fuente.

Se añadió una prueba sintética que exige 10 muestras de cada una de dos fuentes en el mismo locale. La prueba de integración previa de carpeta 2/3 terminó con 3.060 pruebas generales, 1.435 pruebas de tokenizador y 19 de integración, todas correctas; la nueva prueba de procedencia se está ejecutando en la siguiente ronda.

## 4. Corrección del presupuesto BPE

El informe del entrenamiento externo anterior mostró cero fusiones BPE: el alfabeto de caracteres consumía todo el vocabulario de 2.048 entradas cuando la diversidad Unicode superaba el presupuesto. Se reservó capacidad explícita para 256 fusiones y se bajó la frecuencia mínima de pares a 2. En el smoke DATA-77 del commit `a8d2f68`, el tokenizador ya aprendió 256 fusiones con 1.533 caracteres, cubrió 30 idiomas y 97 variantes y tuvo 0 fallos de round-trip. Se añadió además una prueba con más puntos de código únicos que el presupuesto y texto repetido.

La nueva ejecución debe confirmar:
- fusiones aprendidas mayores que cero;
- round-trip exacto en test;
- tasa de respaldo byte por idioma/variante;
- compresión tokens/caracteres por idioma/variante.

El tokenizador aún no se usa para entrenar el LM autoregresivo; primero se debe validar su comportamiento y después entrenar un candidato subléxico comparable.

## 5. Estado de comparación autoregresiva

En smoke DATA-77, el baseline seleccionado obtuvo:
- test cross-entropy 4,41637;
- perplejidad 82,7954;
- precisión de siguiente carácter 12,28%.

Los dos candidatos alternativos experimentales fueron rechazados por la compuerta de no regresión en variantes. El baseline permanece como referencia. La siguiente ejecución con intercalado de fuentes y capacidad BPE reservada está en curso/cola; no se atribuye todavía mejora de pérdida a los cambios nuevos.

## 6. Próximos pasos prioritarios

1. Confirmar que el nuevo recibo del LM contiene muestras reales de Tatoeba y Wikisource en los locales que comparten con DATA-77.
2. Confirmar que el tokenizador BPE aprende fusiones y no depende exclusivamente de bytes/caracteres.
3. Entrenar un candidato con tokens subléxicos y compararlo contra el baseline en particiones idénticas, normalizando pérdida por carácter para que la comparación sea válida.
4. Mejorar los idiomas con menos datos externos: persa, tamil, portugués, italiano, chino, griego y otros; Common Voice MDC no se usa como dependencia porque requiere credenciales.
5. Mantener MASSIVE como cabeza supervisada auxiliar con CC BY 4.0 y no mezclarlo con el corpus literario ni con el LM genérico.
6. No promover modelos por accuracy global si empeoran los mínimos o macro métricas de idiomas/variantes.

Todos los artefactos detallados y textos fuente permanecen privados o se eliminan del runner. No se afirma preparación para producción ni comprensión certificada.
