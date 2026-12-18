# DATA-30 — automatización de entrenamiento neuronal

## Cambio incorporado

Se creó el workflow independiente `.github/workflows/data30-neural-training.yml` en la raíz del repositorio para que el entrenamiento no espere a que terminen todas las pruebas de integración. Esta excepción de ubicación es necesaria porque GitHub Actions solo descubre workflows en `.github/workflows/`; el entrenador, los datos y esta documentación siguen dentro de `2/`. Se descartó el workflow independiente de prueba porque GitHub registró el evento, pero no creó jobs para él.

El workflow se ejecuta con pushes a `main` o ramas `codex/**` cuando cambian el entrenador, el modelo, el tokenizador, el almacén de checkpoints, el corpus propio o sus dependencias; también admite `pull_request` y `workflow_dispatch`. Los cambios solo documentales no vuelven a disparar entrenamiento.

## Qué ejecuta

Comando real:

```bash
npm run train:data30-neural-motor --prefix 2
```

Configuración inicial acotada para la prueba:

- Node.js 22.
- 3 épocas como máximo configurado.
- Presupuesto máximo configurado de 2.400 muestras.
- Entrenamiento externo desactivado por defecto; no requiere API keys.
- Dos modelos experimentales: MLP subword y Transformer subword.
- Separación estratificada train/validation/test por las 97 etiquetas de variante.
- Evaluación held-out por 30 idiomas y 97 variantes, más prueba de generación por idioma.
- Checkpoints por época reanudables y checkpoints finales.

## Privacidad y artefactos

El entrenador escribe en un directorio temporal privado del runner, fuera del repositorio. El artefacto de Actions conserva durante 14 días los checkpoints de ambos modelos y `report.json`. No incluye textos del corpus ni el archivo del tokenizador. Los checkpoints contienen parámetros y metadatos de entrenamiento; el informe contiene métricas y trazabilidad resumida.

El runner de GitHub es temporal: los artefactos se conservan durante el plazo configurado, no son almacenamiento permanente. Para conservarlos más tiempo habría que configurar un destino persistente autorizado.

## Interpretación obligatoria

El corpus de partida contiene 1.940 textos originales del proyecto, clasificados como generados con asistencia del proyecto, no escritos por humanos, no gold y sin contenido de terceros. La presencia de 30 idiomas y 97 etiquetas en el inventario no demuestra por sí sola dominio lingüístico ni comprensión narrativa.

Un entrenamiento exitoso solo acredita que el código ejecutó los optimizadores y produjo evaluación/checkpoints bajo esta configuración. No demuestra comprensión narrativa, razonamiento, calidad humana, generalización independiente ni aptitud de producción. Los modelos permanecen experimentales y `productionEligible=false`.

## Estado de validación

La primera prueba del workflow independiente no llegó a crear jobs por un contexto de runner no disponible en el entorno de nivel de job. El nuevo workflow mueve ese path a nivel de step y separa el entrenamiento de la integración general. El job integrado debe considerarse no probado hasta que una ejecución nueva termine y se inspeccionen su resumen, métricas y artefacto. Un fallo del entrenador no debe interpretarse como entrenamiento completado.

En el HEAD previo a esta automatización, los pasos de typecheck/build de las áreas 2 y 3 pasaron, pero la suite de pruebas de Área 2 falló en varios contratos de memoria de personajes, candidatos de relaciones con polaridad y validación de evidencia narrativa. Esos fallos son independientes del nuevo workflow de entrenamiento y siguen requiriendo reparación y nueva CI.

## Primera ejecución real — baseline 18452

Run de GitHub Actions: `50343907492` (job `Train and evaluate DATA-30 neural baseline`). El entrenador terminó correctamente y se publicó el artefacto `data30-neural-run-18452`, sin textos del corpus.

- Corpus propio: 1.940 documentos; 1.164 train, 194 validation y 582 test.
- Consumo por optimizador: 2.224 muestras para MLP y 2.224 para Transformer.
- Evaluación held-out del Transformer: 4.216 muestras, 30 idiomas y 97 variantes.
- Transformer: perplexity 257,59; next-token accuracy 3,23%; bits/byte 5,666.
- MLP: perplexity 251,78; next-token accuracy 12,31%; bits/byte 5,643.
- Pérdida de entrenamiento descendente, pero métricas held-out todavía débiles.
- Idiomas con mayor bits/byte en Transformer: chino, japonés, coreano, checo y polaco.
- Estado: experimental; `productionEligible=false`. El smoke test de generación solo comprueba preservación del prefijo y que la rutina puede producir salida; no demuestra calidad lingüística ni comprensión narrativa.

## Segunda tanda — ajuste experimental

La primera ejecución reveló un cuello de botella de capacidad de muestreo y contexto: 2.224 muestras por modelo, contexto de 4 tokens, embedding 8 y capa oculta 16. Se eleva la configuración de la segunda tanda para probar más contexto, mayor capacidad y más muestras por variante:

- 4 épocas.
- Hasta 4.000 muestras, con 32 posiciones por documento, 64 por locale y 160 por idioma.
- Embedding 16, capa oculta 32 y contexto de 8 tokens.
- Se mantienen intactos los splits y el test held-out; el test nunca se usa para actualizar pesos.
- Se publicará tokenizer junto con checkpoints, para que los pesos puedan reconstruirse y usarse con su vocabulario exacto.
- El resumen de CI ahora informa MLP y Transformer por separado y lista los idiomas/variantes con peor bits/byte.

