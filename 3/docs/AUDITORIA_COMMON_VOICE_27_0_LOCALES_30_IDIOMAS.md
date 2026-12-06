# Auditoría de disponibilidad externa Common Voice 27.0 — 30 idiomas

 > **INFORME HISTÓRICO (30-11-2026):** esta auditoría documenta locales identificados, no adquisición ni cobertura aceptada. La restricción general `reference-only` citada entonces fue corregida el 06-12-2026. Cada recurso puede considerarse como dato externo para desarrollo, entrenamiento, calibración, regresión o evaluación si la licencia, derechos, privacidad, finalidad y condiciones de acceso del release lo permiten; este informe no autoriza por sí solo ninguna descarga u operación.


**Fecha de consulta:** 2026-11-30  
**Fase:** LNG-011C.2 — contraste de catálogo por locale  
**Fuente:** catálogo Mozilla Data Collective (MDC), Common Voice Scripted Speech 27.0.  
**Clasificación:** candidato externo para componentes de voz/ASR; su finalidad concreta debe aprobarse por release. Nunca es corpus propio ni corpus literario.  
**Estado de adquisición:** no descargado en esta auditoría; no hay archivos, hashes ni recursos admitidos.

## 1. Resultado ejecutivo

- Los 30 idiomas base de la lista de trabajo tienen al menos un locale Scripted Speech 27.0 identificado en el catálogo consultado.
- El catálogo confirma locales concretos; no confirma cobertura de las variantes objetivo. La lista de 93 etiquetas pertenece al snapshot de manifiestos del 2026-11-30; el catálogo funcional vigente es de 97 variantes.
- Hay locales que coinciden exactamente con tags de manifiesto (por ejemplo `zh-CN`, `zh-TW`, `zh-HK`, `sv-SE`, `nb-NO`, `nn-NO`), pero no debe inferirse cobertura de variantes no listadas.
- Common Voice aporta voz y material de lectura/frases para evaluación ASR. No reemplaza documentos originales largos, corpus literarios, diversidad de géneros, gold morfosintáctico ni test documental.
- La ficha del catálogo muestra CC0-1.0. El acceso de datasets se realiza exclusivamente por MDC y la documentación oficial prohíbe intentar identificar hablantes. No publicar, espejar, re-hostear ni redistribuir copias; no usar intake de paquetes propios.

## 2. Matriz de locales catalogados

