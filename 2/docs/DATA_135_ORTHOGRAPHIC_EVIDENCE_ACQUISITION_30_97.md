> **ACLARACIÓN NORMATIVA DATA-189 — 2026-12-06:** las menciones a «revisión nativa/humana» en esta ficha describen una limitación o estado histórico, no una puerta vigente. La evaluación lingüística corresponde al asistente de IA según DATA-189 y debe quedar registrada por idioma/variante. Si esta ficha no aporta esa evidencia, no se debe inferir que la evaluación ya se ejecutó: permanece pendiente. La asistencia de IA en la autoría no convierte el material en escritura humana; la procedencia y clase de datos se conservan. Los controles de derechos, privacidad y procedencia son independientes.

# DATA-135 — evidencia ortográfica en adquisición directa y auditoría 30/97

**Fecha:** 3 de diciembre de 2026  
**Área:** 2 — adquisición y preparación de escritos  
**Estado:** implementación propuesta; pendiente de CI sobre esta rama.

## Cambios ejecutables

### Frente A — entrada directa de texto
- `scripts/observe-source-text.mjs` incluye `signals.orthographicEvidence` en el resumen predeterminado de `acquireSourceText()`.
- La salida expone el estado de procesamiento, la longitud UTF-16 efectivamente evaluada, el perfil, el modo/fortaleza de evidencia, el estado del conjunto candidato y los contadores de marcadores como puntos de código numéricos.
- No copia superficies, grafemas literales, IDs de documento ni el texto fuente al resumen.

### Frente B — trazabilidad por idioma base y tag exacto
- `scripts/audit-owned-written-corpus.mjs --acquire` agrega la señal por cada idioma base y cada uno de los 97 tags.
- Los contadores distinguen procesamiento completo/parcial/no disponible; conjunto candidato/escritura-base/no disponible; marcadores observados/no observados/perfil solo de escritura/no disponible.
- Se agregan cantidades de marcadores observados y distintos, nunca las superficies.

## Pruebas previstas en este cambio

- `tests/observe-source-text-cli.test.mjs`: verifica la señal de los 30 perfiles, la división 16/14 ya declarada por DATA-133, los offsets de prefijo parcial y la ausencia de texto en la salida.
- `tests/audit-owned-written-corpus.test.mjs`: verifica conciliación de contadores de evidencia en métricas de idioma/tag, disponibilidad completa y privacidad.

Comandos:

```bash
npm --prefix 2 run build
node --test 2/tests/observe-source-text-cli.test.mjs 2/tests/audit-owned-written-corpus.test.mjs
npm --prefix 2 run audit:owned-written-corpus:acquire
```

## Criterios para la validación real

1. Los 30 idiomas y 97 tags quedan reconciliados con sus documentos.
2. La suma de estados y modos por idioma/tag coincide con el número de documentos adquiridos.
3. La señal ortográfica del resumen refleja únicamente el prefijo realmente procesado.
4. La salida agregada no incluye texto, superficies, IDs ni hashes individuales.
5. Build, pruebas, auditoría global y workflows de Área 2→3/transversal pasan sobre el mismo HEAD.

## Límites explícitos

DATA-135 vuelve visible y medible la señal implementada en DATA-133; no crea 30 detectores de idioma, no certifica las 97 variantes, no demuestra gramática/naturalidad/revisión nativa y no convierte los escritos asistidos por IA en corpus humano o gold. Los 16 conjuntos candidatos son señales limitadas; los 14 perfiles restantes siguen siendo de escritura-base. No se alteran G-DATA-30, G-EXTRACT-30 ni el bloqueo de COMPRENSIÓN-30.
