# DATA-30 — admisión de Wikisource al entrenamiento neuronal (2026-12-13)

## Alcance

Wikisource se incorpora como fuente externa auxiliar de entrenamiento, nunca como corpus original propio de DATA-30 ni como material de calibración o prueba. El manifiesto fijado contiene 35 páginas/revisiones de 33 obras en los 30 idiomas base. La cobertura de variantes regionales no se infiere: estas páginas se asignan únicamente a su etiqueta base.

La revisión de derechos registrada es asistida por IA y conserva sus evidencias. No equivale a revisión humana independiente ni a certificación jurídica. Cada registro conserva por separado el estado de la obra subyacente y la licencia de la transcripción.

## Flujo de admisión

1. Descargar únicamente las páginas y revisiones fijadas en `wikisource-ai-review-manifest-2026-12-08.json`.
2. Confirmar page ID, revision ID, título, edición lingüística y licencia comunicada por la API antes de obtener el HTML.
3. Extraer texto UTF-8, eliminar datos directos de contacto, calcular SHA-256 y conservar atribución cuando la licencia lo exige.
4. Guardar texto y recibo en staging privado efímero fuera del repositorio.
5. Antes del entrenamiento, comprobar idioma/tag exactos, revisión de derechos y pin, licencia, HTTPS, hash, atribución, duplicados y ausencia de solapamiento con calibración/test.
6. Admitir únicamente como `train` y como fuente `wikimedia-wikisource`; no modificar inventario propio DATA-30.
7. Exigir recibos de muestras reales del optimizador para cada uno de los 30 idiomas en el LM de caracteres, BPE-MLP y Transformer. La evaluación permanece independiente en 30 idiomas y 97 variantes.

## Ejecución reproducible

Workflow: `.github/workflows/area2-wikisource-neural-training.yml`.

Variables de entrada del entrenador:
- `COMPRENSION30_WIKISOURCE_PREPARED`: JSONL privado preparado.
- `COMPRENSION30_WIKISOURCE_REPORT`: recibo agregado de adquisición.

El workflow ejecuta pruebas, adquiere las páginas, entrena los tres modelos, verifica muestras por idioma y publica checkpoints más métricas agregadas. El staging privado se elimina al finalizar, también ante fallos.

## Límites de las afirmaciones

- 35 páginas preparadas no equivalen a 35 muestras del optimizador: el recibo de cada modelo es la prueba necesaria.
- La presencia de Wikisource en el entrenamiento no demuestra por sí sola mejora de calidad; solo una comparación pareada sobre el mismo holdout puede demostrarla.
- Este flujo no cubre las 97 variantes con textos regionales de Wikisource; únicamente mantiene la evaluación del modelo sobre los 97 tags.
- La fuente no se declara apta para producción ni como corpus de referencia humana.

## MOT v1.11: procedencia inválida

El audit de MOT excluye antes del muestreo los registros cuyo URL de origen esté ausente o no supere HTTPS; el recibo cuenta las exclusiones. Los errores de JSON/UTF-8, tipo de contenido, idioma del sitio o metadatos no recuperables siguen bloqueando el archivo. Ningún registro con URL inválida entra al conjunto train-only. La corrección requiere validación CI antes de considerar admitido MOT.
