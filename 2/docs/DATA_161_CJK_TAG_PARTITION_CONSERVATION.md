# DATA-161 — conservación de particiones y evidencia CJK por tag

**Fecha:** 4 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** integrado en `main` mediante PR #337 (commit `e7555949192bf62c5df99a72d4be7f1e10be458b`). CI aprobó Área 2 (1.198/1.198), Área 3 (2.583/2.583), integración 2→3 (16/16) y el workflow transversal.

## Objetivo

Evitar que una cola de revisión CJK acepte informes cuyos totales por tag regional contradigan el agregado del idioma base o cuya evidencia train/holdout parezca más fuerte en un tag que en el agregado que lo contiene.

## Cambios

- Exige que los informes CJK v5 incluyan `byTag`; rechaza informes que pierdan la desagregación regional.
- Suma por idioma los documentos, `trainDocuments`, `holdoutDocuments` y `partialDocuments` de todos sus tags y exige igualdad exacta con el estado agregado del idioma.
- Cuando una candidata por tag también está presente en la lista agregada visible del idioma, cada canal se compara por separado (`exactBoundaryNgram` e `icuWholeWord`). Ninguna de sus cuatro métricas de evidencia puede exceder el agregado del mismo canal.
- Los candidatos omitidos por los límites top-N no se inventan ni se reconstruyen; por eso la comparación de candidatos se limita a superficies presentes en ambos niveles.
- La cola incorpora `partitionConservation`, `tagPartitionConservationVerified` y el contador de comparaciones para que el resultado sea inspeccionable.
- La conservación de particiones sigue siendo un control técnico. La evaluación lingüística corresponde al asistente de IA conforme a DATA-189; no hay requisito de revisión nativa humana independiente. Los resultados de esta auditoría no insertan automáticamente términos en el léxico. Los datos externos pueden adquirirse para desarrollo/entrenamiento bajo DATA-159 y se contabilizan por separado de los originales propios. Los gates mantienen sus criterios de evidencia, no una espera por validación humana.

## Pruebas añadidas

- Conservación exacta de particiones en zh/ja/th.
- Rechazo de un informe que redistribuye train/holdout dentro de un tag aunque conserve el total de documentos.
- Rechazo de evidencia por tag que excede la evidencia agregada del mismo idioma/canal.
- Rechazo de informes v5 sin desglose por tag.
- Aserciones de que la salida registra la conciliación sin filtrar pasajes, IDs, rutas ni hashes.

## Validación

Ejecutar desde la raíz:

```bash
npm --prefix 2 test
```

El ejecutor de pruebas del proyecto omite por nombre de archivo los módulos heredados de corpus externos retirados por la política vigente; no desactiva pruebas de DATA-30 ni vuelve a habilitar operaciones externas. La prueba de fixture verifica las invariantes de forma reproducible; no reemplaza la ejecución sobre todos los escritos propios ni certifica corrección lingüística. El informe agregado no promueve términos al léxico y no desbloquea COMPRENSIÓN-30.