La mejora solo se aceptará si la segunda tanda reduce bits/byte/perplexity o mejora precisión en test sin degradar de forma grave otros idiomas. Un aumento de capacidad o de pérdida de entrenamiento no es por sí mismo una mejora.

## Segunda ejecución — experimento de capacidad (run 18456)

El entrenamiento en sí terminó correctamente y el artefacto `data30-neural-run-18456` se subió con checkpoints y tokenizer. El job quedó marcado como fallido únicamente porque el paso de resumen conservaba una referencia antigua a `summary.heldOut`; las métricas se habían movido al nivel superior del resumen. Ese defecto de validación se corrigió en el siguiente commit y se vuelve a ejecutar.

Configuración: 4 épocas, 3.935 muestras por modelo, contexto 8, embedding 16, hidden 32. Corpus y particiones idénticos al baseline.

| Modelo | Test perplexity | Test bits/byte | Test next-token accuracy |
|---|---:|---:|---:|
| MLP baseline (run 18452) | 251,78 | 5,643 | 12,31 % |
| MLP segunda tanda (run 18456) | 169,13 | 5,237 | 3,80 % |
| Transformer baseline (run 18452) | 257,59 | 5,666 | 3,23 % |
| Transformer segunda tanda (run 18456) | 238,03 | 5,586 | 3,23 % |

La segunda tanda mejoró perplexity y bits por byte en ambos modelos, pero la precisión de siguiente token del MLP cayó y la del Transformer quedó estable; por eso no se declara una mejora global inequívoca.

El Transformer sigue mostrando su mayor dificultad en chino (7,068 bits/byte), japonés (6,615) y coreano (6,514). Estos resultados justifican aumentar muestras y épocas, manteniendo fijo el conjunto held-out.

## Tercera tanda — más muestras y convergencia

Se amplía a 8 épocas, hasta 6.000 muestras, cuota de 240 por idioma y se conserva el contexto de 8, embedding 16 y hidden 32. El límite del entrenador se amplió de 4 a 12 épocas con validación de entrada. El paso de resumen ahora valida las métricas en su nueva estructura y el artefacto conserva el tokenizer junto a los dos modelos y sus checkpoints de época.

La tercera tanda se juzgará con test idéntico y comparación de ambos modelos. Si el entrenamiento mejora pero validation/test empeoran, se tratará como sobreajuste y no se conservará como mejor modelo.

## Tercera ejecución — más capacidad y convergencia (run 18463)

La ejecución dedicada de GitHub Actions `50344997663` terminó con éxito: entrenador, validación del informe y subida del artefacto `data30-neural-run-5` (artifact ID `17249290540`). El artefacto contiene tokenizer y checkpoints MLP/Transformer con checkpoints por época; no contiene textos del corpus.

Configuración: 8 épocas, 5.120 muestras por modelo, contexto 8, embedding 16, hidden 32, vocabulario 768 y 128 merges. Particiones propias idénticas a las tandas anteriores.

| Modelo | Test perplexity | Test bits/byte | Test next-token accuracy |
|---|---:|---:|---:|
| MLP (run 18452) | 251,78 | 5,643 | 12,31 % |
| MLP (run 18456) | 169,13 | 5,237 | 3,80 % |
| MLP (run 18463) | 52,24 | 4,038 | 19,50 % |
| Transformer (run 18452) | 257,59 | 5,666 | 3,23 % |
| Transformer (run 18456) | 238,03 | 5,586 | 3,23 % |
| Transformer (run 18463) | 210,90 | 5,462 | 12,67 % |

La tercera tanda mejoró claramente los indicadores held-out de ambos modelos respecto de la segunda. El MLP es el mejor de los dos baselines en esta evaluación. Aun así, estos resultados miden predicción de siguiente token sobre el corpus sintético del proyecto, no comprensión narrativa ni competencia humana.

El Transformer sigue teniendo una brecha fuerte en chino (7,008 bits/byte) y japonés (6,649); el chino tradicional de Hong Kong es la variante más débil (8,263 bits/byte). La cuarta tanda se orienta a mejorar la base de datos de idiomas índicos y la cobertura subléxica, y añade métricas MLP por idioma/variante para no evaluar solo el Transformer.

## Cuarta tanda — datos CC0 verificables y cobertura de ambos modelos

La siguiente ejecución incorpora únicamente el subconjunto IndicCorpV2 previamente admitido por la política DATA-30: cuatro archivos inmutables CC0 para bengalí, hindi, tamil y urdu, con revisión de commit, árbol, Git blob SHA-1, tamaño, SHA-256, licencia y texto por registro. Son datos auxiliares train-only: no se agregan al inventario propio, validation ni test. No requiere API key.

También se amplía el tokenizer a vocabulario máximo 1.536 y 512 merges, manteniendo byte fallback y asignación de caracteres estratificada por escritura. El presupuesto se eleva a 8.000 muestras máximas y 300 por idioma; los límites reales dependerán de la disponibilidad por locale. El informe calculará held-out por idioma y variante para MLP y Transformer.

El criterio de selección sigue siendo el mismo test propio y el mismo fingerprint de partición. Si una mejora en cuatro idiomas perjudica de forma importante al resto, no se considerará una mejora general.
