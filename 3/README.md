# Carpeta 3 — Comprensión de escritos en los 30 idiomas

**Fase 3 · Se abre tras RUNTIME-30 y DATA-30.** Esta carpeta comprende los escritos adquiridos: lenguaje, contexto, diálogos, entidades, acciones, relaciones, tramas, subtramas, cronologías y continuidad.

## Punto de entrada

- [Índice operativo](INDICE_OPERATIVO.md)
- [Mandato de trabajo](INSTRUCCIONES_IA.md)
- [Plan y criterios de aceptación](RESPONSABILIDAD_Y_PLAN_FASE_3_COMPRENSION_30.md)
- [Arquitectura maestra y lista fija](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md)
- [Estado de las tres fases](../ESTADO_INICIAL_FASES_30_IDIOMAS.md)
- [Contrato DTO desde Área 2](docs/CONTRATO_DTO_NARRATIVO_CARPETA_2_PARA_AREA_3.md)
- [Auditoría del motor existente](docs/AUDITORIA_DEL_MOTOR_EXISTENTE.md)

## Estado conocido

Hay módulos propios que extraen señales narrativas y candidatos de acontecimientos, conectores y relaciones temporales; enlazan menciones de entidades con eventos por coaparición; y mantienen índices de referencias, continuidad, diálogo, causalidad, personajes y contexto entre documentos. El enlace nuevo de diálogo citado conserva el predicado de habla y la cita como evidencia, sin inventar hablante. El enlace causal nuevo propone pares de eventos próximos, pero mantiene la dirección causal sin inferir.

La API pública `analyzeNarrativeComprehensionCandidates({ requestId, snapshot, entityMentions?, pronounReferences?, dialogueEvents? })` orquesta en una sola llamada señales, atribución candidata de diálogo, conectores, candidatos causales, relaciones temporales, enlaces de menciones anotadas, grafo de eventos y puentes opcionales de referencias pronominales hacia eventos y participantes de diálogo. La prueba de integración de un relato completo encadena estas capacidades y comprueba la conservación de evidencia. Las pruebas sintéticas y la presencia de léxicos para 30 perfiles **no acreditan comprensión lingüística o narrativa validada en los 30 idiomas**. Persisten dependencias de anotaciones humanas/upstream para identificar personajes, roles, correferencia, hablantes y causalidad; se requiere corpus auténtico adjudicado por idioma y fenómeno. COMPRENSIÓN-30 exige resultados integrados, trazables y evaluados por idioma/fenómeno.

## Responsabilidad

Comprensión lingüística y literaria de los datos adquiridos. La extracción de menciones y relaciones que aún reside físicamente en 2/src está documentada para migración segura en [REUBICACION_RESPONSABILIDADES.md](../2/docs/REUBICACION_RESPONSABILIDADES.md). No se duplicará código ni se romperán dependencias con movimientos improvisados.
