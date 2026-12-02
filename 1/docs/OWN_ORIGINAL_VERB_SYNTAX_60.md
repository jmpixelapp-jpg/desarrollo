# Paradigmas verbales y subordinación causal — 30 idiomas

**Lote:** `OWN-BASE-VERB-AND-SYNTAX-60-2026-12-01` · **Versión:** 0.1.0 · **Fecha:** 2026-12-01  
**Archivo:** `data/own-language-packs/drafts/own-original-verb-syntax-60-v0.1.0.jsonl`  
**Commit del archivo:** `34347200c776b27b75b7c34efeb2c54eedde9d1d`

## Contenido creado

Se incorporaron **60 registros**, dos para cada uno de los **30 idiomas base**:

| Familia | Registros | Contenido |
|---|---:|---|
| Morfología | 30 | Paradigmas verbales con formas de persona/tiempo/aspecto o construcciones analíticas propias de la lengua. |
| Sintaxis | 30 | Oraciones originales con subordinada causal, principal, nexo y relación candidata. |

Se respetan diferencias tipológicas: cuando una lengua no flexiona el verbo por persona o número, se incluyen marcadores de aspecto, tiempo, modalidad o construcciones con partículas y auxiliares. No se fuerza una tabla de conjugación de tipo latino a idiomas que no funcionan así.

## Cobertura

`ar` · `bn` · `cs` · `da` · `de` · `el` · `en` · `es` · `fa` · `fr` · `he` · `hi` · `id` · `it` · `ja` · `ko` · `nl` · `no` · `pl` · `pt` · `ro` · `ru` · `sv` · `ta` · `th` · `tr` · `uk` · `ur` · `vi` · `zh`

Cada registro lleva ID único, código/tag base, escritura, dirección, familia, clase y estado de anotación candidata. Todo el contenido se marca como `assistant-authored-original-draft`, escrito directamente en la lengua objetivo, sin traducción de una lengua pivote ni copia externa. Revisión competente, derechos y privacidad siguen pendientes; no es corpus humano, gold ni material integrado a los paquetes.

## Verificación posterior a la publicación

- JSONL recuperado desde `main`: **60/60 filas válidas**.
- Idiomas: **30/30**, exactamente dos filas por idioma.
- IDs únicos: **60/60**.
- Spans UTF-16 de subordinada, principal y nexo verificados contra la oración literal: **PASS**.
- Bytes UTF-8: **82,698**.
- SHA-256: `396d7642810f86934bb1eb94906169c9bd6d8c86dbca59b421a7c90892f4979f`.

No se ejecutaron typecheck/build/CI porque este lote incorpora contenido y datos, no código de runtime. La validación estructural no certifica calidad lingüística humana.

## Próximo trabajo

Crear otro lote con derivación/compuestos y subordinación condicional para los 30 idiomas base; ampliar después cláusulas relativas y completivas. Mantener la revisión nativa, los derechos, la privacidad, corpus humano, gold y runtime como estados independientes.
