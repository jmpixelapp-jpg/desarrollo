# DATA-88 — Evidencialidad y atribución de la fuente

Fecha: 2026-12-02. Lote: `OWN-BASE-EVIDENTIAL-SOURCE-ATTRIBUTION-60-2026-12-02`.

## Contenido
60 borradores originales asistidos por IA en los 30 idiomas base: 30 enunciados que presentan un hecho como observado directamente y 30 que atribuyen la información a una fuente nombrada y declaran que el hablante aún no la ha verificado personalmente. Cada pareja comparte el escenario de la apertura de la puerta del archivo al mediodía.

Archivo: `data/own-language-packs/drafts/own-original-evidential-source-attribution-60-v0.1.0.jsonl`.

## Verificación
Desde `1/`: `npm run verify:evidential-source-attribution`. El verificador comprueba 60 registros, 30 idiomas, dos tipos por idioma, escenario compartido, unicidad, spans UTF-16, procedencia y exclusión de integración. Se incluyen siete pruebas automatizadas.

## Límites lingüísticos
El lote representa estrategias discursivas de fuente de conocimiento, no un inventario de morfemas evidenciales. Las lenguas difieren en cómo codifican percepción, inferencia, reporte, aspecto y compromiso epistémico; la atribución léxica a una fuente no equivale necesariamente a evidencialidad gramatical. Deben revisarse naturalidad, tiempo/aspecto, marcadores evidenciales y matiz de certeza por hablantes competentes y variantes regionales.

## Estado
Borradores `assistant-authored-original-draft`; no corpus humano/empírico, no gold, ni integrados en paquetes activos. Revisión nativa, regional, cultural, derechos y privacidad pendientes. No modificar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni carpetas 2/3.