| Idioma | Locale(s) catalogado(s) en v27.0 | Relación con manifiesto | Uso posible |
|---|---|---|---|
| Inglés (en) | en | Coincide con base | ASR general; no acredita en-US/en-GB/en-CA/en-AU |
| Chino (zh) | zh-CN, zh-HK, zh-TW | Coinciden tres tags regionales | ASR por locale; confirmar script/contenido antes de mapear a Hans/Hant |
| Español (es) | es | Solo base | ASR; no acredita es-ES/es-MX/es-AR/es-419 |
| Francés (fr) | fr | Solo base | ASR; no acredita fr-FR/fr-CA/fr-BE |
| Alemán (de) | de | Solo base | ASR; no acredita de-DE/de-AT/de-CH |
| Ruso (ru) | ru | Solo base | ASR; no acredita ru-RU/ru-UA |
| Japonés (ja) | ja | Solo base | ASR; no acredita ja-JP de forma separada |
| Portugués (pt) | pt | Solo base | ASR; no acredita pt-BR/pt-PT |
| Italiano (it) | it | Solo base | ASR; no acredita it-IT/it-CH |
| Árabe (ar) | ar | Solo base | ASR de locale general; no asignar dialecto/región |
| Coreano (ko) | ko | Solo base | ASR; no acredita ko-KR/ko-KP |
| Neerlandés (nl) | nl | Solo base | ASR; no acredita nl-NL/nl-BE |
| Hindi (hi) | hi | Solo base | ASR; no acredita hi-IN regional por separado |
| Bengalí (bn) | bn | Solo base | ASR; no acredita bn-BD/bn-IN por separado |
| Urdu (ur) | ur | Solo base | ASR; no acredita ur-PK/ur-IN por separado |
| Turco (tr) | tr | Solo base | ASR; no acredita tr-TR por separado |
| Polaco (pl) | pl | Solo base | ASR; no acredita pl-PL por separado |
| Sueco (sv) | sv-SE | Coincide con sv-SE | ASR para locale sueco de Suecia; no sv-FI |
| Persa (fa) | fa | Solo base | ASR; no acredita fa-IR/fa-AF por separado |
| Indonesio (id) | id | Solo base | ASR; no acredita id-ID por separado |
| Vietnamita (vi) | vi | Solo base | ASR; no acredita vi-VN por separado |
| Griego (el) | el | Solo base | ASR; no acredita el-GR/el-CY por separado |
| Hebreo (he) | he | Solo base | ASR; no acredita he-IL por separado |
| Ucraniano (uk) | uk | Solo base | ASR; no acredita uk-UA por separado |
| Rumano (ro) | ro | Solo base | ASR; no acredita ro-RO/ro-MD por separado |
| Checo (cs) | cs | Solo base | ASR; no acredita cs-CZ por separado |
| Tailandés (th) | th | Solo base | ASR; no acredita th-TH por separado |
| Danés (da) | da | Solo base | ASR; no acredita da-DK por separado |
| Noruego (no) | nb-NO, nn-NO | No coincide literalmente con no/no-NO; cubre dos estándares escritos específicos | Evaluar Bokmål y Nynorsk por separado; requiere conciliación de manifiesto |
| Tamil (ta) | ta | Solo base | ASR; no acredita ta-IN/ta-LK/ta-SG por separado |

**Interpretación de la tabla:** "Solo base" significa que el catálogo consultado contiene el locale genérico y no demuestra la procedencia regional de cada frase/voz. No es una afirmación de que todas las muestras sean dialectalmente neutrales. La asignación regional requiere evidencia del propio dataset y revisión lingüística.

## 3. Clasificación de cobertura

### 3.1 Presencia en catálogo
Presencia del idioma base: 30/30 identificados. Noruego se presenta mediante `nb-NO` y `nn-NO`, no mediante un locale genérico `no`.

### 3.2 Coincidencia literal de tags de manifiesto
Los locales explícitos que coinciden con tags regionales del manifiesto incluyen:
- Chino: `zh-CN`, `zh-TW`, `zh-HK`.
- Sueco: `sv-SE`.
- Noruego: `nb-NO` y `nn-NO` aparecen en MDC, pero no están declarados actualmente en el manifiesto de Área 1.

Esta coincidencia solo indica que hay una ficha de catálogo con ese locale; no es cobertura aceptada ni evidencia de representatividad. En particular, no mapear automáticamente `zh-CN` a `zh-Hans-CN` ni `zh-TW`/`zh-HK` a etiquetas de script sin comprobar el contenido real y la codificación del corpus.

### 3.3 Variantes todavía no acreditadas
Las demás variantes regionales del manifiesto no se consideran cubiertas por un dataset genérico. Mantenerlas visibles como faltantes hasta obtener corpus/metadata/revisión específicos.

## 4. Aptitud por familia de evaluación

| Familia | Common Voice 27.0 | Decisión |
|---|---|---|
| Reconocimiento de voz (ASR) | Audio de clips y texto asociado según ficha/formato | Candidato apropiado, sujeto a reglas de acceso y split |
| Pronunciación/lectura en voz alta | Clips de lectura | Candidato parcial; revisar prompts y locale |
| Ortografía de texto libre | Limitado por el contenido de prompts | No usar como única fuente |
| Segmentación de palabras | No es un corpus textual documental independiente | No usar como gold |
| Morfología/sintaxis | No consta anotación lingüística gold suficiente en ficha | No admitir como gold |
| Literatura/contexto largo | Clips de lectura, no corpus de obras completas | No apto |
| Variación regional | Solo locale publicado; representatividad no probada | Parcial, revisión nativa requerida |
| Identidad del hablante/demografía | No necesaria y la identificación está prohibida | Excluir |

