# DATA-190 — orquestación paralela de corpus autorizados y entrenamiento auxiliar

**Fecha:** 2026-12-10  
**Área:** 2 — DATA-30  
**Estado:** orquestador implementado y pruebas unitarias añadidas; ejecución integral pendiente en un runner con Node 22.13+ y acceso HTTPS.

## Ejecución conjunta

Desde la carpeta `2`:

```bash
npm run train:data30-authorized-parallel
```

La ejecución inicia en paralelo dos pipelines independientes, sin secretos ni claves:

1. **MASSIVE 1.1:** descarga el archivo oficial, valida su hash/estructura y los 29 locales exactos; después entrena el clasificador neuronal auxiliar de intenciones usando el esquema de ponderación jerárquica. Conserva train/validation/test separados y las métricas por idioma.
2. **Tatoeba CC0:** descarga exclusivamente el export CC0 oficial, valida origen HTTPS, formato, integridad y elegibilidad de texto; después prepara el corpus privado y entrena perfiles auxiliares de superficie lingüística.

Los resultados no se mezclan entre datasets. MASSIVE es supervisión de intención/slots; Tatoeba es material de frases para perfiles lingüísticos. Ninguno se etiqueta como corpus narrativo gold ni como cobertura probada de comprensión narrativa. Los textos permanecen en staging privado y los informes agregados/modelos derivados son los únicos artefactos destinados a publicación.

Para fijar una versión reproducible:

```bash
npm run train:data30-authorized-parallel -- --dataset-version 2026-12-10
```

## Límites y seguridad

- No requiere `MDC_API_KEY`, token de Hugging Face ni credenciales externas.
- No incorpora el contenido externo al inventario de escritos originales DATA-30.
- No infiere variantes regionales que no estén explícitas en la fuente.
- Los 29 tags MASSIVE corresponden a 28 idiomas base; checo y ucraniano no están en MASSIVE.
- Tatoeba CC0 solo cubre los registros del export CC0; no se sustituye por el export general CC-BY.
- La ejecución paralela coordina procesos independientes; no combina splits ni permite que test participe en optimización.

## Validación pendiente

Las pruebas unitarias comprueban el plan de ejecución y la validación del identificador de snapshot. La ejecución integral debe comprobarse en Actions o en una máquina con Node 22.13+, red HTTPS y espacio temporal suficiente. No se declara descarga, entrenamiento ni mejora de métricas hasta que exista un recibo nuevo de ejecución.
