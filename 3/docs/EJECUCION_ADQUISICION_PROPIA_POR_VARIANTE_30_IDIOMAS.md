# Ejecución de adquisición propia por variante — 30 idiomas / 97 tags

**Fecha de corte:** 2026-11-30  
**Área de ejecución y custodia:** 1  
**Área de aceptación de evidencia:** 3  
**Fase:** LNG-011C.2 — desglose operativo por variante  
**Estado:** plan de ejecución listo; no acredita contactos, encargos, recepciones ni corpus incorporado.

## 1. Objetivo y límite de esta entrega

Convertir el alcance de 30 idiomas y 97 etiquetas BCP 47 ya declarado por los manifiestos de Área 1 en una cola de trabajo verificable para adquisición de materiales **originales creados por el proyecto o encargados expresamente**. Esta fase no incorpora corpus externos, no genera textos sintéticos y no altera los manifiestos de Área 1.

La sesión no dispone de identidad/contacto de autores, contratos, manuscritos ni acceso al staging local de Área 1. Por tanto, no se afirma que se haya contactado a nadie ni que se haya obtenido material. El siguiente avance material requiere que el responsable de adquisición ejecute los encargos y entregue los archivos por el intake privado existente.

## 2. Regla de cobertura por variante

El mínimo de tres documentos independientes por idioma sigue vigente, pero no basta por sí solo para cubrir todas las variantes. Para no declarar cobertura por inferencia:

- cada documento debe tener un único `languageTag` principal y etiquetas de variante justificadas por el contenido y la revisión lingüística;
- cada uno de los 97 tags objetivo debe aparecer en al menos un documento aceptado;
- los documentos deben ser obras completas e independientes; no se pueden contar capítulos, extractos o copias como obras distintas;
- el mínimo de documentos por idioma será, como mínimo, el mayor entre tres y el número de tags objetivo del idioma, si el evaluador exige evidencia documental individual por tag;
- la regla anterior es un **piso de cobertura**, no un techo: cada tag puede necesitar más muestras para cubrir géneros, registros, regiones y fenómenos;
- se mantienen al menos dos creadores/titulares independientes por idioma, dos géneros o registros, y particiones documentales disjuntas development/validation/test;
- un mismo documento puede describir más de una variante solo si dos revisores competentes justifican explícitamente esa cobertura; no duplicar el registro ni atribuir una variedad no observada;
- el mapa de tags objetivo se toma de los manifiestos de Área 1. Área 3 no inventa ni corrige etiquetas.

**Consecuencia operativa:** el número 97 es el mínimo de slots de representación variante-documento si cada tag necesita una evidencia documental distinta. El número de paquetes finales puede ser superior por las familias de recursos (léxico, morfología, sintaxis, ortografía, diálogo, prosa, gold, OCR cuando aplique).

## 3. Cola de adquisición — fuente literal de tags

Todos los slots comienzan en `NOT_REQUESTED`. Los tags siguientes se transcriben del inventario de Área 1 auditado el 2026-11-30.

| Código | Idioma | Tags objetivo | Slots mínimos de representación | Estado |
|---|---|---|---:|---|
| en | Inglés | en; en-US; en-GB; en-CA; en-AU | 5 | NOT_REQUESTED |
| zh | Chino | zh; zh-Hans; zh-Hant; zh-Hans-CN; zh-Hant-TW; zh-Hant-HK; zh-CN; zh-TW; zh-HK | 9 | NOT_REQUESTED |
| es | Español | es; es-ES; es-MX; es-AR; es-419 | 5 | NOT_REQUESTED |
| fr | Francés | fr; fr-FR; fr-CA; fr-BE | 4 | NOT_REQUESTED |
| de | Alemán | de; de-DE; de-AT; de-CH | 4 | NOT_REQUESTED |
| ru | Ruso | ru; ru-RU; ru-UA | 3 | NOT_REQUESTED |
| ja | Japonés | ja; ja-JP | 2 | NOT_REQUESTED |
| pt | Portugués | pt; pt-BR; pt-PT | 3 | NOT_REQUESTED |
| it | Italiano | it; it-IT; it-CH | 3 | NOT_REQUESTED |
| ar | Árabe | ar; ar-EG; ar-SA; ar-MA; ar-AE | 5 | NOT_REQUESTED |
| ko | Coreano | ko; ko-KR; ko-KP | 3 | NOT_REQUESTED |
| nl | Neerlandés | nl; nl-NL; nl-BE | 3 | NOT_REQUESTED |
| hi | Hindi | hi; hi-IN | 2 | NOT_REQUESTED |
| bn | Bengalí | bn; bn-BD; bn-IN | 3 | NOT_REQUESTED |
| ur | Urdu | ur; ur-PK; ur-IN | 3 | NOT_REQUESTED |
| tr | Turco | tr; tr-TR | 2 | NOT_REQUESTED |
| pl | Polaco | pl; pl-PL | 2 | NOT_REQUESTED |
| sv | Sueco | sv; sv-SE; sv-FI | 3 | NOT_REQUESTED |
| fa | Persa | fa; fa-IR; fa-AF | 3 | NOT_REQUESTED |
| id | Indonesio | id; id-ID | 2 | NOT_REQUESTED |
| vi | Vietnamita | vi; vi-VN | 2 | NOT_REQUESTED |
| el | Griego | el; el-GR; el-CY | 3 | NOT_REQUESTED |
| he | Hebreo | he; he-IL | 2 | NOT_REQUESTED |
| uk | Ucraniano | uk; uk-UA | 2 | NOT_REQUESTED |
| ro | Rumano | ro; ro-RO; ro-MD | 3 | NOT_REQUESTED |
| cs | Checo | cs; cs-CZ | 2 | NOT_REQUESTED |
| th | Tailandés | th; th-TH | 2 | NOT_REQUESTED |
| da | Danés | da; da-DK | 2 | NOT_REQUESTED |
| no | Noruego | no; no-NO; nb; nb-NO; nn; nn-NO | 6 | NOT_REQUESTED |
| ta | Tamil | ta; ta-IN; ta-LK; ta-SG | 4 | NOT_REQUESTED |
| **TOTAL** | **30 idiomas** | **97 tags** | **97 slots** | **0 aceptados** |

