# Desarrollo — Motor Literario y creador de mundos

**Entrega objetivo:** 3 de diciembre de 2026.

Este repositorio reúne el desarrollo de un producto integral para crear idiomas ficticios, mundos, mapas, personajes, animales, criaturas, objetos, lugares, tramas y cronologías; escribir y analizar obras; y mantener coherencia entre todos esos elementos.

## Arquitectura y reparto

- [Arquitectura integral y responsabilidades de las tres áreas](ARQUITECTURA_PRODUCTO_Y_REPARTO_48H.md)
- [Auditoría inicial de capacidades y brechas](AUDITORIA_ALCANCE_PRODUCTO_2026-12-01.md)
- [Plan de entrega de 48 horas](SPRINT_ENTREGA_48_HORAS_2026-12-01.md)

| Carpeta | Responsabilidad | Documento de entrada |
|---|---|---|
| `1/` | Ingesta, recursos lingüísticos y constructor de idiomas ficticios | [Alcance del Área 1](1/PRODUCTO_Y_RESPONSABILIDAD_AREA_1.md) |
| `2/` | Construcción del mundo, cartografía e inteligencia narrativa | [Alcance del Área 2](2/PRODUCTO_Y_RESPONSABILIDAD_AREA_2.md) |
| `3/` | Interpretación, creación asistida, continuidad y evaluación | [Alcance del Área 3](3/PRODUCTO_Y_RESPONSABILIDAD_AREA_3.md) |
| `base de datos/Motor-Literario/` | Runtime anfitrión, contratos, persistencia local, sincronización e integración | [README del runtime](base%20de%20datos/Motor-Literario/README.md) |

## Reglas de trabajo

1. Cada área implementa solo su responsabilidad y publica contratos versionados.
2. No duplicar código entre áreas ni mover módulos sin revisar dependencias, consumidores y pruebas.
3. El anfitrión conecta las operaciones y presenta la interfaz.
4. No afirmar que mapas, imágenes o idiomas ficticios están generándose hasta demostrar el flujo ejecutable.
5. Los 30 idiomas base de infraestructura no son los idiomas ficticios que los usuarios pueden crear.
6. Datos sintéticos originales son QA; no son corpus humanos ni datos empíricos.
7. Manuscritos y canon no se modifican automáticamente.
8. Cada tarea se cierra con implementación, tests ejecutados, integración y evidencia.

## Estado de verdad

La documentación describe el alcance y dirige el trabajo, pero no certifica implementación. Consulte la auditoría de brechas antes de planificar una entrega y actualice esa auditoría cuando una capacidad P0 se demuestre en el runtime.
