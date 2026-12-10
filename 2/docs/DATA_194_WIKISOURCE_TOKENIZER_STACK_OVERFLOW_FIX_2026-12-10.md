# DATA-194 — Corrección de desbordamiento de pila en tokenizer Wikisource

Fecha: 2026-12-10  
Alcance: exclusivamente `2/`  
Rama: `data30-fix-wikisource-stackoverflow-20261210`  
Base: `7ab2af0539a32975e0f9c11b02069661a1f98c8f`

## Incidente reproducido

La ejecución de entrenamiento narrativo Wikisource `48599207611` terminó en fallo en el paso de entrenamiento, después de completar adquisición y preparación de páginas. El mensaje exacto fue:

```text
Maximum call stack size exceeded
```

El paso que falló ejecutaba `scripts/train-wikisource-neural-subword-seed.mjs`.

## Causa técnica

En `scripts/multilingual-subword-tokenizer.mjs`, el ciclo de merge BPE reemplazaba cada secuencia mediante:

```js
sequence.splice(0, sequence.length, ...updated);
```

El operador spread expande cada token como argumento posicional. Los documentos reales largos pueden producir secuencias superiores al límite de argumentos/pila de Node.js; por eso el entrenamiento fallaba aun cuando la adquisición y la validación de licencia hubieran terminado correctamente.

## Corrección aplicada

Se reemplazó la expansión por asignación de referencia:

```js
sequences[sequenceIndex] = updated;
```

El algoritmo conserva el orden de tokens y la misma transformación BPE, pero ya no convierte todos los tokens del documento en argumentos de una llamada a `splice`.

## Prueba de regresión añadida

En `tests/train-wikisource-neural-subword-seed.test.mjs` se agregó un caso de 200.000 caracteres:

- entrena el tokenizer con 100.000 repeticiones de `ab`;
- exige que se complete al menos un merge;
- codifica y decodifica el documento;
- exige igualdad exacta del texto original.

Comando de validación:

```bash
node --test tests/train-wikisource-neural-subword-seed.test.mjs
```

Suite del paquete:

```bash
npm test
```

## Estado de validación y límites

- Cambio de código y prueba de regresión enviados a esta rama.
- No se declara que la prueba haya pasado todavía: requiere ejecución de CI.
- La ejecución anterior de Wikisource falló antes de emitir recibo de entrenamiento; no existe evidencia de checkpoint válido de ese intento.
- La adquisición preparó documentos externos con evidencia de licencias CC BY-SA y revisión asistida por IA. Esa revisión no equivale a certificación jurídica independiente.
- La muestra no representa cobertura completa de 30 idiomas y 97 variantes ni permite afirmar comprensión narrativa.
- No se reemplaza el modelo de referencia ni se cambia su estado de producción.

## Próximo paso inmediato

Ejecutar la prueba focalizada y la suite completa en CI sobre esta rama; si pasan, relanzar adquisición y entrenamiento Wikisource con el mismo manifiesto y verificar recibo, métricas y limpieza del texto/checkpoint privado. Mantener el conjunto de prueba independiente y cerrado.
