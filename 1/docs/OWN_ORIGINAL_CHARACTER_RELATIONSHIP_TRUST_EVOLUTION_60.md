# OWN-BASE-CHARACTER-RELATIONSHIP-TRUST-60

**Fecha:** 2026-12-02  
**Archivo:** `data/own-language-packs/drafts/own-original-character-relationship-trust-evolution-60-v0.1.0.jsonl`  
**Cobertura:** 30 idiomas base; un vínculo profesional establecido y un evento posterior de debilitamiento de confianza por idioma.

## Contenido creado

- **30 eventos de relación establecida** (`relationship-established`): Niko y Asha trabajan como archivistas del pueblo; desde la perspectiva de Niko, él confía en Asha para custodiar documentos confidenciales.
- **30 eventos de relación debilitada** (`relationship-weakened`): después de que Asha lee en público una nota sellada de Niko, él declara que ya no confía en ella para custodiar registros privados.

Cada par comparte `relationshipId`, `timelineId`, observador y contraparte. La perspectiva se mantiene explícitamente en Niko; no se crea una afirmación recíproca sobre lo que Asha piensa de la relación. El evento inicial tiene orden 100 y el posterior orden 200.

## Criterio interpretativo y cautela

La secuencia presenta un debilitamiento de confianza desde la perspectiva de Niko. No demuestra que ambos personajes interpreten el vínculo del mismo modo, no adjudica la intención de Asha y no califica el cambio como incoherencia. Una ruptura de confianza puede ser deliberada y funcional para la trama.

Los ejemplos se redactaron directamente en cada lengua objetivo. No se tradujeron desde una oración pivote ni se copiaron, importaron o adaptaron textos o corpus de terceros.

## Anotación e integridad

Cada registro contiene:
- código/tag base, escritura, dirección y offsets UTF-16;
- `relationshipId`, IDs de observador y contraparte, `timelineId`, tipo profesional y perspectiva;
- tipo de evento (`established` o `weakened`) y orden cronológico declarado;
- oración completa y spans de observador, contraparte y evidencia del evento;
- autoría original asistida, política de no uso de datasets de terceros y estados de revisión separados.

Prevalidación:
- 60 filas JSONL.
- 30/30 idiomas, dos eventos por idioma.
- 30 pares relacionales enlazados.
- 60 IDs y 60 oraciones únicas.
- 240 spans UTF-16 exactos (cuatro por registro).
- Cero autorrelaciones, cero errores de offsets y orden 100 antes de 200 en los 30 pares.

## Verificación automatizada

- Verificador: `scripts/verify-own-character-relationship-trust-evolution-60.mjs`.
- Pruebas: `tests/own-character-relationship-trust-evolution-60.test.mjs`.
- Comando: `npm run verify:character-relationship-trust`.

Las pruebas comprueban cobertura, vínculos, perspectiva, ausencia de autorrelaciones, integridad de spans y rechazo de IDs duplicados. Validan estructura y anotación declarada; no certifican naturalidad lingüística, interpretación de la relación ni la perspectiva de ambos personajes.

## Estado y límites

Borradores originales asistidos por IA (`candidate`). Revisión por hablantes competentes, derechos y privacidad pendientes. No son corpus empírico humano, gold, material aprobado ni paquetes integrados. No modificar los manifiestos activos ni aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30 por la creación de este lote.
