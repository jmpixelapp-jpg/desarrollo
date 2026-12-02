# Estado de Fase 2 — Obtención de datos originales en 30 idiomas

**Corte actualizado:** 2026-12-02. **Estado:** adquisición técnica de Área 2 ejecutable de forma autónoma; adquisición empírica humana todavía pendiente.

## Avance técnico DATA-45 / DATA-46 (2026-12-02)

- DATA-45: el staging de 30 idiomas / 97 variantes se prepara localmente en Área 2, con 194 slots vacíos para corpus literario y dialogal; no depende de leer el catálogo de otra carpeta.
- DATA-46: existe una entrada directa por CLI que recibe texto UTF-8 desde archivo local o stdin, valida idioma/variante contra el catálogo local y llama al observador integrado de Área 2.
- El informe agregado conserva huella SHA-256, métricas por capa, advertencias y rangos parciales; por defecto no expone superficies del manuscrito. La inclusión de spans exige la opción explícita `--include-spans`.
- Las pruebas incorporadas cubren las 30 muestras técnicas base, los 97 tags del catálogo, rechazo de variantes cruzadas, privacidad predeterminada, UTF-8 estricto y ejecución del CLI. Son fixtures sintéticos de QA, no corpus humano ni gold.
- Las variantes se verifican administrativamente, pero todavía se procesan con reglas del idioma base; no se declara especialización regional.
- Las puertas empíricas siguen bloqueadas: G-DATA-30 = 0/30 y G-EXTRACT-30 = 0/30. El intake productivo continúa sin documentos humanos autenticados y revisados.

## Evidencia inspeccionada
- `scripts/ingest-own-language-data.mjs` lee los recursos locales staged por Carpeta 1, comprueba integridad/manifiestos y separa corpus de léxico al procesar.
- `package.json` expone `ingest:own-data`, `audit:assistant-corpus` y flujos de recepción original.
- `data/assistant-generated-corpus-pilot/registry.json` declara 291 textos de prueba, 30 idiomas y 97 variantes; indica explícitamente autoría asistida por IA, no autoría humana, revisión nativa pendiente, no gold y exclusión del intake productivo. También declara reutilización del mismo texto base entre variantes.
- El piloto de 291/97 no es el nuevo lote de adquisición de los 30 idiomas base y no debe utilizarse para afirmar que se completó la Fase 2.

## Regla de contabilización
Los textos que cree el proyecto directamente en cada idioma son **datos originales sintéticos de prueba**: contenido real almacenado, útil para QA y desarrollo, pero no corpus humano auténtico. No se incorporan textos de terceros ni se inventan autores, fuentes humanas o revisiones.

## Próximo trabajo prioritario

1. Ampliar la cobertura técnica por idioma y variante utilizando entradas originales suministradas al CLI; registrar métricas y brechas reales sin elevar gates por fixtures.
2. Endurecer y especializar reglas de escritura, segmentación y puntuación donde existan muestras fuente que permitan verificar el comportamiento.
3. Recibir documentos originales escritos por autores internos en cada idioma/variante; no traducir una semilla común para simular cobertura.
4. Persistir JSONL/manifiestos en el staging privado, verificar bytes y SHA-256 y mantener separados corpus humano, QA sintético y gold revisado.
5. Acreditar autoría, titularidad, permisos, privacidad, revisión competente, anotación y evaluación antes de incrementar G-DATA-30 o G-EXTRACT-30.

No se marca la fase como iniciada/cerrada por el mero hecho de que existan scripts o pilotos de QA anteriores.
