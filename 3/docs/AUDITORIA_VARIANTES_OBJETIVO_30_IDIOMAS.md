# Auditoría de alcance por variante — 30 idiomas

**Fecha:** 2026-11-30  
**Fase:** LNG-011C.1 — control de variantes de adquisición  
**Fuente de verdad:** 30 manifiestos `1/data/own-language-packs/packages/<lang>/manifest.json` leídos desde `main`.  
**Alcance:** transcripción literal de `targetVariantTags`; no se infieren variantes por presencia de recursos.  
**Resultado de adquisición:** 0 recursos en los 30 manifiestos; ninguna variante está cubierta todavía.

## 1. Resumen cuantitativo

- Idiomas/manifiestos inspeccionados: 30/30.
- Variantes objetivo declaradas: 93.
- Manifiestos con al menos un recurso: 0/30.
- Variantes con evidencia aceptada: 0/93.
- Variantes no cubiertas por recursos aceptados: 93/93.
- Paquetes READY_OFFLINE: 0/30.

Una etiqueta BCP 47 en el manifiesto define el alcance requerido; no prueba que el corpus esté disponible, que una obra corresponda a esa variante ni que exista permiso de uso.

## 2. Inventario de variantes objetivo

| Código | Idioma | Variantes objetivo (literal del manifiesto) | Recursos |
|---|---|---|---:|
| en | Inglés | en, en-US, en-GB, en-CA, en-AU | 0 |
| zh | Chino | zh, zh-Hans, zh-Hant, zh-Hans-CN, zh-Hant-TW, zh-Hant-HK, zh-CN, zh-TW, zh-HK | 0 |
| es | Español | es, es-ES, es-MX, es-AR, es-419 | 0 |
| fr | Francés | fr, fr-FR, fr-CA, fr-BE | 0 |
| de | Alemán | de, de-DE, de-AT, de-CH | 0 |
| ru | Ruso | ru, ru-RU, ru-UA | 0 |
| ja | Japonés | ja, ja-JP | 0 |
| pt | Portugués | pt, pt-BR, pt-PT | 0 |
| it | Italiano | it, it-IT, it-CH | 0 |
| ar | Árabe | ar, ar-EG, ar-SA, ar-MA, ar-AE | 0 |
| ko | Coreano | ko, ko-KR, ko-KP | 0 |
| nl | Neerlandés | nl, nl-NL, nl-BE | 0 |
| hi | Hindi | hi, hi-IN | 0 |
| bn | Bengalí | bn, bn-BD, bn-IN | 0 |
| ur | Urdu | ur, ur-PK, ur-IN | 0 |
| tr | Turco | tr, tr-TR | 0 |
| pl | Polaco | pl, pl-PL | 0 |
| sv | Sueco | sv, sv-SE, sv-FI | 0 |
| fa | Persa | fa, fa-IR, fa-AF | 0 |
| id | Indonesio | id, id-ID | 0 |
| vi | Vietnamita | vi, vi-VN | 0 |
| el | Griego | el, el-GR, el-CY | 0 |
| he | Hebreo | he, he-IL | 0 |
| uk | Ucraniano | uk, uk-UA | 0 |
| ro | Rumano | ro, ro-RO, ro-MD | 0 |
| cs | Checo | cs, cs-CZ | 0 |
| th | Tailandés | th, th-TH | 0 |
| da | Danés | da, da-DK | 0 |
| no | Noruego | no, no-NO | 0 |
| ta | Tamil | ta, ta-IN, ta-LK, ta-SG | 0 |

## 3. Reglas de recepción por variante

Cada documento recibido debe tener un `languageTag` principal y `variantTags` que reflejen únicamente lo que el contenido realmente contiene. No se debe asignar una variante por país del autor, IP, plataforma o supuesto origen del texto.

