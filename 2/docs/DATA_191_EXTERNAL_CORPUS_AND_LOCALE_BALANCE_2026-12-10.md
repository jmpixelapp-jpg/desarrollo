# DATA-191 — adquisición externa y experimento de balance de locales

**Fecha de registro:** 2026-12-10  
**Área:** exclusivamente `2/` — DATA-30  
**Estado:** adquisiciones MASSIVE/Tatoeba verificadas; balance estricto, suavizado 0,25 y 0,10 comparados con baseline. Exponente 0,25 seleccionado como predeterminado experimental por métricas de validación.

## 1. MASSIVE 1.1 — adquisición y entrenamiento neuronal real

Ejecución base con `inverse-sqrt`: [Actions 48589682305](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48589682305).

- Archivo oficial CC BY 4.0 adquirido: 40.251.390 bytes; SHA-256 `4cba5faa11c71437928e17cb1b9b3d8b8e727e7ea363a3a9a8045e19c0491577`.
- 479.109 registros conservados en staging privado.
- Particiones originales: 333.906 train, 58.957 validation y 86.246 test.
- 29 locales exactos y 28 idiomas base; no se inventan los tags checo ni ucraniano, que no están en MASSIVE.
- Clasificador neuronal auxiliar de 60 intenciones; no es un modelo de comprensión narrativa.

**Baseline `inverse-sqrt`:** exactitud test 43,4385 %, macro-F1 test 39,3017 %, cross-entropy test 2,18724. Test no utilizado para optimización.

## 2. Balance jerárquico estricto — comparación y decisión

Ejecución completada: [Actions 48590858072](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48590858072).

Manteniendo el mismo archivo, particiones, semilla, arquitectura y presupuesto:

| Métrica de test | inverse-sqrt | hierarchical estricto |
|---|---:|---:|
| Exactitud | 43,4385 % | 43,3249 % |
| Macro-F1 | 39,3017 % | 39,0468 % |
| Cross-entropy | 2,18724 | 2,19795 |

El balance estricto mejora el macro-F1 de 19 de 28 idiomas base, pero lo reduce en 9; el mayor retroceso está en chino (macro-F1 por idioma: -0,0867). El resultado global también empeora. **No se acepta el modo estricto como mejora predeterminada.** Permanece disponible para experimentos controlados.

## 3. Tatoeba CC0 — re-adquisición pública

Ejecución completada: [Actions 48591436414](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48591436414).

- Export oficial `sentences_CC0.csv`, CC0-1.0, 41.873.598 bytes.
- 86.954 frases admitidas en 20 idiomas base; 475.361 filas rechazadas; cero duplicados textuales.
- SHA-256: `93b98ffd37a3cf122fc7737831bea294c0f0bcee0339ad202a9fb5f43634596f`.
- 10 idiomas base no están presentes en este export: el, fa, id, ko, ro, ta, th, tr, ur y vi.
- En/Fr/Ru/Bn representan 85.995 frases (98,90 % del total). El resto de idiomas tiene volumen muy reducido; por ejemplo, cs=4, uk=393, zh=1 y ar=2.
- El snapshot vuelve a etiquetarse `2026-12-08` y conserva el mismo hash que el recibo previo. Es una re-descarga del mismo snapshot fijado, no una publicación más reciente.
- El corpus es de frases cortas; no debe contarse como corpus narrativo largo ni como cobertura de variantes regionales. Las frases sin tag regional explícito se conservan como tag base y no se expanden a 97 variantes.

La unión histórica de MASSIVE (28 idiomas base) y Tatoeba (20) representa los 30 idiomas base, pero **no demuestra las 97 variantes** ni la disponibilidad de suficiente material narrativo por idioma.

## 4. Mejora de integridad del importador

Se añadió `collectBoundedResponseBody`: la descarga Tatoeba limita bytes durante la lectura del stream, incluso cuando falta o es incorrecto `Content-Length`. Se rechazan cuerpo vacío, límite inválido y sobrepaso del máximo. La prueba cubre cuerpo válido, exceso de bytes y cuerpo vacío. El flujo de adquisición terminó con éxito tras el cambio.

