# DATA-188 — expansión de vocabulario Unicode para CJK

**Fecha:** 2026-12-09  
**Área:** 2 — DATA-30  
**Estado:** implementación y regresiones añadidas; candidato experimental pendiente de evaluación CI.

## Problema reproducido

El modelo repartía el vocabulario entre idiomas según diversidad de puntos de código, pero la validación de configuración mantenía un máximo absoluto de 4.096 tokens. Ese límite impedía ejecutar candidatos mayores aunque el algoritmo de vocabulario ya pudiera asignar más capacidad a escrituras con inventarios extensos.

La evaluación retenida previa mostraba un déficit claro:
- Japonés: exactitud de siguiente carácter 1,56 %, perplexity 760,43.
- Chino: exactitud 1,56 %, perplexity 2.227,44, unknown-target rate 7,81 %.
- Tailandés: exactitud 3,13 %, perplexity 154,25.

Estos valores son una línea base experimental; no se interpretan como comprensión lingüística.

## Cambios

- Se amplió el límite permitido de `maxVocabulary` de 4.096 a 16.384.
- Se añadió el candidato `cjk-expanded-vocabulary-v0.5`: vocabulario 8.192, embedding 8, capa oculta 16, contexto 16, dos épocas y presupuesto de 16.000 muestras.
- El selector compara ahora cuatro candidatos y sigue usando exclusivamente métricas de calibration/validation macro-promediadas por los 30 idiomas y 97 variantes. El conjunto test retenido no participa en la selección.
- Se amplió la regresión para aceptar presupuestos de 8.192, rechazar 16.385 y llenar el vocabulario con 8.189 puntos de código CJK más los tres tokens reservados.

## Validación pendiente

La ejecución del candidato ampliado y la suite de pruebas asociada se están verificando en GitHub Actions. No se afirma que el nuevo candidato mejore hasta comparar sus métricas de calibration y held-out con los otros tres modelos.

## Fuentes y restricciones

El entrenamiento multifuente sigue usando Tatoeba CC0 y MASSIVE 1.1 CC BY 4.0, además del corpus original del proyecto. Common Voice v27 CC0 no se usa en esta ruta sin secretos: su importador actual requiere autenticación de Mozilla Data Collective mediante `MDC_API_KEY`. No se solicita ni se inventa esa credencial. No se publican textos externos ni artefactos privados.

## Límites

El modelo de caracteres es experimental y no acredita comprensión narrativa, traducción ni razonamiento. El resultado debe evaluarse por idioma y variante, con prioridad en japonés, chino y tailandés, antes de cualquier afirmación de aptitud.

## DATA-189 — supervisión del final de documento

La auditoría del muestreador detectó que el cálculo de posiciones podía dejar fuera el último punto de código y, por tanto, no producir objetivos EOS. Se corrigió la selección para incluir explícitamente la posición final de cada documento cuando hay dos o más muestras, se expone el contador agregado `trainingEndOfDocumentSamples`, y el workflow ahora falla si no hay objetivos EOS. La suite de regresión comprueba que el modelo recibe estos objetivos; la nueva ejecución CI está pendiente.

## DATA-190 — generación con presupuesto mínimo antes de EOS

La ejecución DATA-189 confirmó que el modelo puede aprender a terminar documentos, pero el token EOS también podía detener una prueba de generación antes de producir texto visible. Se añadió la opción `minCharacters`: mientras no se alcance ese mínimo, el decodificador excluye EOS y UNK; una vez alcanzado, EOS vuelve a competir normalmente y puede terminar la generación. El smoke de los 30 idiomas exige al menos 8 caracteres visibles y el informe registra ese umbral. Se añadió una regresión que fuerza una probabilidad EOS dominante y comprueba que se producen exactamente los cinco caracteres mínimos antes de detenerse.


## DATA-191 — control de sobrerrepresentación de EOS

La evaluación posterior a DATA-190 mostró que Tatoeba y MASSIVE, cuyos registros tienen `sampleLimit=2`, estaban dedicando la mitad de sus muestras al cierre EOS. Esto elevó los objetivos EOS a 5.077/24.000 (21,15 %) y degradó la exactitud retenida. El muestreador ahora reserva EOS para documentos con al menos tres posiciones; los registros de dos muestras aportan dos caracteres visibles. Se añadió una prueba para verificar 0 EOS en 200 muestras de registros de dos posiciones y 100 EOS en 300 muestras de documentos con tres posiciones. El informe registra la tasa EOS y CI limita esa tasa al 5 %.
