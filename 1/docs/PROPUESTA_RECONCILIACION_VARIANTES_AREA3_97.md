# Reconciliación obligatoria del readiness de Área 3 — 97 variantes

**Emisor:** Área 1 — Ingesta  
**Receptor:** Área 3 — aceptación de corpus  
**Estado:** pendiente de aplicación por el propietario de `3/`  
**Fuente de verdad:** `1/data/own-language-packs/packages/*/manifest.json` y `1/src/language-catalog.ts` 1.2.0.

## 1. Discrepancia de alcance

Área 3 publicó `TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE` y un helper `assessFullTargetMultilingualCorpusReadiness` basados en 93 etiquetas de un snapshot auditado el 2026-11-30. Después de esa auditoría, Área 1 actualizó el paquete noruego `no` con cuatro etiquetas explícitas adicionales:

| Etiqueta | Variedad | Paquete propietario |
|---|---|---|
| `nb` | Bokmål | `no` |
| `nb-NO` | Bokmål (Noruega) | `no` |
| `nn` | Nynorsk | `no` |
| `nn-NO` | Nynorsk (Noruega) | `no` |

El manifiesto `1/data/own-language-packs/packages/no/manifest.json` declara seis tags: `no`, `no-NO`, `nb`, `nb-NO`, `nn`, `nn-NO`. Los otros 29 manifiestos conservan el mismo alcance de la auditoría anterior. Por ello el total esperado pasa de **93 a 97 variantes**.

Este aumento no constituye adquisición: las cuatro etiquetas nuevas están sin recursos; el estado global sigue 0/97 variantes aceptadas y 0/30 paquetes READY_OFFLINE.

## 2. Nuevo helper global que necesita actualizarse

Área 3 añadió `assessFullTargetMultilingualCorpusReadiness(records)` que llama al readiness con `createTargetCorpusVariantScope()`. Ese helper importa el snapshot de 93 etiquetas. Mientras el snapshot no se actualice, el flujo completo puede cerrar correctamente su propio recuento antiguo y, aun así, no exigir Bokmål/Nynorsk.

La actualización debe abarcar conjuntamente:
- `3/src/multilingual-corpus-target-variants.ts`: incluir cuatro etiquetas y elevar `TARGET_CORPUS_VARIANT_TAG_COUNT` a 97;
- `3/src/multilingual-corpus-target-readiness.ts` y su documentación: indicar el alcance 97;
- `3/tests/multilingual-corpus-target-variants.test.mjs` y `3/tests/multilingual-corpus-target-readiness.test.mjs`: probar exactamente 97 tags, 30 grupos y 97 faltantes con entrada vacía;
- `3/docs/CATALOGO_EJECUTABLE_VARIANTES_OBJETIVO_30_IDIOMAS.md` y `3/docs/EVALUACION_AUTOMATICA_ALCANCE_COMPLETO_30_IDIOMAS.md`: renovar fecha, fuente y estado.

El catálogo de Área 3 debe volver a derivarse o cotejarse con los 30 manifiestos vigentes de Área 1. No se debe editar `3/` desde esta área.

## 3. Incompatibilidad adicional de BCP 47 para nb/nn

El helper de readiness utiliza `isValidBcp47Tag(value, language)` en `3/src/multilingual-corpus-readiness.ts` y comprueba que el primer subtag del tag sea literalmente igual a `language`. Esa regla rechaza `nb`, `nb-NO`, `nn` y `nn-NO` cuando el idioma del paquete es `no`.

Área 1 ya resolvió el grupo de manera explícita:
- `resolveLanguageTag('nb')` y `resolveLanguageTag('nb-NO')` → `catalogued`, `baseLanguage: 'no'`.
- `resolveLanguageTag('nn')` y `resolveLanguageTag('nn-NO')` → `catalogued`, `baseLanguage: 'no'`.

El consumidor debe:
1. validar la sintaxis BCP 47;
2. validar la etiqueta exacta contra el ámbito extraído del manifiesto propietario;
3. confirmar su asociación explícita con el paquete `no`;
4. preservar la etiqueta real `nb`/`nn` en `variantTag`;
5. prohibir cualquier fallback o inferencia regional.

No sustituir el idioma/variante de origen ni guardar `no` en `variantTag` cuando el documento se identifica como Bokmål o Nynorsk.

## 4. Criterios de aceptación de la reconciliación

- 30 códigos base y 97 etiquetas objetivo exactas.
- La cobertura por variante se calcula por separado; la ausencia de cualquiera de las cuatro etiquetas noruegas mantiene bloqueado `no`.
- Un documento `nb` no aporta cobertura a `nn` ni viceversa.
- Tags no incluidos en el manifiesto se rechazan, aunque sean sintácticamente válidos.
- La entrada vacía devuelve 30 paquetes bloqueados y 97 variantes faltantes.
- La auditoría de scope incorpora el SHA actual de cada manifiesto consultado.
- CI confirma los tests del catálogo, del helper global y la integración serializada.

## 5. Estado de la adquisición

Área 1 conserva:
- manifiestos: 30/30;
- etiquetas objetivo: 97;
- variantes con recursos aceptados: 0/97;
- paquetes READY_OFFLINE: 0/30;
- G-DATA-30: BLOQUEADA;
- interpretación LNG-012: BLOQUEADA.

Este documento es una solicitud de integración, no una afirmación de que Área 3 ya incorporó los cambios.

## 7. Resultado de la reconciliación — 2026-11-30

Área 3 aplicó la actualización en los commits `0b1e9465945669c5d82ae18432a081ddaac3ab10` y `c9fd566e4cc39d8985c6d2016e3be79208c68b30`:
- `TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE.no` ahora declara seis tags y el total del catálogo es 97.
- `isValidBcp47Tag` admite `nb`/`nb-NO` y `nn`/`nn-NO` únicamente bajo el grupo `no`.
- La prueba de catálogo de Área 3 verifica ahora 30 grupos y 97 tags.
- La ejecución Area 3 Literary Analysis Quality #46562106480 terminó en success. La integración cruzada del commit `c9fd566` seguía en curso cuando se redactó este registro; comprobarla antes de declarar la reconciliación inter-áreas completamente integrada.

La divergencia del alcance 93/97 quedó corregida en el código publicado de Área 3. Se conserva esta ficha como historial y fuente del razonamiento.
