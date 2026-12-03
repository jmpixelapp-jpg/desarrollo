# DATA-162 — HPLT 3.0: evaluación de Tamil y Urdu, no autorizado para ingesta todavía

**Fecha:** 2026-12-03  
**Área:** 1 — Adquisición y preparación de corpus  
**Estado:** candidato documentado, descarga y entrenamiento bloqueados por derechos del texto fuente.

## Hallazgo

La página oficial de HPLT 3.0 identifica los siguientes conjuntos:

| Idioma del proyecto | Locale de HPLT | Archivo ordenado | Documentos | Tokens declarados |
|---|---|---:|---:|---:|
| Tamil (ta) | `tam_Taml` | 17,94 GB | 11,27 M | 9,03 B |
| Urdu (ur) | `urd_Arab` | 10,05 GB | 7,21 M | 6,13 B |

La publicación ofrece JSONLines comprimido con Zstandard y metadatos de procedencia, identificación lingüística, puntuaciones de calidad y anotaciones de PII. Las cifras son estadísticas del proveedor; no representan datos descargados, validados ni aceptados por Motor Literario.

## Decisión de licencia y derechos

HPLT establece expresamente que no es propietario de los textos extraídos. La licencia CC0 que declara cubre el empaquetado de los conjuntos, no concede ni garantiza por sí sola los derechos de cada página web incluida. HPLT también remite la responsabilidad de cumplir la legislación aplicable al usuario y mantiene un procedimiento de aviso y retirada.

Por tanto:
- Los candidatos quedan en `blocked-until-source-rights-pii-robots-and-takedown-audit`.
- No se descargaron archivos ni se incorporó texto al pipeline.
- No se atribuye CC0 a los textos fuente por el mero hecho de que el contenedor de datos indique CC0.
- No se cuentan los miles de millones de tokens declarados como cobertura o volumen propio.
- No se cambia el registro de fuentes activas ni se ejecuta entrenamiento con HPLT.

## Requisitos antes de abrir una futura ingesta

1. Obtener y revisar el mapa de archivos de cada locale y el manifiesto oficial de versión.
2. Definir cómo se demuestra el derecho aplicable sobre cada URL/documento; la licencia de empaquetado no basta.
3. Validar las condiciones de robots/crawl, aviso y retirada y el estado de cada fuente.
4. Excluir documentos con PII señalada y aplicar un segundo filtro de información personal/contacto.
5. Confirmar idioma, probabilidad, script, calidad y duplicados antes de producir registros.
6. Guardar URL, crawl, timestamp, hash del archivo, versión, filtro y decisión de aceptación por documento.
7. Mantener los textos y manifiestos privados, fuera de Git y de los artefactos públicos.

## Efecto sobre el plan de hoy

HPLT v3.0 es una fuente candidata grande para investigar los déficits de Tamil y Urdu, pero hoy no se incorpora al entrenamiento. Continúa la ejecución controlada de Tatoeba ya activada y se mantiene la importación Common Voice separada. Los déficits de corpus no se marcarán como resueltos hasta que existan registros adquiridos, auditados y persistidos para esos idiomas.
