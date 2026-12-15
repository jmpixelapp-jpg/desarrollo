# DATA-30 — consumo efectivo obligatorio en los 30 idiomas y 97 variantes

Fecha: 2026-12-15  
Rama: `data30/resumable-owned-neural-motor-20261215`

## Cambio implementado

El entrenamiento del motor neuronal independiente ahora valida el recibo de muestras consumidas por cada modelo (MLP subword y Transformer causal), no solo la presencia de idiomas y variantes en los documentos de entrada.

Al terminar cada entrenamiento exige:
- 30 idiomas base con al menos una muestra consumida por idioma;
- 97 etiquetas de variante exacta con al menos una muestra consumida por variante;
- que las claves consumidas coincidan exactamente con el registro canónico de 30 idiomas y 97 etiquetas (no basta con que haya 30/97 claves arbitrarias);
- que todos los contadores sean enteros positivos;
- que la suma por idioma y la suma por variante coincidan ambas con `training.samples` del modelo.

La prueba de integración del motor comprueba explícitamente esos contadores para ambos modelos y su reconciliación con el total de muestras entrenadas. Si una variante existe en el corpus pero el sampler no la utiliza, la ejecución falla y no publica un recibo de entrenamiento que aparente cobertura completa. Además, exige que los 30 idiomas base reciban exactamente el mismo número de muestras en cada modelo. El recibo informa el mínimo y máximo consumido por variante, sin imponer igualdad artificial entre variantes con distinta disponibilidad documental.

## Por qué importa

La cobertura del inventario documental no equivale a cobertura de entrenamiento. Este cambio convierte la cobertura de consumo real en una condición ejecutable del pipeline, reduciendo el riesgo de declarar 30/97 por la sola presencia de metadatos.

## Límites

La condición demuestra que cada idioma y variante aportó al menos una muestra en este entrenamiento. No demuestra equilibrio cuantitativo, competencia lingüística, comprensión semántica ni calidad suficiente para producción. El modelo continúa marcado como experimental y usa exclusivamente el corpus original de proyecto de DATA-30.

## Validación

Los cambios de código se registraron en:
- `5aedf95265c101d8880eb9eed6e4a1589748272a` — igualdad del número de muestras consumidas por idioma y métricas min/max por variante en el recibo.
- `d7273e60a54babae8b1d75ea296cf0f5b2ddb136` — regresión que exige igualdad de consumo entre los 30 idiomas.


- `74b4881f9a40722e0e391f8c4e33cb93d5edeea5` — guardia de cobertura consumida en el entrenador.
- `ceab4623e619d0c16eac4a3d3af2570feb6fc310` — prueba de integración para ambos modelos.

## Endurecimiento adicional (15-12-2026)

El commit `9b66483290996027e1190ce73d6800699f9adb94` hace que el recibo compare las claves con el registro exacto y reconcilie ambas sumas con el total real de muestras del modelo. El commit `8c8332904082e8c31958bb78a756223040dc0225` añade regresiones para conjuntos exactos, contadores enteros y sumas reconciliadas. Los commits `f35af6e1abd900139e693c29c4fa6cbecf1cf425` y `66974a560b8959b58ad1000163680ef95e2a2d9c` corrigen y fijan la forma canónica de las claves de variante (`idioma/etiqueta`) que utiliza el sampler. El commit `77bc41f5132e30c3ef5cef65767cf09c83d75886` añade el comando focalizado `npm run test:data30-neural-motor --prefix 2` para ejecutar directamente la prueba de integración del motor sin depender de filtrar toda la suite.

## Estado de validación

La integración de carpeta 2/3 y la integración de contratos aprobaron en el commit anterior `7bba7c4d2f36b62b192e4240a166e8e0b1358b47`. Los nuevos cambios generan una nueva ejecución y aún no se deben considerar validados.

Nota de CI: el workflow llamado `DATA-30 autoregressive neural LM smoke training` ejecuta `train-neural-character-language-model.mjs` con datos DATA-77 y variable privada COMPRENSION30; no ejecuta `train-data30-neural-motor.mjs` ni prueba el MLP/Transformer subword propio descrito aquí. La cobertura de este motor debe venir de la suite de pruebas de carpeta 2 o de un smoke workflow específico. No se atribuye el resultado DATA-77 a DATA-30.


## Priorización de adquisición externa y límites de la cobertura (15-12-2026)

La auditoría agregada de unión externa registrada el 08-12-2026 (`data30-external-corpus-union-coverage-2026-12-08.json`) confirma presencia de datos en los 30 idiomas base, pero no demuestra cobertura de las 97 variantes ni corpus narrativo apto para entrenar el motor literario. El alcance de MASSIVE 1.1 es clasificación de intención (479.109 registros aceptados; 28 idiomas base y 29 locales), no comprensión narrativa. Tatoeba CC0 registra 86.954 documentos en 20 idiomas: 5 con volumen de entrenamiento provisional, 15 de bajo volumen y 10 ausentes.

Prioridad de adquisición derivada de esa evidencia:
1. **Checo (`cs`) y ucraniano (`uk`)**: MASSIVE no aporta datos para esos idiomas; el registro actual depende de Tatoeba para presencia, con `cs` de bajo volumen y `uk` provisional.
2. **Diez idiomas ausentes en Tatoeba** (`el`, `fa`, `id`, `ko`, `ro`, `ta`, `th`, `tr`, `ur`, `vi`): ampliar con corpus escrito verificable y licencias compatibles; MASSIVE solo aporta clasificación de intención.
3. **Quince idiomas de bajo volumen en Tatoeba**: reforzar con textos escritos, no solo pares de frases.
4. **97 variantes exactas**: recopilar y contabilizar por etiqueta regional real; la presencia por idioma base no se extrapola a variantes.

No se convierte el inventario de clasificación de intención ni la presencia en una fuente en evidencia de entrenamiento narrativo. Antes de incorporar una nueva fuente, el intake debe registrar licencia, versión, procedencia, idioma/variante, integridad y particiones sin filtrar texto privado en los reportes.
