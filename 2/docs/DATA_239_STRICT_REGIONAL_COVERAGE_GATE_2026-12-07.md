# DATA-239 — Cierre estricto de cobertura regional 97 variantes

Fecha: 2026-12-07  
Rama: `work/data30-strict-regional-gate-20261207`  
Base de integración: `work/data30-neural-engine-main-20261206`

## Hallazgo corregido

El gate de lanzamiento DATA-30 exigía que la tarea `regional-variant` contuviera al menos un tag regional observado. Ese requisito permitía pasar el preflight aunque faltaran 66 de los 67 tags regionales del registro. También excluía la tarea regional del control de cobertura de los 30 idiomas base.

## Cambio

El gate ahora exige simultáneamente:
1. las nueve tareas activas;
2. cobertura de los 30 idiomas base en origen y destino para las nueve tareas;
3. los 67 tags regionales exactos del registro canónico en origen y destino de `regional-variant`;
4. etiquetas `language-recognition` iguales al idioma base de origen;
5. etiquetas `regional-variant` iguales al tag BCP-47 exacto de origen;
6. evidencia documental PD/CC0, URL HTTPS, SHA-256, supervisión específica y partición train.

El resumen distingue recuentos regionales de origen y destino y declara el objetivo exacto de 67. El gate continúa devolviendo `READY_FOR_ENGINE_PREFLIGHT_NOT_TRAINED`: superar la auditoría no significa que se haya entrenado un checkpoint.

## Pruebas añadidas/actualizadas

- Fixture completo: 30 idiomas por tarea y 67 tags regionales exactos en origen y destino.
- Fixture con destinos colapsados: debe fallar la cobertura 30/30.
- Fixture con un tag regional omitido: debe fallar la cobertura 67/67.

## Alcance

Esta corrección no crea datos, no inventa variantes, no descarga corpus y no inicia entrenamiento. Evita que el sistema anuncie preparación completa cuando la cobertura regional es parcial.

## Próximos pasos

- [ ] Ejecutar la suite DATA-30 en CI.
- [ ] Ejecutar el gate sobre el dataset real generado desde fuentes PD/CC0 verificadas.
- [ ] Resolver los huecos reales de adquisición antes de permitir el preflight.
- [ ] Mantener por separado cobertura de datos, calidad de anotación y resultados de entrenamiento.
