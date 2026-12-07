# DATA-237 — Auditoría de fuente candidata HPLT v2 para los diez idiomas pendientes

Fecha: 2026-12-07  
Rama: `work/data30-coverage-audit-main-20261207`

## Resultado de búsqueda

La página oficial de HPLT v2 muestra datasets monolingües para los diez idiomas base que aparecen como faltantes en la última auditoría de Tatoeba:

| Idioma DATA-30 | Etiqueta/código HPLT observado | Disponibilidad anunciada |
|---|---|---|
| Griego moderno | `ell-Grek` | Sí; verificar que los documentos sean griego moderno, no griego antiguo |
| Persa | `pes-Arab` | Sí |
| Indonesio | `ind-Latn` | Sí |
| Coreano | `kor-Hang` | Sí |
| Rumano | `ron-Latn` | Sí |
| Tamil | `tam-Taml` | Sí |
| Tailandés | `tha-Thai` | Sí |
| Turco | `tur-Latn` | Sí |
| Urdu | `urd-Arab` | Sí |
| Vietnamita | `vie-Latn` | Sí |

Los códigos HPLT son identificadores de idioma/escritura, no equivalencias automáticas con tags BCP-47 del proyecto. El adaptador deberá mapearlos de forma explícita y no inventar variantes regionales.

## Derechos: decisión de admisión

La página HPLT declara que:
- el empaquetado de los datos se publica bajo CC0;
- HPLT no posee los textos originales;
- los textos proceden de colecciones web, principalmente Internet Archive y Common Crawl;
- la responsabilidad de cumplir el marco jurídico aplicable recae en quien utiliza los datos.

Por tanto, la etiqueta CC0 del empaquetado NO acredita por sí sola que cada texto subyacente sea de dominio público o CC0. La política actual del dataset DATA-30 admite solo material PD o CC0 verificable a nivel de fuente/documento.

**Decisión:** fuente candidata para recuperación y auditoría documental; no admitida todavía para entrenamiento. No descargar/importar el corpus completo como si todos sus documentos fueran CC0.

## Procedimiento de recuperación seguro

1. Obtener únicamente el mapa y la muestra/metadata de los idiomas requeridos; registrar versión, URL, fecha y checksum.
2. Inspeccionar cada documento candidato: URL de origen, editor/autor, fecha, jurisdicción cuando importe, licencia o evidencia de dominio público y posibles restricciones.
3. Admitir solo documentos con prueba verificable de PD o CC0; rechazar los que solo hereden la licencia de empaquetado HPLT, tengan derechos desconocidos o no permitan demostrar su estado.
4. Conservar documento original, fuente, URL, licencia/evidencia, idioma detectado, script, SHA-256, fecha de adquisición y decisión.
5. Deduplicar por hash y por similitud; separar documentos y obras entre train/dev/test para evitar fuga.
6. Convertir únicamente documentos aprobados a tareas DATA-30. Las etiquetas de idioma automáticas son señales de filtrado, no anotaciones gold.
7. Ejecutar el nuevo auditor `npm run audit:multitask-coverage -- <directorio>` y mantener visibles todos los huecos.

## Limitaciones

- HPLT v2 muestra grandes volúmenes agregados, pero el volumen no equivale a cantidad de documentos legalmente admisibles.
- La disponibilidad de un código de escritura no demuestra cobertura de todas las variantes regionales del registro DATA-30.
- El griego `ell-Grek` requiere control específico para excluir griego antiguo y no confundirlo con `el` moderno.
- Este análisis no afirma que se haya descargado o importado contenido HPLT.

## Fuentes oficiales consultadas

- HPLT Datasets v2: https://hplt-project.org/datasets/v2.0
- HPLT Data download portal: https://data.hplt-project.org/one/

## Próximos pasos

- [ ] Recuperar mapas y muestras solo para los diez códigos indicados.
- [ ] Construir auditor de derechos a nivel documento, no a nivel de paquete.
- [ ] Medir cantidad real de documentos PD/CC0 aceptados por idioma y escritura.
- [ ] Importar únicamente documentos que superen todos los controles.
- [ ] Recalcular cobertura de cada una de las nueve tareas y 97 tags.
