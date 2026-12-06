# DATA-191 — corte medido de trabajo simultáneo y evidencias de adquisición (2026-12-06)

**Área:** DATA-30, carpeta 2  
**Rama:** data30/master-order-audit-fix-2026-12-06  
**PR:** #379 (draft, no fusionada)  
**Naturaleza:** corte técnico de una ejecución CI previa; los cambios posteriores aún necesitan revalidación en su HEAD actual.

## 1. Trabajo ejecutado simultáneamente en el workflow

En el run Área 2→3 **47624137052** se completaron varios recorridos en una misma ejecución:

- Build/type-check independientes de Área 2 y Área 3: success.
- DATA-101 CJK base: 9/9 documentos completos, 0 parciales.
- DATA-102 CJK regional: 10/10 documentos completos, 0 parciales.
- DATA-110 originales asistidos por IA: 30/30 idiomas base completos, 0 parciales; total del inventario own-written observado: 3.076 documentos en 30 idiomas/97 tags.
- Minería CJK: 421 documentos, train/holdout por documento, candidatos sin inserción automática.
- Preflight privado humano 30/97/194, exportación de cola y auditoría de calidad/solapamiento.
- Suite Área 3: 2.874 passed / 0 failed.
- Integración real Área 2→3: 19 passed / 0 failed.
- QA corpus original asistido por IA: success.

El run de referencia terminó con dos fallos en pruebas nuevas de Área 2. Se aislaron como errores de prueba/paginación y se corrigieron en la rama. El run de referencia no debe citarse como PASS final de Área 2.

## 2. Resultados medidos por corpus propio

### DATA-101 CJK base
9/9 documentos completos (zh/ja/th), 0 parciales; 6.299 puntos de código, 5.548 grafemas, 1.742 unidades, 4.073 grafemas no resueltos; 0 discrepancias de script/dirección.

### DATA-102 CJK regional
10/10 documentos completos en 10 variantes, 0 parciales; 4.892 puntos de código, 4.632 grafemas, 1.411 unidades, 3.448 grafemas no resueltos; 0 discrepancias de script/dirección.

### DATA-110 escritos originales base
30/30 documentos completos, 0 parciales; total previo 3.046 y total resultante 3.076; 24.854 puntos de código, 23.706 grafemas, 8.074 unidades, 900 grafemas no resueltos (zh 230, ja 232, th 438); 0 discrepancias de escritura/dirección.

DATA-110 se mantiene como escritura original del proyecto asistida por IA. No es escritura humana ni gold.

### Calidad y similitud
Auditor de calidad: 3.076 documentos, 30 idiomas, 97 tags, 1 documento corto, 0 documentos con baja diversidad léxica, 0 con párrafos repetidos; 188.936 comparaciones, 1 candidato near-duplicate, 0 pares de similitud fuerte y 1 candidato entre variantes. Interpretación diagnostic-only, no juicio de plagio/calidad lingüística y sin efecto en gates.

## 3. Minería CJK train/holdout

El minero v5 procesó 421 documentos propios:
- zh: 285 documentos (235 train / 50 holdout); 3 candidatos n-gram y 150 palabras completas ICU elegibles.
- ja: 68 documentos (58 train / 10 holdout); 15 n-gram y 15 palabras completas elegibles.
- th: 68 documentos (48 train / 20 holdout); 33 n-gram y 25 palabras completas elegibles.

Totales: 51 candidatos n-gram y 190 candidatos de palabra completa. El reporte representa 13 tags CJK. Los candidatos son superficies derivadas literalmente de los escritos propios; el holdout solo aporta evidencia de recurrencia, no aprobación. No hay inserción automática en el léxico de producción ni afirmación de 97/97.

## 4. Recepción humana real

El artefacto DATA-149 del mismo run se descargó y revisó: 194 filas, 97 tags únicos, 30 idiomas base, 97 slots literarios y 97 dialogales. Todos estaban en estado not-received; documentos humanos recibidos = 0; mínimos estructurales cumplidos = 0/194.

Preparar los 194 espacios no crea corpus humano. El intake humano sigue separado y a la espera de obras originales firmadas y revisiones reales.

## 5. Corpus externos autorizados

### Common Voice v27
DATA-189 implementa un downloader API oficial autenticado y privado; DATA-190 descubre metadata por locale exacto y verifica fichas individuales con Croissant. IDs individuales en el registro: nn-NO (cmu5ox9rt00ylmh073m7dl7ij) y th (cmu5x5tj000f2nq0755h8qcy5). nb-NO sigue como listado de catálogo sin ID individual.

La primera consulta general de MDC dio 18/97 coincidencias exactas en los filtros usados; esa consulta omitió nn-NO y th, por lo que se añadió la comprobación directa de fichas individuales. Ese 18/97 es un resultado de consulta preliminar, no cobertura oficial final. El nuevo artefacto tras la comprobación directa está pendiente.