Los slots no representan autores identificados, obras encargadas ni datos recibidos. Son unidades de cobertura pendientes.

## 4. Orden de ejecución recomendado

La secuencia siguiente es de preparación logística, no una afirmación de disponibilidad. Puede cambiarse únicamente con evidencia de disponibilidad de creadores/revisores y sin reducir el alcance:

1. **Lote piloto:** es, zh, ar. Validar primero el circuito de encargo, recepción privada, revisión doble, staging Área 1 y DTO hacia Área 3. El piloto no exime a los otros 27 idiomas.
2. **Lote de alta cobertura regional:** en, fr, de, pt, ru, it, nl, sv, ro, bn, ur, fa, ta.
3. **Lote de escritura y segmentación específica:** ja, ko, hi, th, vi, he, el, uk, cs, pl, tr, id, da, no.
4. **Cierre de faltantes:** revisar individualmente todos los tags aún no acreditados, incluidos los genéricos; no asumir que una variante regional cubre el tag base.

### Riesgos que requieren decisión del dueño del catálogo

- **zh:** separar simplificado/tradicional y regiones; no derivar `zh-Hans`/`zh-Hant` solo de una etiqueta regional.
- **ar:** distinguir árabe estándar moderno de dialectos; el tag regional no acredita automáticamente una variedad dialectal.
- **no:** el manifiesto vigente declara `no`, `no-NO`, `nb`, `nb-NO`, `nn` y `nn-NO`. Tratar Bokmål y Nynorsk como variantes distintas; no extrapolar cobertura entre ellas.
- **fa:** distinguir persa de Irán y dari de Afganistán según el alcance lingüístico real del producto; no asumir equivalencia de variante.
- **ko:** cualquier acceso/encargo para `ko-KP` debe evaluarse por seguridad, procedencia y permisos sin inferir disponibilidad.

## 5. Brief de encargo que acompaña cada slot

El responsable de Área 1 entrega al colaborador una solicitud que incluya:

1. idioma base, tag BCP 47 literal y script ISO 15924 esperado;
2. descripción de la variedad y límites geográficos/sociales que el autor puede acreditar;
3. un documento completo original, no traducción ni adaptación;
4. género/registro asignado y longitud acordada por el responsable lingüístico;
5. declaración de autoría, originalidad y ausencia de material de terceros no autorizado;
6. instrumento privado de concesión de derechos aprobado por el responsable legal;
7. confirmación de que no se incluyen datos personales reales de terceros;
8. archivo fuente sin normalización previa y metadatos de creación;
9. disponibilidad para aclaraciones y revisión por dos especialistas independientes;
10. prohibición de publicar el manuscrito, el contrato o los datos personales del autor en GitHub público.

No se debe enviar un encargo como completado hasta conservar evidencia privada de aceptación y de la entrega.

## 6. Flujo y estados permitidos

Usar el flujo ya establecido en `REGISTRO_OPERATIVO_RECEPCION_30_IDIOMAS.md`:

`NOT_REQUESTED` → `BRIEF_READY` → `CREATOR_IDENTIFIED` → `COMMISSION_AGREED` → `RIGHTS_REVIEWED` → `RECEIVED_PRIVATE` → `PRIVACY_REVIEWED` → `STAGED_PENDING_REVIEW` → `LINGUISTIC_REVIEW_APPROVED` → `HASH_VERIFIED` → `READY_OFFLINE`.

