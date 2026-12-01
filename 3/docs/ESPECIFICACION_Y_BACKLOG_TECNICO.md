## Restricción obligatoria — implementación propia

Todas las casillas de este backlog se resolverán mediante componentes diseñados y desarrollados por el proyecto. Queda prohibido seleccionar o integrar motores de terceros, bibliotecas de dominio, OCR externo, detectores, analizadores, correctores, traductores, APIs o modelos preentrenados. En particular, sustituir el punto de «seleccionar motor generativo local/instalable» por desarrollar un motor de traducción propio y evaluar su viabilidad con recursos, datos y pruebas propios. Ningún wrapper sobre un modelo externo se considera implementación propia. Ver `docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md`.

> **PRIORIDAD MÁXIMA:** seguir `docs/PRIORIDAD_30_IDIOMAS_OBTENCION_E_INTERPRETACION.md`. Completar primero la obtención y preservación verificable de datos en los 30 idiomas (Fase A); la interpretación multilingüe (Fase B) no comienza como objetivo prioritario hasta superar la Puerta A. El resto del backlog queda subordinado a esta secuencia.

# ESPECIFICACIÓN Y LISTA DE TRABAJO — ÁREA 3: ANÁLISIS, ESCRITURA Y TRADUCCIÓN
**Propietaria:** diagnóstico lingüístico/literario, continuidad, escritura asistida, traducción y QA editorial.  
**Estado:** backlog técnico; capacidades experimentales existentes no equivalen a cobertura completa.

## 1. Auditoría y reutilización
- [ ] Inspeccionar módulos anfitriones de proofreading, literary analysis, consistency, open-thread, scene-continuity, structure, transitions y otros relacionados.
- [ ] Registrar exports, algoritmos, entradas/salidas, evidencia, idiomas, límites, pruebas, consumidores y solapamientos.
- [ ] Auditar el paquete local text-quality/style-metrics: reglas, falsos positivos, homógrafos, abstención, offsets, límites y cobertura.
- [ ] Crear adaptadores y fixtures; no duplicar analizadores anfitriones a ciegas.

## 2. Catálogo de operaciones bajo solicitud explícita
- [ ] Definir operaciones, alcance, inputs, idioma/variante, revisión, permisos, salida, cancelación y prerequisitos.
- [ ] Análisis de calidad/ortografía/gramática/redacción.
- [ ] Análisis de estilo, voz, tono, ritmo, diálogo y registro.
- [ ] Análisis de estructura, capítulos, escenas, arcos, progresión, tensión y transiciones.
- [ ] Auditoría de trama, objetivos, conflictos, causalidad, promesas, misterios y resoluciones.
- [ ] Auditoría de continuidad de personajes, estados, objetos, lugares, relaciones y cronología.
- [ ] Auditoría de contradicciones, cabos sueltos, subtramas y elementos abandonados.
- [ ] Diagnóstico de información faltante y claridad; distinguir sospecha de certeza.
- [~] Informes priorizados (PARCIAL): informe ordenado por gravedad declarada, procedencia y localizadores UTF-16; pendientes calibración de confianza, alternativas editoriales y navegación visual del anfitrión.

## 3. Análisis lingüístico por idioma
- [ ] Ortografía, puntuación, tipografía, gramática, morfología, sintaxis y concordancia por perfil.
- [ ] Redacción: claridad, ambigüedad, redundancia, repetición, muletillas, fluidez y cohesión.
- [ ] Léxico, colocaciones, idiomatismos, dialectos, registros, pragmática y nombres propios.
- [ ] Estilo, voz autoral, ritmo, cadencia, longitud, exposición, diálogo y género.
- [ ] Reglas de abstención ante ambigüedad y vocabularios incompletos.
- [ ] Evaluación de precisión/recall por idioma, variante y fenómeno.

## 4. Escritura asistida
- [ ] Ideación, planificación, desarrollo de personajes/escenas/tramas y estructura.
- [ ] Redacción/continuación bajo instrucción y contexto del libro.
- [ ] Corrección y reescritura con objetivo explícito, preservando voz autoral.
- [ ] Control de género, idioma, variante, tono, registro, audiencia y restricciones.
- [ ] Comparación original/propuesta, explicación de cambios y alternativas.
- [ ] Diagnóstico, propuesta y aceptación en estados separados.
- [ ] Documento derivado/versionado; aplicar al manuscrito solo con autorización.

