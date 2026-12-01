# Estado de Fase 2 — Obtención de datos originales en 30 idiomas

**Corte de auditoría:** 2026-12-01. **Estado:** preparada documentalmente; ejecución prioritaria después de cerrar Fase 1.

## Evidencia inspeccionada
- `scripts/ingest-own-language-data.mjs` lee los recursos locales staged por Carpeta 1, comprueba integridad/manifiestos y separa corpus de léxico al procesar.
- `package.json` expone `ingest:own-data`, `audit:assistant-corpus` y flujos de recepción original.
- `data/assistant-generated-corpus-pilot/registry.json` declara 291 textos de prueba, 30 idiomas y 97 variantes; indica explícitamente autoría asistida por IA, no autoría humana, revisión nativa pendiente, no gold y exclusión del intake productivo. También declara reutilización del mismo texto base entre variantes.
- El piloto de 291/97 no es el nuevo lote de adquisición de los 30 idiomas base y no debe utilizarse para afirmar que se completó la Fase 2.

## Regla de contabilización
Los textos que cree el proyecto directamente en cada idioma son **datos originales sintéticos de prueba**: contenido real almacenado, útil para QA y desarrollo, pero no corpus humano auténtico. No se incorporan textos de terceros ni se inventan autores, fuentes humanas o revisiones.

## Próximo trabajo al abrir la fase
1. Crear un lote nuevo exclusivamente para los 30 códigos base oficiales.
2. Redactar contenido directamente en cada idioma; no reutilizar la misma semilla traducida.
3. Variar género, tarea, longitud, registro y estructura; cada registro debe tener ID único.
4. Persistir JSONL y manifiesto, calcular SHA-256 desde los bytes reales y verificar cobertura, unicidad y escritura.
5. Mostrar cantidad y estado por cada uno de los 30 idiomas.

No se marca la fase como iniciada/cerrada por el mero hecho de que existan scripts o pilotos de QA anteriores.
