# Carpeta 2 — Obtención y almacenamiento de datos originales en 30 idiomas

## Estado de ejecución vigente — 3 de diciembre de 2026 (revalidado)

### DATA-110 — adquirido técnicamente, no gold
La PR #109 añade 30 escritos originales asistidos por IA, uno por idioma base, tres párrafos por escrito y escenarios distintos redactados directamente en cada idioma. CI #47148550607 confirmó `acquireSourceText` **30/30 completos**, 0 parciales, 0 discrepancias de escritura/dirección, unicidad global y deduplicación 2.989 → 3.019. SHA-256 del JSONL: `f4d37ad196301d2e1fda42ab256e55ae0b879608a863176c8a3e772742ba1c81`.

No es escritura humana certificada, corpus gold ni revisión nativa. No cuenta las 67 variantes regionales como cubiertas por sí solo.

### Calidad CJK y trazabilidad
La cohorte CJK integrada contiene 418 documentos (zh 284, ja 67, th 67), partición documental 339 train / 79 holdout. El minero estándar genera automáticamente la cola de revisión: 194 superficies únicas, 38 coincidencias entre canales, 0 inserciones automáticas aprobadas al léxico. Persisten señales de segmentación (9.043 tramos / 47.024 grafemas) que requieren revisión; 0 offsets de origen erróneos y 0 tramos sin cobertura ICU no equivalen a corrección morfológica.

### Fuentes externas — auxiliares, no corpus original
Tatoeba CC0: 86.952 frases, 20/30 idiomas; solo 5 perfiles auxiliares alcanzan el umbral provisional, 15 son de volumen bajo y 10 están ausentes. Common Voice v27.0 está publicado y el catálogo de proyecto identifica 27/30 idiomas base y 29/97 tags, pero el workspace aún tiene 0 paquetes/archivos/frases/modelos locales; requiere descarga autorizada de Mozilla Data Collective y attestation CC0 por locale.

### Brecha de recursos lingüísticos
El auditor de paquetes registra 1.358 pares familia/variante requeridos para 30 paquetes y 97 tags; solo 60 están declarados/íntegros, 0 tienen aprobación de revisión, 1.298 faltan y 1.298 no están verificados. La preparación privada Tatoeba ampliada sigue sin recibo final. DATA-110 no cambia esas cifras.

### Puertas
`G-DATA-30 = 0/30` y `G-EXTRACT-30 = 0/30` permanecen sin cambiar. La adquisición técnica de un lote no certifica naturalidad humana. La Fase 2 no se declara cerrada por DATA-110 y la Fase 3 no debe comenzar hasta que las puertas y criterios vinculantes de la Fase 2 hayan sido satisfechos. No modificar DATA-30 principal, el runtime ni el producto con estos lotes.

---

Esta carpeta es responsable de la **Fase 2**. Comienza cuando la Carpeta 1 haya superado su puerta de salida 30/30.

La lista oficial y las reglas completas están en [la prioridad maestra](../PRIORIDAD_MAESTRA_30_IDIOMAS.md).

## Trabajo obligatorio
- Crear textos originales directamente en cada uno de los 30 idiomas; no traducir una misma semilla.
- Producir lotes equilibrados que incluyan los 30 idiomas en cada entrega.
- Variar temas, tareas, géneros, longitud, registro y estructuras.
- Guardar texto y metadatos en archivos versionados, con IDs únicos y hashes calculados.
- Probar que ningún idioma quede vacío, que no haya duplicados y que la escritura sea compatible.
- Mantener separadas las categorías: sintético original creado por el proyecto, revisado lingüísticamente y humano auténtico.

## Honestidad de procedencia
Los textos que redacta el asistente son datos originales sintéticos de prueba. Son contenido real almacenado y sirven para desarrollar y probar el programa; no son respuestas humanas ni corpus humano auténtico. No atribuirlos a personas, no inventar consentimiento y no incorporar contenido de terceros.

## Criterio de cierre
Los 30 idiomas tienen archivos con registros originales no vacíos, integridad verificada y cantidades visibles por idioma. Solo entonces la Carpeta 3 debe ejecutar la interpretación sobre estos datos almacenados.
Revalidación final del HEAD `400be9ab6705f8ec91c3585e29fdd2076ca20f35`: Área 2 1.144/1.144, Área 3 2.303/2.303, integración 2→3 16/16; transversal Área 1 1.953/1.953, Área 2 1.144/1.144, Área 3 2.303/2.303, integración 23/23. Ambos workflows success. La cola CJK incluye prueba exacta de 194/38/0 y estado pending-native-linguistic-review.
