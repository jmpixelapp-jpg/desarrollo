# DATA-30 — corrección de contrato LM/Transformer y validación CI (2026-12-10)

## Diagnóstico reproducible

La ejecución de integración `Area 2-3 narrative integration` (run 48445902403) mostró que las 3.060 pruebas generales de carpeta 2 pasaban, pero fallaban tres contratos del modelo neuronal:

1. Dos pruebas antiguas esperaban que el generador compartido de muestras respetara `maxSamples` sin imponer una cuota de locale predeterminada menor.
2. El test del Transformer importaba `buildNeuralCharacterVocabulary` y `makeNeuralCharacterSamples`, API compartida que no estaba exportada desde el módulo de referencia.
3. El reparto de un presupuesto global no divisible por el número de locales podía dejar muestras sin utilizar (por ejemplo, 200 muestras entre 3 locales).

## Corrección aplicada

En `scripts/neural-character-language-model.mjs`:

- El límite de locale predeterminado conserva el comportamiento de compatibilidad (`maxSamples`); los experimentos DATA-30 fijan explícitamente 128 por locale.
- Se reparte el presupuesto con cuota techo y round-robin hasta agotar el límite global, sin perder el remanente.
- Se exportan `buildNeuralCharacterVocabulary` y `makeNeuralCharacterSamples` como API común para el modelo de referencia y el Transformer.
- Cada muestra común incluye idioma/variante y `sourceId`, preservando trazabilidad para la auditoría del Transformer.
- La prueba específica de equilibrio por locale sigue verificando que una cuota explícita limita a 12 muestras cada uno de diez locales aunque exista presupuesto global sobrante.

## Corpus externos autorizados

El entrenador ya admite dos vías train-only con validación de derechos y procedencia:

- Tatoeba CC0 fijado a la versión 2026-12-08, con recibo SHA-256, licencia CC0-1.0, deduplicación e integridad de texto.
- Paquetes externos de revisión de derechos, que pasan por el validador compartido de Área 3 y se restringen a `split=train` y `purpose=training`.

La integración no incorpora secretos ni claves API obligatorias. El acceso al artefacto privado se gestiona por la ruta de almacenamiento configurada por el workflow.

## Validación

El smoke training DATA-30 run 48445869815 terminó en `success`. El run de integración 48445902403 identificó los fallos descritos arriba. El commit de esta corrección dispara una nueva ejecución; sus resultados deben consultarse antes de declarar la regresión resuelta.

## Límites y siguiente trabajo paralelo

- La corrección restaura contratos y equilibrio de muestras; no constituye evidencia de mejora de pérdida o perplejidad.
- La siguiente comparación debe entrenar el Transformer y el LM de referencia con el mismo vocabulario, particiones, muestras y presupuesto, medir calibración por 30 idiomas/97 variantes y conservar el test sin tocar para selección.
- La tokenización subléxica byte/caracter, la ampliación de cobertura de idiomas débiles y las pruebas narrativas de referencias/eventos/causalidad continúan como líneas separadas.
