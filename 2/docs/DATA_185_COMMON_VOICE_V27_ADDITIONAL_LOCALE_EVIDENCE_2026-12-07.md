# DATA-185 — evidencia adicional de locales Common Voice v27.0

**Fecha de comprobación:** 2026-12-07  
**Área:** DATA-30 / carpeta 2  
**Estado:** metadatos oficiales verificados; adquisición e importación pendientes.

## Resultado

Se añadieron dos páginas individuales de Mozilla Data Collective al registro `data/external-training-sources/registry.json`:

| Tag exacto | Idioma base | Dataset ID | Licencia | Frases validadas publicadas | Paquete |
|---|---|---|---|---:|---:|
| `en` | `en` | `cmu5jplf300nwmh07iqvk9leo` | CC0-1.0 | 1.682.617 | 88,43 GB |
| `zh-TW` | `zh` | `cmu5wkw5i00c6o107jnm3t51u` | CC0-1.0 | 20.866 | 2,96 GB |

Las páginas oficiales identifican Common Voice Scripted Speech v27.0, la licencia CC0-1.0, el tag exacto y el contenido del campo `validated_sentences.tsv`. Las restricciones del proveedor prohíben intentar identificar a participantes y volver a alojar o redistribuir los datasets. El pipeline DATA-30 conserva únicamente texto de frases autorizado; no descarga audio ni datos demográficos.

## Evidencia de fuente

- English: https://mozilladatacollective.com/datasets/cmu5jplf300nwmh07iqvk9leo
- Chinese (Taiwan): https://mozilladatacollective.com/datasets/cmu5wkw5i00c6o107jnm3t51u
- Especificación de distribución Common Voice: https://common-voice.github.io/common-voice-docs/en/datasets/

## Interpretación correcta de cobertura

El registro de publicación pasa de 3 a 5 tags con evidencia individual/listado registrada. De ellos, `en`, `th` y `zh-TW` tienen página individual y dataset ID; `nb-NO` y `nn-NO` siguen siendo evidencia de listado y necesitan página individual/ID antes de attestation.

**No significa 5 tags adquiridos:** todos los registros nuevos mantienen `imported=false`. No se descargó ningún archivo, no se generó recibo de adquisición, no se prepararon frases y no se entrenó un modelo en esta actividad. El tamaño de 88,43 GB de English y 2,96 GB de zh-TW corresponde al paquete publicado, no al tamaño de texto que se necesita para el pipeline.

## Próximas acciones

1. Obtener los paquetes oficiales desde Mozilla Data Collective en un workspace privado; no subirlos al repositorio ni rehostearlos.
2. Extraer únicamente `validated_sentences.tsv` y eliminar audio/datos personales no necesarios.
3. Completar manifiestos CC0 por tag con URL de la página individual y fecha de verificación.
4. Ejecutar el preflight DATA-136 y preparar lotes privados por tag exacto.
5. Ejecutar el entrenador provisional solo después de que el guard de los 97 tags, integridad SHA-256 y separación train/holdout pasen.
6. Continuar búsqueda de las otras 92 variantes; nunca inferir una variante regional a partir del idioma base.

## Límite de esta entrega

Es descubrimiento de fuente y ampliación de metadatos de procedencia. No acredita cobertura lingüística, corpus adquirido, entrenamiento neuronal, comprensión ni calidad de generación.
