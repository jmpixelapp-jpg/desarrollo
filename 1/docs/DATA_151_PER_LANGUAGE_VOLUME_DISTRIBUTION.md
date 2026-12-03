# DATA-151 — distribución de volumen por idioma

**Área:** Carpeta 1  
**Rama:** `main`  
**Estado:** implementación y pruebas añadidas; CI pendiente de cierre.

## Objetivo

Evitar que el indicador de cobertura 30/30 oculte desequilibrios importantes de volumen. Un idioma con una fila no aporta la misma cantidad de señal estadística que otro con varios miles, aunque ambos tengan datos.

## Métricas

El resultado de `prepareAndTrainExternalCorpusProfiles` añade `coverage.recordVolume`:

- `minimumPerLanguage`, `medianPerLanguage`, `maximumPerLanguage` y `averagePerLanguage`.
- Número de idiomas que alcanzan al menos 100, 1.000, 2.000 y 4.000 registros.
- Recuento individual existente `recordsByLanguage`, sin eliminarlo ni resumirlo.

Las bandas son descriptivas; no cambian el gate, no rechazan idiomas ni constituyen umbrales de calidad lingüística. La etiqueta de cobertura 30/30 sigue indicando presencia de al menos una fila en cada idioma solicitado, no suficiencia o equilibrio.

## Privacidad y procedencia

Las métricas se calculan sobre los conteos ya verificados por el lector y el entrenador. No añaden texto, ID, contribuyente, hash por oración ni datos personales. El corpus, manifiesto, informe y perfil siguen privados.

## Pruebas

La suite de pipeline comprueba los cuatro extremos y bandas con una muestra de una fila por idioma, y vuelve a verificar que una selección parcial de dos idiomas no se etiqueta como 30/30.


## Evidencia CI inicial

- Carpeta 1 [#47032177726](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47032177726): `success`; type-check/build, suite **1.779/1.779 PASS**, auditorías y preflight aprobados.
- Integración cruzada [#47032177782](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47032177782): `success`; builds/suites de las tres áreas, auditoría QA y pruebas reales de integración completadas.


## Validación adicional — CI #47033284770

Carpeta 1 volvió a cerrar `success` con type-check/build, **1.779/1.779 pruebas PASS**, auditoría de los 30 paquetes propios, verificación de muestras y preflight. El resultado del ensayo real Tatoeba permanece en un paso independiente y no se infiere de este CI.
