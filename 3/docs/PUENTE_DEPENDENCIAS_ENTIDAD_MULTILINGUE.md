# Puente multilingüe entre menciones de entidad y dependencias

**Versión:** 0.2.0  
**Consumidor actualizado:** `multilingual-event-participant-bridge.ts` acepta la versión 0.2.0; su fixture de integración usa la misma versión.  
**Módulo:** `src/multilingual-entity-dependency-bridge.ts`  
**Ámbito:** Área 3 / COMPRENSIÓN-30.

## Propósito

Cruzar menciones de entidad previamente anotadas con relaciones de dependencia previamente anotadas. El puente solo crea un enlace cuando coinciden exactamente el identificador de proposición y el span del participante en el mismo proyecto, documento y revisión.

No descubre entidades, no analiza sintaxis por sí mismo, no resuelve correferencia y no determina causalidad ni agencia.

## Validaciones de entrada

- Exige versiones compatibles de los informes upstream (0.1.0).
- Exige identidad documental válida y coincidente entre ambos informes.
- Rechaza IDs vacíos, no canónicos o duplicados de menciones y relaciones.
- Exige `entityLinkStatus: explicit-id-only` y procedencia `human-authored` o `synthetic-test` en cada mención.
- Verifica la identidad documental, offsets enteros, span no vacío y longitud UTF-16 del fragmento de evidencia.
- Valida los campos de participante, función sintáctica, voz, rol y estado de expresión.
- Un participante marcado `expressed` debe aportar evidencia textual; participantes `not-expressed` o `unknown` sin evidencia permanecen sin enlace.
- Menciones duplicadas sobre el mismo span y proposición se conservan como ambiguas y no se asignan a una relación.

## Salida

Cada enlace incluye IDs de mención, entidad, proposición, participante y relación; evidencia literal; función sintáctica, voz y rol semántico como campos separados; estado de expresión; coincidencia `exact-span`; y procedencia de ambas anotaciones.

Los informes incluyen listas de menciones y relaciones sin emparejar, menciones ambiguas y conteos separados para enlaces sintéticos y anotaciones humanas. Un enlace humano solo refleja procedencia declarada en el DTO: el puente no autentica revisores ni acredita validez lingüística.

## Pruebas

Se añadieron casos sintéticos para coincidencia exacta, diferencias de span/proposición, múltiples relaciones, menciones duplicadas ambiguas, entradas sin evidencia, revisión documental discordante, procedencia, roles separados, IDs duplicados y rechazo de participantes expresados sin evidencia.

**Estado de ejecución:** las pruebas se añadieron al repositorio, pero no se ejecutaron localmente en esta sesión. La CI remota debe confirmar typecheck, build y suite. Ningún fixture sintético cuenta como corpus o validación humana.

## Límites pendientes

1. Incorporar validación de spans contra el snapshot original cuando el consumidor disponga de él; esta versión comprueba la consistencia estructural y la longitud del fragmento, no puede reconstruir el texto completo desde el DTO.
2. Añadir pruebas de propiedades para entradas grandes y combinaciones adversariales de IDs/span.
3. Conectar con snapshots reales versionados de DATA-30 cuando estén disponibles y aprobados.
4. No atribuir cobertura semántica por idioma a este puente: depende de anotaciones upstream y requiere gold humano por variante y tarea.
