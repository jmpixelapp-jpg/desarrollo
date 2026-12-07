# DATA-191 — tokenizador BPE Unicode multilingüe propio

**Fecha:** 2026-12-07  
**Estado:** implementación incorporada a rama; CI pendiente.

## Objetivo

Añadir una pieza reutilizable de tokenización subword para la siguiente arquitectura neuronal causal, sin depender de tokenizadores ni modelos de terceros.

## Implementación

- Entrena merges Byte Pair Encoding sobre documentos de entrenamiento explícitos.
- Normaliza a NFC y opera por puntos de código Unicode, conservando escrituras no latinas y caracteres suplementarios.
- Construye vocabulario de frecuencia limitada, incluye `<unk>` y aplica merges deterministas con desempate lexicográfico.
- Expone `trainBytePairTokenizer`, `encodeBytePairTokens` y `decodeBytePairTokens`.
- Rechaza IDs duplicados y limita documentos, puntos de código y tamaño de vocabulario.
- El tokenizer no recibe datos de evaluación; el llamador debe entrenarlo solo con train.

## Integración y límites

El tokenizador se exporta desde `src/index.ts` y se incorpora al pipeline Common Voice de DATA-189 para producir un tokenizer privado por tag exacto junto al baseline neuronal de caracteres. No se versionan corpus ni tokenizers entrenados.

BPE reduce la fragmentación de palabras y secuencias, pero no es por sí solo un modelo de lenguaje ni demuestra comprensión semántica. El próximo paso es conectar los IDs subword a una arquitectura causal con embeddings posicionales, atención y contexto largo.

## Pruebas

- Determinismo de merges.
- Round-trip de texto conocido.
- Unicode multiescritura y emoji suplementarios.
- Fallback explícito a `<unk>`.
- Límites de presupuesto e IDs duplicados.