1. **Un recurso no cubre automáticamente todas las etiquetas de un idioma.** Por ejemplo, un texto `pt-BR` no acredita `pt-PT`.
2. Las etiquetas de escritura china deben conservarse explícitamente: `zh-Hans` y `zh-Hant` no son intercambiables. Cuando el alcance regional esté declarado, registrar además `zh-Hans-CN`, `zh-Hant-TW` o `zh-Hant-HK` solo con evidencia.
3. Para árabe, no confundir árabe estándar moderno con dialectos regionales; el manifiesto enumera etiquetas regionales, pero cada encargo debe declarar el registro real.
4. Para noruego, el manifiesto actualmente enumera `no` y `no-NO`; no se debe afirmar cobertura de Bokmål/Nynorsk sin una decisión de alcance y etiquetas explícitas. La distinción debe resolverse con el dueño del catálogo antes de recibir lotes.
5. Los tags genéricos (por ejemplo `en`, `es`, `ar`) no sustituyen variantes regionales específicas.
6. Si una variante no puede conseguirse, dejarla como faltante y no reducir silenciosamente el alcance.
7. Para cada variante requerida, buscar evidencia de creador competente, documentos originales, género, derechos, revisión doble y split documental disjunto.

## 4. Evidencia mínima por lote/variante

- Manifiesto de Área 1 vigente y su SHA.
- Referencia seudonimizada del creador/titular.
- Declaración del idioma, variante BCP 47, escritura ISO 15924 y dirección.
- Tres documentos originales completos, dos creadores/titulares independientes y dos géneros para los recursos de corpus.
- Documento test separado por obra; no partir un mismo documento entre train/dev/test.
- Instrumento de derechos privado y revisión legal correspondiente.
- Revisión lingüística doble y adjudicación para gold.
- Archivos originales locales, bytes y SHA-256 producidos por el intake de Área 1.
- DTO de Área 1 que declare variantes objetivo, presentes y faltantes; omisiones generan bloqueo `target-variant-scope-not-declared`.

No publicar obras, contratos ni datos personales en este repositorio.

## 5. Riesgos detectados en el alcance

- **Chino:** el manifiesto incluye tags de escritura y regionales. La adquisición debe separar simplificado/tradicional y no mezclar Taiwan/Hong Kong/China sin metadatos.
- **Árabe:** una sola etiqueta `ar` puede ocultar diferencias de registro y dialecto; no atribuir dialecto automáticamente.
- **Portugués, español, francés, alemán, inglés:** las variantes regionales explícitas requieren muestra propia o evidencia de cobertura cuidadosamente documentada.
- **Bengalí, Urdu, Tamil, Persa, Rumano, Sueco:** hay múltiples etiquetas regionales/país; el país de publicación no basta para determinar variante.
- **Noruego:** resolver la ausencia de `nb-NO` y `nn-NO` en el manifiesto si el producto requiere distinción Bokmål/Nynorsk. No añadir tags en Área 3; el dueño del manifiesto es Área 1.

## 6. Próxima secuencia

1. Solicitar a Área 1 una decisión explícita sobre alcance de variantes ambiguas (especialmente chino, árabe y noruego) y mantener el resto del catálogo sin cambios.
2. Preparar briefs de encargo separados por variante, no solo por código base.
3. Priorizar primero variantes con creadores y revisores verificables; no asumir que el orden de idiomas implica disponibilidad.
4. Recibir localmente en Área 1 y ejecutar intake/auditoría.
5. Enviar a Área 3 el DTO con objetivo/presencia/faltantes y evidencias.
6. No abrir interpretación profunda ni cerrar G-DATA-30 hasta superar todos los gates.

## 7. Fuentes y límites

- Manifiestos de Área 1 en `1/data/own-language-packs/packages/*/manifest.json`, rama `main`, consultados el 2026-11-30.
- `3/docs/PLAN_ADQUISICION_DATOS_REALES_30_IDIOMAS.md`.
- `1/docs/OWN_LANGUAGE_DATA_PACKAGE_FORMAT.md`.
- `1/docs/OWN_LANGUAGE_RESOURCE_INTAKE.md`.

Esta auditoría describe el alcance que el repositorio ya declara. No verifica la competencia de autores, no identifica corpus reales por variante, no acredita derechos, no recibe archivos y no calcula hashes de obras.
