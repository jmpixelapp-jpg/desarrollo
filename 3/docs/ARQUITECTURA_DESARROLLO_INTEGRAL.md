# Arquitectura de desarrollo integral — Área 3

**Objetivo rector:** las carpetas 1/, 2/ y 3/ constituyen juntas el espacio completo del programa. Cada área implementa su responsabilidad, adaptadores versionados, fixtures y pruebas; la integración debe demostrarse.

## Flujo completo
1. Solicitud explícita del usuario: operación, proyecto/libro, revisión, alcance, idioma/variante y autorización. No hay análisis autónomo.
2. 1: bytes→formatos/OCR→estructura/segmentación→libro canónico, offsets y auditoría.
3. 2: segmentos/evidencia→plan narrativo→entidades/eventos/relaciones/estados/tiempo/conocimiento→grafo y auditoría.
4. **3: operación literaria solicitada** sobre libro y grafo → análisis, continuidad, calidad, escritura asistida, corrección o traducción → QA e informe. Toda salida modificada es artefacto separado y requiere aprobación para reemplazar texto.
5. Informe integral: entradas, revisiones, módulos ejecutados/no ejecutados, dependencias, presupuesto, cobertura, evidencias, incertidumbres, conflictos, omisiones y razones.

## Propiedad de esta área
Propietaria de análisis literario, calidad textual, estilo, continuidad, estructura, arcos, cabos sueltos, informes, asistencia de escritura y flujos de traducción. Consume el libro canónico de 1 y el contexto/grafo de 2; coordina operaciones literarias solicitadas sin alterar el original.
1 no interpreta canon; 2 no redacta traducciones ni duplica análisis literario. Los módulos anfitriones se auditan y reutilizan mediante adaptadores/fixtures; no duplicar a ciegas. No modificar archivos fuera de 3/.

## Orquestación de operaciones literarias
El orquestador de operaciones selecciona workflows según solicitud explícita y coordina adaptadores de 1 y 2 sin importar su fuente. Cada etapa declara ID/versión, operación, idiomas/variantes, entradas/salidas, dependencias, coste, presupuesto, cache key, determinismo, cancelación, errores, evidencia y cobertura.
- Validar solicitud/autorización y construir DAG; no ejecutar capacidades no solicitadas salvo prerrequisitos de la operación.
- Reutilizar resultados solo con proyecto/documento/revisión/perfil/versión/recursos/parámetros coincidentes; invalidar dependientes si cambia fuente o contexto.
- Gestionar presupuestos globales de tiempo, memoria, texto, tokens/modelo, OCR, hallazgos y concurrencia; registrar coste/truncamiento.
- Estados completed/partial/skipped/failed/cancelled y explicación por etapa. No ocultar resultados parciales.
- Preservar evidencia original, offsets UTF-16, procedencia, incertidumbre y revisión. Distinguir ausencia de hallazgo de ausencia real.
- No modificar el manuscrito original. Traducción/rewrite se produce en documento derivado con alineación y trazabilidad; aplicar cambios exige autorización explícita.

## Requisito multilingüe obligatorio
30 idiomas: en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no, ta; **870 pares direccionales**. Admitir variantes BCP 47 (pt-BR/PT, en-US/GB, zh-Hans/Hant), texto mixto y desconocido. Cobertura por idioma/variante/escritura/operación/formato/dirección. Considerar Unicode, grafemas, normalización reversible, offsets UTF-16, CJK, tailandés, RTL, morfología, sintaxis, pragmática, registros y dialectos.
- La traducción exige motor generativo real intercambiable, recursos/licencias declarados y evaluación; reglas deterministas/TypeScript no bastan.
- Preservar voz, tono, ritmo, humor, metáforas, referencias, nombres, tratamientos, glosario, cronología y hechos del grafo.
- QA: cobertura de capítulos/párrafos/notas/tablas, omisiones/adiciones, alteraciones semánticas, terminología, texto sin traducir, formato y alineación fuente-destino.
- Asistencia de escritura: ideación, planificación, redacción, corrección, estilo, registro, fluidez y revisión; diagnóstico, propuesta y aceptación separados.

## Puertas G0–G6
G0 inventario sin duplicación; G1 contrato de entradas/salidas/evidencia/idioma/límites; G2 código funcional; G3 pruebas positivas/negativas/ambiguas/adversariales/regresión/límites/aislamiento/fixtures; G4 typecheck/build/tests en mismo snapshot; G5 integración entre adaptadores, caché/invalidation, presupuesto y fallos parciales; G6 matriz de cobertura verificable. Sin ejecución real, pendiente.

## Secuencia de esta área
1. [ ] Estabilizar paquete: typecheck/build/tests y corregir defectos demostrados; ampliar tests de regresión.
2. [ ] Conectar análisis de calidad, estilo, estructura, continuidad, contradicciones y cabos sueltos mediante adaptadores; no duplicar módulos anfitriones.
3. [ ] Implementar catálogo explícito de operaciones y flujo solicitado por usuario: análisis, corrección, reescritura, escritura asistida y traducción.
4. [ ] Diseñar motor generativo con adaptadores intercambiables locales/instalables, licencias, recursos, límites, disponibilidad, errores y evaluación; JS determinista no sustituye generación.
5. [ ] Desarrollar traducción literaria entre 30 idiomas y 870 direcciones, glosarios, memoria terminológica, voz/tono/contexto, alineación, QA y artefacto destino separado.
6. [ ] Desarrollar asistencia de escritura/revisión en 30 idiomas y variantes con diagnóstico/propuesta/aprobación separados y preservación de voz autoral.
7. [ ] Emitir informe integral: qué se analizó, qué no, hallazgos, evidencia, incertidumbre, decisiones, cobertura y motivos de omisión.

Orden global: A inventario/estabilización; B adquisición canónica; C perfiles lingüísticos; D extracción narrativa/grafo; E orquestador/presupuestos; F análisis y asistencia; G motor generativo/traducción; H QA y cobertura de 30 idiomas/870 pares. Paralelismo solo con contratos claros.

## Estado honesto
Etiquetar implementada y validada, implementada sin validar, parcial, propuesta, pendiente, no compatible o bloqueada. Esta arquitectura no implementa por sí sola orquestador, motor generativo ni los 30 idiomas. Contrato común 1.0.0 sin cambios hasta acuerdo tripartito.
