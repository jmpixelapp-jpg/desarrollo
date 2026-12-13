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

## Estado

Este commit añade un candidato experimental. Aún no hay resultado de entrenamiento atribuible a v1.3. Solo se considerará avance de aprendizaje si el workflow termina, el recibo demuestra su consumo real, supera la puerta de calibración y las métricas reservadas se comparan con el mismo baseline. No se cambia la elegibilidad de producción ni se declara mejora de comprensión.
