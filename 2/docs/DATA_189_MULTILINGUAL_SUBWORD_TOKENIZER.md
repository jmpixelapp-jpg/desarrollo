# DATA-189 — Tokenizador subléxico multilingüe experimental con respaldo UTF-8

**Fecha:** 2026-12-10  
**Área:** 2 — DATA-30 / tokenización y preparación  
**Estado:** implementación experimental y pruebas añadidas; comparación con el tokenizador de referencia y entrenamiento de corpus completo pendientes.

## Cambio

Se incorpora `scripts/tokenize-multilingual-fallback.mjs` sin dependencias externas:

- vocabulario de fragmentos subléxicos determinista, construido sobre secuencias Unicode;
- selección voraz del fragmento más largo disponible;
- respaldo configurable por carácter Unicode o por bytes UTF-8;
- reconstrucción reversible del texto original;
- límites configurables de vocabulario, frecuencia y longitud de fragmento.

El tokenizador conserva espacios y puntuación como parte de la secuencia; no normaliza silenciosamente el texto. Los tokens llevan tipo explícito para evitar colisiones entre subpalabras, caracteres y bytes.

## Uso

```js
import {
  trainSubwordVocabulary,
  tokenizeMultilingual,
  detokenizeMultilingual
} from "./scripts/tokenize-multilingual-fallback.mjs";

const vocabulary = trainSubwordVocabulary(trainingTexts, {
  vocabSize: 16000,
  minFrequency: 2,
  maxTokenCodePoints: 8
});
const tokens = tokenizeMultilingual(text, vocabulary, { fallback: "byte" });
const restored = detokenizeMultilingual(tokens);
```

## Balance jerárquico del entrenamiento auxiliar

El entrenador MASSIVE incorpora una alternativa explícita seleccionable con:

```bash
npm run train:massive-intent-neural-head
```

El modo `hierarchical` asigna igual contribución total a cada idioma base presente y, dentro de cada idioma, reparte esa contribución por igual entre los locales/variantes observados. No inventa soporte para las variantes ausentes. El modo `hierarchical-shrinkage` con exponente 0,25 queda como predeterminado experimental: superó al baseline y al exponente 0,10 en las métricas de validación globales y de prueba globales. Aun así, chino sigue siendo el retroceso individual mayor, por lo que el cambio no se considera una solución universal. Evita aplicar de golpe toda la reducción cuando un idioma tiene varias variantes observadas. El balance estricto `hierarchical` sigue disponible con `npm run train:massive-intent-neural-head:hierarchical-strict`; el comando `train:massive-intent-neural-head:hierarchical` ejecuta el suavizado 0,25 predeterminado, y el baseline `inverse-sqrt` con `npm run train:massive-intent-neural-head:baseline`. El informe registra `localeWeighting` y `localeVariantExponent` para comparar ejecuciones. El experimento alternativo 0,10 se puede reproducir con `train:massive-intent-neural-head:hierarchical-shrinkage-010`, y la referencia 0,25 con `train:massive-intent-neural-head:hierarchical-shrinkage-025`. Esta es una hipótesis experimental: solo se conservará como opción preferida si mejora macro-F1 por idioma/locale sin degradar generalización ni pérdida de validación.

## Evaluación requerida antes de adopción

Comparar en idénticos splits y presupuestos:

1. tokenizador actual de n-gramas de caracteres;
2. subpalabras + carácter desconocido;
3. subpalabras + byte UTF-8.

Registrar por idioma y variante: tamaño del vocabulario, tokens por documento, razón bytes/tokens, longitud de secuencia, cobertura de tokens desconocidos, tiempo de codificación, memoria y reconstrucción exacta. Después medir pérdida/perplejidad en el mismo modelo y configuración; no atribuir mejoras al tokenizador usando cambios simultáneos de arquitectura.

## Fuentes de datos para adquisición (no descargadas por este cambio)

- **MADLAD-400:** corpus documental multilingüe con 419 idiomas; la ficha del dataset declara CC BY 4.0 y la metadata del Hub muestra ODC-BY. Antes de persistir documentos, resolver la discrepancia de licencia por revisión fijada, conservar atribución y aplicar términos Common Crawl. Es una fuente candidata, no autorización automática por documento.
- **OSCAR:** la licencia CC0 indicada por Inria cubre el empaquetado del corpus, no concede derechos sobre los textos subyacentes. No ingerir sin política de procedencia/licencia de cada documento.
- **PleIAs Common Corpus:** priorizar únicamente filas de Open Culture con licencia PD/CC0 o licencia permisiva explícitamente admitida, atribución y metadatos por documento. La ruta actual de Área 2 aún tiene bloqueos de adquisición descritos en DATA-183; no declarar documentos adquiridos.

## Validación

Se añade `tests/tokenize-multilingual-fallback.test.mjs` para determinismo, límites, mezcla de escrituras, emojis, respaldo de bytes, respaldo por caracteres y round-trip. La suite del proyecto detecta automáticamente los archivos `.test.mjs`. La ejecución aislada local de las cuatro pruebas del tokenizador terminó **4/4 aprobadas** con Node 22.16.0; la comprobación aislada de la fórmula jerárquica también pasó. Esto no equivale a ejecutar toda la suite del proyecto ni a un workflow de GitHub Actions: no se encontró una ejecución CI asociada a estos commits, por lo que ambas validaciones integradas siguen pendientes.

## Límites y siguiente paso

Esto implementa una alternativa de tokenización, no un Transformer ni un entrenamiento de lenguaje. Mantener el modelo actual como referencia. Siguiente experimento: usar un mismo snapshot pequeño, deduplicado y autorizado por documento para comparar tokenizadores y luego entrenar un Transformer pequeño con el mismo presupuesto de tokens/actualizaciones y splits. No publicar texto externo en Git.
