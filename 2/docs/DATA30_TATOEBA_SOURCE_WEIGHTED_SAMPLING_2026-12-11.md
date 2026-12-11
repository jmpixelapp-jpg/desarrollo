# DATA-30 — muestreo ponderado por fuente para convertir corpus CC0 en actualizaciones útiles

**Fecha:** 2026-12-11  
**Ámbito:** exclusivamente `2/`  
**Estado:** implementación y pruebas unitarias añadidas; CI y comparación del modelo ponderado pendientes.  
**Fuentes:** Tatoeba CC0 fresco y corpus originales autorizados del proyecto; IndicCorpV2 continúa con peso por defecto 1.

## Cuello de botella observado

En la ejecución experimental con Tatoeba e IndicCorpV2:

- Se prepararon y admitieron 86.954 frases de Tatoeba CC0.
- El modelo autoregresivo consumió 976 objetivos de Tatoeba entre 94.175 actualizaciones.
- BPE-MLP y Transformer consumieron 601 objetivos de Tatoeba entre 43.200 actualizaciones cada uno.
- IndicCorpV2 incorporó 13.607 documentos, pero solo aportó 226 objetivos al modelo de caracteres y 119 a cada modelo BPE.

La causa era estructural: el selector intercalaba una muestra de cada ID de fuente por locale. Cada suplemento del proyecto compite como fuente separada con una colección externa mucho mayor; por tanto, el tamaño real del corpus no se reflejaba en la proporción de gradientes.

## Cambio experimental

Se añade `weighted-source-sampling.mjs`, que ofrece intercalado determinista por fuente con multiplicadores enteros acotados de 1 a 8.

Para el experimento inicial se asigna a Tatoeba CC0 un peso de **4**; todas las demás fuentes conservan peso **1**. El peso se aplica:

1. Al seleccionar documentos que entrenan el vocabulario del tokenizador BPE.
2. Al construir los objetivos del modelo autoregresivo de caracteres.
3. Al construir los objetivos de BPE-MLP y Transformer.

La ponderación solo cambia el orden/proporción de selección **dentro de un locale que ya tiene cuota**. No aumenta el techo por idioma, variante, locale ni el presupuesto total; no duplica textos, no infiere variantes y no toca calibración ni test. Las mismas reglas de hash, CC0, procedencia, train-only y exclusión de solapamientos continúan en vigor.

El recibo de cada modelo conserva `sourceSampleWeights` y muestras realmente consumidas por fuente, locale y combinación locale-fuente. Así se puede comprobar si el peso movió gradientes, no solo el catálogo.

## Comparación exigida

La rutina conserva el candidato anterior de 48.000 muestras como referencia y añade `expanded-external-feed-weighted-v0.6` con techo de 96.000 muestras y ponderación Tatoeba 4:1.

La última ejecución externa no ponderada (recibo DATA-30 del 2026-12-11) midió 5.000 objetivos retenidos:

- v0.5 sin ponderar: cross-entropy 3,566627; perplexity 35,396991; accuracy 0,1966; 3,093396 bits/byte.
- v0.3 de referencia: cross-entropy 3,780098; perplexity 43,820345; accuracy 0,1854; 3,278543 bits/byte.

Estos valores son la línea de comparación previa, no el resultado de v0.6. La siguiente ejecución debe acreditar el nuevo conteo de Tatoeba por optimizador, comparar v0.6 con la referencia sobre los mismos textos retenidos y aplicar la barrera robusta a las 97 variantes. También debe revisar por idioma los bits por byte y cualquier regresión, especialmente en locales con poco material.

## Pruebas añadidas

- El helper verifica reparto determinista, multiplicadores acotados y ausencia de duplicados.
- El modelo de caracteres verifica que 100 objetivos de un locale sigan siendo 100 y se distribuyan 20/80 entre fuente propia y Tatoeba con peso 4.
- BPE-MLP y Transformer comprueban el mismo reparto y registran los multiplicadores aplicados.
- El tokenizador comprueba que su límite de documentos por idioma permanece constante mientras cambia la proporción entre fuentes.

**No se declara todavía una mejora de calidad debida a la ponderación.** Se considerará útil solo si CI confirma el consumo real y la evaluación retenida/calibración demuestra que aumentar el peso CC0 no degrada la robustez por variante ni el rendimiento de los idiomas con menor cobertura.
