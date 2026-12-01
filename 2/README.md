# Área 2 — Construcción del mundo e inteligencia narrativa

**Responsabilidad de producto:** modelar universos, entidades, lugares, mapas, relaciones, eventos, cronologías y conocimiento narrativo. La ingesta multilingüe de corpus es una línea técnica de esta área, no su definición completa. Consulta [su alcance completo](PRODUCTO_Y_RESPONSABILIDAD_AREA_2.md), la [arquitectura de las tres áreas](../ARQUITECTURA_PRODUCTO_Y_REPARTO_48H.md) y la [auditoría de brechas](../AUDITORIA_ALCANCE_PRODUCTO_2026-12-01.md).

---

**SPRINT DE ENTREGA: 48 HORAS — cierre objetivo 3 de diciembre de 2026.** Trabajo P0 y criterios de cierre: [plan del sprint](SPRINT_ENTREGA_48_HORAS.md).

La ingesta separa la cobertura de los **30 idiomas base** de las variantes regionales: `baseLanguageResourceCoverageCount` informa cuántos idiomas base ya tienen léxico y ortografía almacenados, aunque sus recursos sigan pendientes de revisión. El estado global de ingesta no se fuerza a completo si faltan familias, variantes o revisiones.

**Fase 2 · Se habilita tras Fase 1**

**Objetivo:** producir y almacenar contenido original creado por el proyecto directamente en los 30 idiomas oficiales.

- [Prioridad maestra del proyecto](../PRIORIDAD_MAESTRA_30_IDIOMAS.md)
- [Alcance y entregables de Fase 2](PRIORIDAD_FASE_2_DATOS_ORIGINALES_30_IDIOMAS.md)
- [Estado auditado de Fase 2](ESTADO_FASE_2_DATOS_30_IDIOMAS.md)
- [Entrada ejecutable de datos propios](scripts/ingest-own-language-data.mjs)

**Estado auditado:** hay herramientas de ingestión y un piloto de QA de 291 filas/97 variantes. Ese piloto reutiliza textos base entre variantes, está marcado como asistido por IA, pendiente de revisión y no apto para intake productivo. No equivale al nuevo lote de datos base 30/30.

**Regla:** los textos generados por el proyecto son datos sintéticos originales de prueba, no datos humanos. No se incorpora material de terceros ni se inventa procedencia humana.


## Responsabilidad dentro del producto integral

Lee primero [Producto y responsabilidad del Área 2](PRODUCTO_Y_RESPONSABILIDAD_AREA_2.md). Esta carpeta es propietaria del modelo de mundo, entidades, relaciones, inteligencia narrativa, cronologías y modelo cartográfico/activos. El render visual y la generación de imágenes no se consideran implementados por el mero hecho de registrar metadatos. Arquitectura común: [documento raíz](../ARQUITECTURA_PRODUCTO_Y_REPARTO_48H.md).