## 5. Traducción literaria de libros completos
- [ ] Diseñar y desarrollar un motor de traducción propio; evaluar viabilidad, algoritmos, corpus propios, hardware, RAM/VRAM, CPU/GPU, tamaño, latencia, seguridad y uso offline. Prohibido integrar APIs, motores, modelos preentrenados o paquetes de terceros.
- [ ] Adaptador de inferencia intercambiable, con versión/configuración y límites.
- [ ] Solicitud expresa con libro, origen confirmado, destino/variante, estilo y preferencias.
- [ ] Procesar libro entero con cobertura de capítulos, bloques, notas, tablas y elementos.
- [ ] Usar contexto de 2: entidades, relaciones, cronología, conocimiento, secretos, objetos, lugares y hechos.
- [ ] Mantener glosario, memoria terminológica, nombres, tratamientos y transliteraciones por proyecto/obra.
- [ ] Traducir preservando sentido, intención, voz, tono, ritmo, humor, metáforas, referencias y registro.
- [ ] Alinear segmentos fuente/destino y conservar estructura editorial.
- [ ] QA por segmento y libro: omisiones, adiciones, alucinaciones, sentido, terminología, continuidad, texto sin traducir y formato.
- [ ] Ambigüedades con alternativas/revisión humana; regeneración selectiva.
- [ ] Exportar documento traducido separado + informe; jamás sobrescribir original.
- [ ] Validar los 870 pares direccionales de forma independiente.

## 6. Orquestación e informes
- [ ] Planificar operación por solicitud, dependencias y presupuesto.
- [ ] Consumir adaptadores 1/2 sin imports cruzados.
- [ ] Caché por revisión/perfil/modelo/recursos/configuración y invalidación.
- [ ] Reportar capacidades ejecutadas/no, evidencia, cobertura, fallos, coste y razones.
- [ ] Preservar decisiones aprobadas y versiones de artefactos derivados.

## 7. Criterios de aceptación de área
- [ ] Cada hallazgo explica problema, impacto, evidencia, confianza y límites.
- [ ] No afirmar que algo falta/cierra/contradice sin rastrear el libro completo o explicar la cobertura.
- [ ] Toda propuesta de escritura se distingue del texto aceptado.
- [ ] Traducción solo se declara completa con cobertura total y QA; artefacto separado.
- [ ] Cada idioma/operación y par de traducción tiene corpus, pruebas y evaluación propia.
- [ ] Ninguna operación se dispara autónomamente.


## Estado de taxonomía editorial — 2026-11-29

La taxonomía base de hallazgos 1.0.0 está implementada sin validar en `src/finding-taxonomy.ts`, exportada por el índice público y documentada en `docs/TAXONOMIA_HALLAZGOS.md`. Incluye vocabularios versionados y validación de evidencia exacta contra el snapshot. Se definieron 11 pruebas; siguen sin ejecutarse porque no se ha obtenido un checkout ejecutable del snapshot exacto de `main` en esta sesión.

Esta implementación no cierra LIT-015: todavía faltan consumidores de la taxonomía, agregación de informes, priorización sustentada, navegación de evidencia y alternativas editoriales. Tampoco habilita por sí misma las operaciones de continuidad, trama, escritura o traducción.


## P0 — Endurecer la entrada de evidencia real de corpus (Área 3)

- [x] Excluir manifestaciones declaradas como sintéticas incluso cuando el resto de los estados aparezca aprobado.
- [x] Exigir documentos monolingües y que el idioma gold único coincida con el idioma evaluado.
- [x] Validar coherencia de base de derechos, clasificación de datos y disposición PII.
- [x] Validar sintaxis BCP 47 e identificadores de escritura ISO 15924 sin presentar estas comprobaciones como validación de registro.
- [ ] Recibir DTO versionado del productor con `sourceOrigin` y evidencia explícita de adjudicación gold.
- [ ] Recibir snapshots serializados auténticos y verificar referencias/digests contra originales autorizados.
- [ ] Mantener todos los idiomas pendientes hasta revisar tres documentos independientes por idioma y todas las evidencias requeridas.

Estado: implementación escrita; validación CI pendiente para el commit de esta ampliación. No acredita corpus real ni inicia la Fase B.


## P0 — Resultado de CI del gate readiness 0.2.0

El primer intento de CI reportó errores TypeScript por accesos de arreglo potencialmente indefinidos dentro del parser BCP 47. Se corrigieron con un lector de índice seguro; el compilador mantiene sus reglas estrictas.

- Commit correctivo: `adef76233c454a95fdf99d9af959792a18fa0cf2`.
- Área 3 #46552439233: SUCCESS, 1120/1120.
- Área 2→3 #46552439047: SUCCESS, 699/699 + 1120/1120 + 15/15.
- Global 1→2→3 #46552439067: SUCCESS, 892/892 + 699/699 + 1120/1120 + 21/21.

El estado de adquisición no cambia: 0/30. No pasar a interpretación con esta validación técnica.


## Bloqueo de adquisición prioritario — alcance de variantes (readiness 0.5.0)

- [x] Hacer obligatorio el alcance explícito de variantes para `candidate-ready`.
- [x] Exigir origen del inventario en los manifiestos de Área 1.
- [ ] Consumir el inventario maestro real de los 30 paquetes cuando el productor lo publique.
- [ ] Recibir originales auténticos autorizados y verificar bytes, derechos, privacidad, Unicode, offsets y extracción.
- [ ] No abrir interpretación gold real hasta superar Puerta A.
