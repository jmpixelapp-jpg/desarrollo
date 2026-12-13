# DATA-30 — experimento de dosis externa intermedia v1.3

**Fecha:** 2026-12-13  
**Ámbito:** `2/`  
**Cambios:** `fa378ff3e7093dfb3a163cdf84f8f3f53215f342` (candidato) y `734739a6395cf06cb6327a501768bf75f5e1a932` (guardas de consumo)

## Motivación

El entrenamiento ampliado anterior mostró que el candidato `family-balanced-external-feed-v1.1` consumió 11.622 muestras externas y falló la puerta de robustez por variante: 18/97 regresiones superiores a 0,02 y regresión máxima de 0,267. La distribución de capacidad v0.9 y la tasa de aprendizaje v1.2 tampoco resolvieron el problema.

El candidato moderado v0.5 pasó la puerta con 1.202 muestras externas, pero no explota bien la disponibilidad de Tatoeba e IndicCorpV2. Se añade un punto intermedio, no una sustitución del candidato de referencia.

## Cambio implementado

Nuevo candidato `family-balanced-external-feed-dose-v1.3`:

- Misma arquitectura del v1.1: vocabulario máximo 4.096, embeddings 8, hidden 16 y contexto 8.
- Mismo optimizador, tasa de aprendizaje 0,035, dos épocas y semilla 30120826.
- Mismo muestreador v6 por idioma base, familia de fuente y variantes.
- Tope de 1.600 muestras por idioma base, frente a 3.200 del v1.1.
- Presupuesto global máximo de 96.000 muestras y máximo 1.024 por variante.

La dosis por idioma se reduce a la mitad manteniendo el resto de condiciones constantes. El número real de muestras externas dependerá de la disponibilidad por idioma y se verificará en el recibo; no se presupone un valor. Se añadió una guarda ejecutable que exige 30 idiomas con 1–1.600 muestras por idioma, un total máximo de 48.000 muestras y presencia real de ambas familias de procedencia.

## Verificación del recibo

La guarda de dosis se extrajo a `verifyIntermediateExternalDose` para poder probarla aisladamente. Sus pruebas cubren el caso válido de 30 idiomas, falta de idioma, exceso del tope, inconsistencia del total, falta de una familia de fuente y códigos de idioma no canónicos. El entrenador entrega a la guarda la lista canónica de 30 códigos que ya utiliza para validar DATA-77, evitando aceptar 30 claves arbitrarias.

Commits adicionales:
- `3deda7e6eafd1bcff0fec4ac202093c163b90a90`: función pura para validar recibos.
- `b8cf408916ea2304c326a9faed256da0a1df0c1f`: integración en el entrenador.
- `a4a6139a66c07f55745e94bd4c45c31b332d9e01`: pruebas de aceptación y rechazo.
- `9fdd02ee3cf71ae50f48411d43a0b04cce16e825`, `c10c82377519dd41f8cb8f7188165cd2f5717b9b`, `186b20c0506f94bc17a54d2f144c0674338b42f1`: validación de los códigos canónicos y prueba negativa.

## Puertas de aceptación

El candidato pasa por la misma calibración completa en 30 idiomas y 97 variantes, la misma puerta de regresión por variante y la misma evaluación reservada que los candidatos anteriores. No se seleccionará por volumen de datos. Debe cumplir:

- Regresión superior a 0,02 en no más del 20 % de variantes.
- Ninguna regresión individual superior a 0,25.
- Regresión media del peor decil no superior a 0,1.
- Caída macro de exactitud de siguiente carácter no superior a 0,01.
- Métricas finitas y cobertura completa de las 97 variantes.

El conjunto reservado no se utiliza para seleccionar hiperparámetros.

## Ejecuciones disparadas

- [DATA-30 smoke autoregresivo](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49081385471).
- [Entrenamiento con Tatoeba CC0 fresca](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49081385491).
- [Integración Área 2–3](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49081385468).
- [Puerta de derechos Wikisource](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49081385506).
- [Integración de contratos entre áreas](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49081385521).

## Resultado real de la ejecución (artefacto 2026-12-13)

El workflow de adquisición y entrenamiento terminó correctamente: [run 49081385491](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49081385491). El artefacto privado publicado contiene el recibo agregado y los checkpoints; se eliminó el texto fuente y el área temporal al finalizar.

La ejecución sí entrenó y evaluó el candidato v1.3, pero **v1.3 no superó la puerta de robustez**:

| Candidato | Muestras optimizador | Externas licenciadas | Originales | Regresiones >0,02 | Máxima regresión | Entropía macro calibración | Exactitud macro calibración |
|---|---:|---:|---:|---:|---:|---:|---:|
| v1.3 dosis intermedia | 48.000 | 9.606 | 38.394 | 39/97 (40,21 %) | 0,81893 | 3,67101 | 17,60 % |
| v1.1 familia equilibrada | 84.511 | 11.622 | 72.889 | 18/97 (18,56 %) | 0,26651 | 3,46279 | 18,83 % |
| v0.7 capacidad, seleccionado | 94.175 | 1.202 | 92.973 | 9/97 (9,28 %) | 0,10191 | 3,36131 | 21,38 % |

El v1.3 fue rechazado por tres razones claras: 39 variantes superaron el umbral de regresión, la máxima regresión fue 0,81893 (límite 0,25) y la exactitud macro cayó 1,33 puntos porcentuales frente al baseline de calibración. Reducir a la mitad el tope por idioma no corrigió el problema; de hecho, el muestreador todavía consumió 9.606 muestras externas, porque el tope por idioma no equivale a un tope global externo.

El modelo finalmente seleccionado en esta ejecución fue `expanded-external-feed-capacity-v0.7`, con 1.202 muestras licenciadas en el modelo autoregresivo de caracteres. En el test reservado obtuvo entropía cruzada 3,49516, perplexity 32,95541, exactitud de siguiente carácter 19,68 % y 3,03141 bits/byte en 5.000 muestras, 30 idiomas y 97 variantes. La comparación con otros runs solo debe considerarse orientativa cuando no comparten exactamente la misma configuración y split.

**Aclaración de contabilidad:** el campo histórico `externalTrainingExamples` mide únicamente ejemplos de paquetes narrativos externos con derechos revisados (`externalPackagePath`), no Tatoeba ni IndicCorpV2. En esta ejecución vale cero para esa categoría, aunque el optimizador sí consumió 1.202 muestras licenciadas en el modelo seleccionado y 9.606 en el candidato v1.3. Para contabilizar el uso efectivo se deben leer `trainingSamplesBySourceFamily` y `trainingSamplesBySource`, no ese campo aislado.

## Decisión

No promover v1.3 ni aumentar todavía la dosis externa. El siguiente experimento debe modificar la asignación externa por idioma y por fuente (no solo el tope total por idioma), manteniendo una comparación pareada con idéntica arquitectura, semilla, calibración y test reservado. En particular, el registro de v1.3 demuestra que una dosis menor de muestras totales puede tener una fracción externa mayor y producir peores resultados. No se declara mejora global atribuible a v1.3.

## Estado actualizado

El workflow terminó correctamente y produjo un recibo de entrenamiento atribuible a v1.3. El candidato consumió 9.606 muestras externas, pero **falló la puerta de calibración y fue rechazado** (39/97 variantes con regresión superior a 0,02; regresión máxima 0,81893). El modelo seleccionado siguió siendo v0.7, con 1.202 muestras licenciadas. Por tanto, v1.3 constituye un experimento real y una evaluación negativa útil, no una mejora del aprendizaje ni un cambio de elegibilidad para producción. No se declara mejora de comprensión.