Evidencia necesaria para cada transición:

| Transición | Evidencia mínima | Quién la confirma |
|---|---|---|
| BRIEF_READY | brief versionado para idioma/tag | Área 1 |
| CREATOR_IDENTIFIED | referencia seudonimizada y revisión de competencia | Área 1 |
| COMMISSION_AGREED | aceptación/encargo conservado en expediente privado | Área 1 |
| RIGHTS_REVIEWED | resultado de revisión del instrumento y alcance de uso | responsable legal |
| RECEIVED_PRIVATE | archivo original y recibo/custodia fuera del repositorio público | Área 1 |
| PRIVACY_REVIEWED | revisión documentada y disposición de PII | responsable de privacidad |
| STAGED_PENDING_REVIEW | intake `own-data` completado en staging | Área 1 |
| LINGUISTIC_REVIEW_APPROVED | dos revisiones independientes y adjudicación | revisores lingüísticos |
| HASH_VERIFIED | auditoría de bytes, SHA-256 y extracción | herramienta de Área 1 |
| READY_OFFLINE | todas las familias/coberturas requeridas y auditoría aprobada | Área 1 |

Área 3 solo evalúa el DTO serializado y registra aceptaciones/rechazos. No simula recepción, derechos, hashes, ni READY_OFFLINE.

## 7. Controles de aceptación y rechazo

**Aceptar para revisión posterior** únicamente si:
- el origen es `project-authored` o `project-commissioned`;
- el texto fue creado originalmente en el idioma/tag declarado;
- el original está disponible bajo custodia autorizada;
- derechos y privacidad tienen revisión aprobada;
- el idioma, variante, script, dirección, género y partición están documentados;
- el archivo original y el texto canónico tienen digests verificados por Área 1;
- extracción completa y snapshot estable;
- el tag objetivo está declarado en el manifiesto y el recurso no infla cobertura por duplicación;
- las revisiones gold cuentan con dos personas distintas y adjudicación.

**Rechazar o dejar bloqueado** ante traducción, generación sintética presentada como humana, autoría dudosa, permiso incompatible, PII no tratada, fuente no recuperable, hashes no verificados, tag inferido, obra duplicada o fuga entre particiones.

## 8. Tablero de avance a esta fecha

| Métrica | Resultado |
|---|---:|
| Idiomas en alcance | 30 |
| Tags objetivo | 93 |
| Slots mínimos de representación | 93 |
| Briefs documentados | 30/30 |
| Creadores confirmados en registro | 0 |
| Encargos acordados acreditados | 0 |
| Documentos originales recibidos | 0 |
| Tags con evidencia aceptada | 0/93 |
| Paquetes READY_OFFLINE | 0/30 |

Los 30 briefs generales están documentados; eso no significa que se hayan enviado. Los slots se mantienen en `NOT_REQUESTED` hasta que exista evidencia real de contacto y encargo.

## 9. Próximas acciones materiales

1. Área 1 confirma responsables de adquisición, presupuesto, canales de convocatoria y custodia privada.
2. Área 1 decide los casos de alcance señalados (especialmente `no`, `zh`, `ar` y `fa`) con el dueño del catálogo.
3. Enviar briefs individualizados por tag y registrar fecha/versión/canal en el expediente privado; publicar en el repositorio solo IDs seudonimizados y estados.
4. Recibir el primer paquete real del piloto es/zh/ar fuera de GitHub público.
5. Ejecutar el intake y auditoría propios de Área 1; entregar snapshots/digests/DTO.
6. Área 3 evalúa el DTO y documenta cada razón de aceptación o rechazo.
7. Repetir el ciclo hasta 30/30 idiomas y 93/97 tags, sin relajar umbrales.

## 10. Referencias internas

- `docs/AUDITORIA_VARIANTES_OBJETIVO_30_IDIOMAS.md` — fuente literal del alcance de 97 tags, reconciliado con los manifiestos vigentes.
- `docs/PLAN_OPERATIVO_ADQUISICION_CORPUS_PROPIO_30_IDIOMAS.md` — política de corpus propios y umbrales.
- `docs/BRIEF_ENCARGO_RECURSOS_ORIGINALES_30_IDIOMAS.md` — brief para creadores.
- `docs/REGISTRO_OPERATIVO_RECEPCION_30_IDIOMAS.md` — estados de recepción.
- `docs/SOLICITUD_PAQUETE_ADQUISICION_AREA1.md` — dependencia de productor.
- `docs/PUENTE_EVIDENCIA_CORPUS_AREA1_A_AREA3.md` — contrato de evidencia entre áreas.
