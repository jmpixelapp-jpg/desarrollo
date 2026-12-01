# Propuesta P0 — contrato canónico de entrada para 30 idiomas

**ID:** `2-DATA-INT-30-001`  
**Área proponente:** 2 — Inteligencia narrativa  
**Estado:** BLOQUEO DE INTEGRACIÓN IDENTIFICADO; PROPUESTA NO APLICADA  
**Prioridad:** P0 — previa a G-EXTRACT-30  
**Alcance de esta propuesta:** contrato entre las áreas 1, 2 y 3; requiere aceptación y migración coordinada. No modifica unilateralmente las copias compartidas.

## 1. Hallazgo reproducible

En el snapshot revisado, `2/src/contracts.ts` declara:

```ts
export type EngineLanguage = "es" | "pt" | "en" | "und";
```

`DocumentSnapshot.language` usa ese tipo. En paralelo, `2/src/source-surface-observations.ts` declara un tipo local `NarrativeLanguageCode` con los 30 códigos objetivo y su validador admite esa lista. Por tanto:
- el productor directo puede trabajar con un snapshot que declare uno de los 30 códigos mediante su tipo local;
- el `DocumentSnapshot` canónico de Área 2 no representa 27 de esos códigos;
- `source-surface-observations` no está declarado como módulo en `NARRATIVE_MODULE_REGISTRY` ni tiene un handler en `built-in-handlers.ts`;
- no se puede afirmar que el observador ya procese 30 idiomas dentro del DAG/ejecutor canónico.

El registro no se amplió en este cambio porque hacerlo sin una entrada canónica capaz de transportar los 30 códigos haría que la disponibilidad anunciada fuese engañosa. Tampoco se modificó el contrato copiado en las carpetas 1 y 3.

## 2. Propuesta de evolución

1. Acordar una versión mayor nueva del contrato compartido. Ampliar `EngineLanguage` con los 30 códigos base y conservar `und`.
2. Preservar compatibilidad con snapshots existentes `en`, `es`, `pt` y `und`; documentar qué consumidores deben abstenerse para idiomas aún no implementados.
3. Separar idioma base de variante/locale: añadir metadato opcional BCP 47, validado y sin inferencia silenciosa. Ejemplo conceptual: `language: "pt"` más `languageTag: "pt-BR"`. Si la variante se desconoce, mantenerla explícitamente desconocida.
4. Mantener `projectId`, `documentId`, `revision`, `text`, `sourceFormat` y los offsets UTF-16 sobre el texto exacto sin normalización.
5. Actualizar las tres copias del contrato y los adaptadores de Área 1, consumidores de Área 2 y Área 3 en un cambio coordinado con migración y pruebas de contrato. Área 2 no lo hará unilateralmente.
6. Después de acordar el contrato, registrar `source-surface-observations` en `extractor-registry.ts`, añadir su handler al conjunto incorporado, definir el contrato versionado del artefacto producido y conectarlo al DAG.
7. Añadir pruebas runtime con los 30 códigos, tags BCP 47 de variantes reales, `und`, códigos inválidos, múltiples documentos/revisiones y propagación parcial/omisiones.
8. Mantener G-EXTRACT-30 cerrado hasta contar además con datos originales autorizados, corpus gold por idioma/variante, anotadores competentes y métricas reproducibles.

## 3. Criterios de aceptación

- La misma versión de `DocumentSnapshot` representa los 30 códigos base y la variante declarada cuando se conoce.
- Ingesta, inteligencia narrativa y análisis literario compilan contra copias idénticas del contrato actualizado.
- El adaptador canónico conserva idioma/variante/procedencia sin convertir `und` en un idioma inventado.
- El registro y el handler ejecutan el observador con trazabilidad por documento/revisión.
- Las pruebas verifican que ningún idioma se promueve a VALIDADO solo por admitir su código.
- CI cruzada 1→2→3 aprobada sobre el mismo SHA y migración documentada.

## 4. Estado actual de las puertas

**G-DATA-30:** 0/30 paquetes de recursos propios completos acreditados en la revisión de Área 1.  
**G-EXTRACT-30:** 0/30 adquisición integral real validada.  
**Observador 0.3.0:** API directa disponible con 30 códigos declarados; sin ejecución DAG canónica 30/30.  
**Interpretación:** BLOQUEADA.

Esta propuesta elimina una brecha de contrato; no sustituye la obtención de textos originales con derechos, sus anotaciones gold ni la evaluación humana por variante.
