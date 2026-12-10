# DATA-188 — presupuesto de muestras neuronal igual por idioma base

Fecha: 10 de diciembre de 2026  
Ámbito: exclusivamente carpeta `2/`  
Estado: implementación y pruebas añadidas; pendiente de CI y de repetir el barrido 4/8 con el nuevo muestreo.

## Problema medido

El smoke DATA-77 anterior había repartido muestras por tag exacto con una cuota global uniforme por locale. Aunque los cuatro candidatos recibían exactamente la misma distribución entre sí y los 97 tags tenían muestras, el total agregado por idioma base no era uniforme:

- mínimo: 64 muestras por idioma;
- máximo: 148 muestras por idioma;
- relación máximo/mínimo: 2,3125;
- total: 2.364 muestras.

El desequilibrio aparecía porque algunos idiomas poseen más tags exactos y, por ello, sumaban más cuotas de locale. La comparación entre candidatos era justa entre modelos, pero el conjunto de entrenamiento todavía daba más exposición a determinados idiomas.

## Solución implementada

Nuevo módulo: `scripts/balanced-neural-sampling.mjs`.

1. Agrupa las colas de muestras por idioma base y variante exacta.
2. Cada cola exacta ya llega intercalada por fuente (original del proyecto, CC0 o fuente licenciada validada).
3. Calcula las ventanas únicas disponibles en cada idioma, respetando el máximo por tag.
4. Determina una cuota idéntica para cada idioma: el mínimo entre el presupuesto global por idioma y la disponibilidad del idioma menos representado.
5. Dentro de cada idioma reparte esa cuota por turnos entre sus tags exactos.
6. No repite ventanas, no duplica documentos y no infla una lengua con texto sintético.

Se aplica al mismo tiempo a:
- modelo autoregresivo de caracteres;
- BPE-MLP;
- Transformer causal de contexto 4;
- BPE-MLP de contexto 8;
- Transformer causal de contexto 8.

El informe privado registra `samplesByLanguage`, `samplesByLocale`, `samplesBySource` y `samplesByLocaleAndSource`. La comparación entre candidatos ahora exige la misma distribución por idioma base y fuente además de las 97 variantes exactas.

## Pruebas añadidas

`tests/balanced-neural-sampling.test.mjs` comprueba:
- exactamente 30 idiomas y 97 tags;
- cuota total idéntica por idioma, pese a diferentes disponibilidades regionales;
- todos los tags reciben ventanas cuando el presupuesto y la disponibilidad lo permiten;
- selección determinista y sin repetir IDs de ventana;
- si un idioma tiene menos datos únicos, todos se limitan al mismo mínimo;
- rechazo cuando una lengua no tiene ninguna ventana única utilizable.

`tests/neural-character-locale-sampling.test.mjs` y `tests/neural-subword-language-model.test.mjs` verifican también la cuota igual por idioma en los entrenadores integrados.

## Criterio y límites

La cuota común es dinámica: aumenta cuando se incorporan ventanas reales adicionales a los idiomas que actualmente limitan el mínimo. La solución no crea nuevas escrituras ni adjudica cobertura de 97 variantes por inferencia. Si un tag exacto carece de material propio, el informe conserva esa carencia; el muestreador no fabrica ejemplos para ocultarla.

El resultado context4/context8 ya documentado en DATA-187 se obtuvo antes de este ajuste y por eso es exploratorio/preliminar. Se debe repetir el smoke, la calibración y la evaluación held-out después de que CI valide DATA-188. No se debe seguir usando aquel ranking como elección vigente del checkpoint hasta repetir la comparación con el presupuesto ahora equilibrado.

## Registro de cambio

- Añadido `balanced-neural-sampling.mjs`.
- Integrado en las rutas character, BPE-MLP y Transformer.
- Añadidas métricas por idioma base a los modelos y a los informes.
- La selección de candidatos exige distribución idéntica y equilibrada por idioma.
- El ejecutor externo requiere también este gate antes de aceptar el recibo del entrenamiento.
- Cambios limitados a `2/`; sin fusión y sin promoción a producción.
