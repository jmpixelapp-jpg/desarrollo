# LNG-011B.27 — Sondas candidatas propias de segmentación de palabras para 97 variantes

**Área:** 1 — Ingesta  
**Familia candidata:** `word-segmentation`  
**Cobertura:** 30 idiomas base · 97 etiquetas BCP 47 · 194 muestras  
**Estado:** borrador original asistido por IA; revisión nativa pendiente; no gold, no corpus empírico y no integrado en paquetes activos.

## 1. Contenido publicado

El lote contiene dos sondas breves por cada variante del catálogo. Cada documento registra el texto original, una lista de segmentos candidatos y spans de palabra con offsets UTF-16. La secuencia de segmentos debe reconstruir el texto exactamente, sin omitir ni duplicar unidades.

Se conservan dos modos de propuesta:
- `space-delimited-unit-candidate`: propone unidades separadas por espacios para escrituras y usos que los emplean;
- `script-specific-no-space-candidate`: propone límites candidatos sin insertar espacios en chino, japonés y tailandés.

En chino, las muestras Hans y Hant se redactan separadamente según el tag de escritura. Los tags regionales heredan una baseline del idioma base; el lote no afirma diferencias léxicas ni dialectales entre regiones.

## 2. Procedencia y límites

Cada fila conserva:
- `authorship=assistant-generated-original-draft`;
- `sourcePolicy=no-third-party-dataset-used`;
- `reviewStatus=pending-native-speaker-review`;
- `goldStatus=not-gold`;
- `empiricalCorpusStatus=not-empirical-corpus`;
- `humanAdjudicationRequired=true`;
- `packageIntegration=false`.

Los límites propuestos no son fronteras lingüísticas adjudicadas, diccionarios, morfología ni ground truth. Los idiomas con segmentación sin espacios requieren especial revisión competente; también se deben revisar clíticos, partículas, afijos y convenciones de tokenización antes de cualquier uso lingüístico.

La presencia de 194 filas demuestra que el paquete candidato fue producido y preservado; no acredita uso real, frecuencia, representatividad, calidad nativa o aprobación de derechos. No se usa para entrenar ni evaluar como gold.

## 3. Archivos y comandos

- Datos: `data/own-language-packs/drafts/word-segmentation-97-v0.1.0/samples.jsonl`.
- Índice: `data/own-language-packs/drafts/word-segmentation-97-v0.1.0/registry.json`.
- Generador: `scripts/create-own-word-segmentation-draft.mjs`.
- Pruebas: `tests/own-word-segmentation-drafts.test.mjs`.
- Crear lote nuevo (no sobrescribe): `npm --prefix 1 run draft:word-segmentation`.
- Verificar: `npm --prefix 1 run verify:word-segmentation-drafts`.

El verificador reconstruye el texto desde los segmentos, verifica límites UTF-16, IDs únicos, dos muestras por variante y los estados obligatorios. La prueba de integración compara los bytes y el registro publicado con una regeneración determinista desde los 30 manifiestos actuales.

## 4. Criterios de admisión posteriores

Para promover cualquier muestra se exige corrección por revisor competente del idioma y variante, evidencia de uso/convención, trazabilidad de autoría y derechos, adjudicación de desacuerdos y separación entre propuestas y referencias aprobadas. No se deben convertir los segmentos candidatos en gold solo porque el test estructural pase.

**Efecto de esta entrega:** 97 variantes disponen de una base candidata de segmentación de palabras (194 sondas). Ningún manifiesto activo se modifica y G-DATA-30 permanece bloqueada.