**Adquisición nueva de Common Voice en esta sesión: 0 paquetes, 0 frases, 0 perfiles entrenados.** Se requiere aceptación previa de términos en la web MDC y API key privada del titular. No solicitar ni pegar esa clave en el chat. El comando se ejecuta localmente según DATA-189.

### Otras fuentes
- Wikisource: adaptador habilitado por obra/jurisdicción con pin de revisión y revisión regional; no se procesó obra nueva en este corte.
- PleIAs Common Corpus: full-text bloqueado por el límite row-group; inspección del footer no es texto adquirido.
- Tatoeba: imports/perfiles históricos no reutilizables.
- FineWeb-2/CommonCrawl y candidatos NBdigital/Aozora/Gutenberg: revisión de derechos/términos por documento/obra pendiente.

## 6. Revalidación pendiente

Después del run 47624137052 se corrigieron dos fallos de la suite Área 2:
1. La prueba de privacidad confundía el nombre de un campo excluido (sentence_id) con la conservación de valores/IDs.
2. El paginador aceptaba una página vacía antes del total anunciado.

Además se endureció la igualdad literal de locale en registro/descarga/descubrimiento y se añadieron regresiones contra inferencia de variante base.

El HEAD que contiene estas últimas correcciones requiere build, suite Área 2, suites de Áreas 1/3 e integración 2→3/transversal. Hasta que terminen en success, no declarar PASS final ni fusionar la PR.

## 7. Próximos frentes simultáneos

1. Revalidar el HEAD y corregir cualquier fallo restante.
2. Examinar el artefacto actualizado DATA-190 y fijar más IDs/locale individuales solo tras metadata API/Croissant exactas.
3. Obtener del propietario la ejecución local autenticada DATA-189 después de aceptar términos en MDC; importar por locale, auditar y entrenar únicamente sobre los recibos reales autorizados.
4. Mantener el trabajo CJK, perfiles, reglas Unicode/segmentación, deduplicación, observación, calidad, evaluación IA y documentación mientras la adquisición externa sigue su dependencia de credenciales.
5. Recibir obras humanas reales y completar revisiones, sin convertir escritos AI-assisted o corpus externos en originales humanos/gold.


## Revalidación verde de integración — 2026-12-06

**Commit probado:** 066363b74f2ed4ab2b72c5cd206c0a5cc186def0. Estos resultados son válidos para ese commit, no se extrapolan a commits posteriores de la rama.

- Workflow Área 2→3 [47624881037](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47624881037): success. Build/typecheck Áreas 2 y 3; descubrimiento metadata-only Common Voice; DATA-101/CJK con holdout; DATA-110 30 idiomas; preflight 30/97/194; exportación/publicación cola DATA-149; auditoría de calidad own-written; DATA-134 overlap read-only; QA original 30/97; suite Área 2 **1.326/1.326**; suite Área 3 **2.874/2.874**; integración real 2→3 **19/19**.
- Workflow transversal [47624881011](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47624881011): success. Build/typecheck y verificaciones de los paquetes originales; suite Área 1 **2.379/2.379**; suite Área 2 **1.326/1.326**; suite Área 3 **2.874/2.874**; integración cruzada **34/34**.
- La suite Área 2 que había fallado 1.322/1.324 en el run anterior quedó verde en el commit probado: **1.326/1.326**.

**Límite de validez:** tras el commit probado se agregaron cambios posteriores al descubrimiento directo de locale, el rechazo de inferencia base→regional, el diagnóstico de campos MDC y el conteo de filas TSV. El HEAD actual de la PR es posterior; no existe aún un run completo que pruebe ese HEAD exacto. Mantener la PR sin fusionar hasta su revalidación.


## Actualización posterior — comprobaciones estrictas de Common Voice y límites de CI (2026-12-06)

- Se endureció la igualdad literal entre el tag objetivo y el locale del dataset en registro, descarga y descubrimiento. Un locale base (por ejemplo nn) no se asigna a nn-NO.
- El downloader ahora informa filas totales del TSV, filas descartadas por flags del proveedor, filas elegibles y registros aceptados, sin incluir IDs de sentencia ni texto en el recibo agregado.
- DATA-190 realiza la verificación directa de cada ficha individual registrada. Si la verificación live de detalles/Croissant falla, elimina cualquier match más débil del buscador general para ese mismo ID. El diagnóstico enumera los nombres de los campos que no coinciden.
- La descarga/importación/entrenamiento Common Voice sigue en 0; no hubo API key ni aceptación de términos por el titular en esta sesión.
- Los runs exitosos 47624881037 y 47624881011 prueban el commit 066363b74f2ed4ab2b72c5cd206c0a5cc186def0, anterior a estos endurecimientos y al diagnóstico de metadata. La suite Área 2, suite Área 3 e integraciones pasaron en ese commit, pero no son PASS del HEAD actual. La rama actual requiere revalidación específica.