## 5. Experimento de balance suavizado

El balance estricto dividía por completo el peso de una lengua entre sus locales observados y penalizaba demasiado al chino en esta muestra. Se incorporó `hierarchical-shrinkage`, que usa exponente 0,25 para reducir parcialmente la influencia de idiomas con varias variantes sin dividirla completamente:

```text
peso bruto = 1 / (conteo_del_locale × variantes_observadas_del_idioma ^ 0,25)
```

Se mantiene la normalización a media 1. La opción estricta usa exponente 1; `inverse-sqrt` continúa disponible como baseline. La nueva ejecución [Actions 48592269899](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48592269899) debe aportar métricas antes de aceptar el cambio como mejor que el baseline.

### Resultado del balance suavizado 0,25

Ejecución completada: [Actions 48592269899](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48592269899).

Con los mismos 333.906 ejemplos de entrenamiento, splits, semilla, arquitectura y evaluación:

| Métrica | inverse-sqrt | hierarchical-shrinkage 0,25 |
|---|---:|---:|
| Validación accuracy | 42,5751 % | 42,9075 % |
| Validación macro-F1 | 39,0490 % | 39,4880 % |
| Validación cross-entropy | 2,21938 | 2,20986 |
| Test accuracy | 43,4385 % | 43,5452 % |
| Test macro-F1 | 39,3017 % | 39,4245 % |
| Test cross-entropy | 2,18724 | 2,18102 |

El resultado global de 0,25 supera modestamente al baseline en las tres métricas de test y en validación. La mejora de macro-F1 de test es +0,1228 puntos porcentuales; no debe exagerarse. Por idioma base, subió el macro-F1 en 17 de 28 idiomas y cayó en 11. Chino sigue siendo el retroceso mayor: -0,02338 de macro-F1 y -0,02421 de accuracy frente al baseline. El balance estricto había caído -0,08666 de macro-F1 chino. No se ha usado el test para seleccionar hiperparámetros.

Por esta razón, 0,25 queda como experimento reproducible y evidencia positiva de mejora global moderada, no como solución universal. ### Comparación adicional: exponente 0,10

Ejecución completada: [Actions 48593314572](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48593314572).

| Métrica | inverse-sqrt | shrinkage 0,25 | shrinkage 0,10 |
|---|---:|---:|---:|
| Validación accuracy | 42,5751 % | 42,9075 % | 42,6005 % |
| Validación macro-F1 | 39,0490 % | 39,4880 % | 39,4175 % |
| Validación cross-entropy | 2,21938 | 2,20986 | 2,22141 |
| Test accuracy | 43,4385 % | 43,5452 % | 43,1962 % |
| Test macro-F1 | 39,3017 % | 39,4245 % | 39,1863 % |
| Test cross-entropy | 2,18724 | 2,18102 | 2,19047 |

El exponente 0,10 no supera al 0,25 en ninguna de las tres métricas globales de validación; por tanto, se conserva 0,25 como predeterminado. La ejecución 0,10 también queda por debajo del baseline en las tres métricas de test. Test solo informa generalización después de seleccionar por validación; no intervino en la elección.

El exponente 0,25 mejora modestamente el promedio global, pero no todos los idiomas. Se mantiene como experimental, sujeto a revisión específica de chino y evaluación por cada locale.

## Límites y próximos pasos

1. Mantener 0,25 como configuración predeterminada experimental; mejorar específicamente el rendimiento de chino sin usar el test para seleccionar pesos.
2. Aumentar el volumen de las lenguas débiles usando fuentes públicas sin credenciales y con licencia revisada por obra; no depender de Common Voice MDC porque el flujo privado exige una clave.
3. Mantener separación entre clasificación de intenciones, perfiles de superficie lingüística y modelo autoregresivo/subword. Ninguna de estas métricas, por sí sola, acredita comprensión semántica o narrativa.
4. Medir presencia y volumen por cada uno de los 97 tags; no inferir variantes a partir de un tag base.
5. Mantener texto, modelos y staging privados; publicar solo recibos agregados y modelos derivados atribuidos.