## 5. Reglas de acceso y privacidad

1. Consultar y descargar exclusivamente desde la ficha/flujo de Mozilla Data Collective para el release/locale autorizado.
2. Respetar CC0-1.0 y todos los términos adicionales oficiales aplicables al release. CC0 no permite ignorar condiciones operativas del proveedor.
3. No publicar, espejar, re-hostear, redistribuir ni colocar copias en GitHub, en almacenamiento compartido o en `own-language-packs`.
4. No intentar identificar hablantes ni enriquecer clips con datos demográficos.
5. No transferir a Área 3 medios/TSV completos. Antes de cualquier evaluación definir una ruta temporal privada y un DTO agregado con controles de privacidad; no inventar que esa ruta ya está implementada.
6. Separar train/dev/test por hablante, prompt y clip conforme a la documentación oficial de release; nunca permitir que clips duplicados o el mismo prompt creen fuga de evaluación.
7. Registrar release, locale, ficha exacta, fecha de acceso, condiciones y límites de retención. La presente auditoría no descargó datos y por tanto no tiene hashes ni métricas locales.

## 6. Puerta de admisión externa

Estado inicial por locale: `catalog-listed / not-downloaded / not-inspected / not-admitted`.

Antes de usar un locale:
- archivar la ficha MDC exacta y su licencia/condiciones vigentes;
- revisar formato, splits, conteos y metadatos de ese release;
- comprobar los límites de uso, almacenamiento temporal y eliminación;
- diseñar split anti-fuga y métricas;
- inspeccionar muestras solo dentro del entorno autorizado;
- emitir DTO agregado con resultados, sin datos identificativos ni redistribución de material.

Common Voice nunca incrementa el contador de corpus propios `READY_OFFLINE` ni satisface el mínimo de 3 documentos, 2 creadores, 2 géneros y test documental independiente.

## 7. Decisiones requeridas de Área 1

- Resolver si el paquete noruego debe incorporar `nb-NO` y `nn-NO` como variantes objetivo; Common Voice contiene ambas fichas.
- Confirmar cómo registrar los locales chinos sin inferir script solo desde el nombre regional.
- Mantener el resto de variantes regionales como faltantes cuando solo exista locale genérico.
- La propuesta original de DTO `external-evaluation-only` era un flujo de evaluación, no una restricción general de finalidad. Cualquier uso autorizado debe registrarse como dato externo, fuera del intake propio, con el DTO/manifiesto y los controles de acceso, privacidad, retención y no redistribución correspondientes. No crear staging de paquetes propios ni copiar datos desde Área 3.

## 8. Estado real tras la consulta

| Indicador | Resultado |
|---|---:|
| Idiomas base con locale MDC v27.0 identificado | 30/30 |
| Variantes de manifiesto aceptadas por esta auditoría | 0 |
| Fichas archivadas localmente en el proyecto | 0 |
| Descargas realizadas | 0 |
| Archivos inspeccionados | 0 |
| Hashes locales calculados | 0 |
| DTO externo emitido | 0 |
| Paquetes propios READY_OFFLINE | 0/30 |

La presencia en MDC es disponibilidad de catálogo, no adquisición, revisión, aprobación de derechos para una operación concreta ni corpus propio.

## 9. Fuentes consultadas

- Catálogo MDC Common Voice: https://commonvoice.mozilla.org/en/datasets
- Catálogo MDC (localización alternativa): https://commonvoice.mozilla.org/es/datasets
- Documentación oficial de datasets y acceso exclusivo por MDC: https://common-voice.github.io/common-voice-docs/en/datasets/
- Anuncio oficial de Scripted Speech 27.0 y Spontaneous Speech 5.0: https://discourse.mozilla.org/t/common-voice-scripted-speech-v27-0-and-spontaneous-speech-v5-0-released/149490

Fuentes web consultadas el 2026-11-30; los resultados de catálogo pueden cambiar. Verificar la ficha vigente antes de cualquier operación.
