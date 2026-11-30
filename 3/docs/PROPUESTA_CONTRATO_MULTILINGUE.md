# Propuesta coordinada de contrato multilingüe y traducción

**Estado:** propuesta; NO modifica el contrato común 1.0.0.
**Áreas afectadas:** 1, 2 y 3.
**Motivo:** el contrato actual solo ejemplifica es/pt/en/und y no expresa variantes BCP 47, idioma destino, alineación de traducción ni procedencia de recursos/modelos. La meta exige 30 idiomas y 870 pares direccionales.

## 1. Principios

- Mantener compatibilidad explícita y migración versionada; ninguna carpeta cambia su copia de CONTRATO_INTEGRACION.md unilateralmente.
- Distinguir código base del idioma y locale/variante BCP 47.
- Permitir idioma desconocido, mixto o distinto por bloque; no forzar idioma único para libros multilingües.
- Preservar texto fuente inmutable, offsets UTF-16, revisión y procedencia.
- Separar evidencia original, texto traducido y alineación entre ambos.
- Toda traducción es un artefacto derivado separado; no sustituye ni modifica el original.
- La solicitud debe declarar idioma de origen, destino, variante, operación y preferencias.
- No declarar cobertura lingüística por aceptación del tipo: capacidades y recursos deben tener versión y pruebas.

## 2. Catálogo de códigos base propuesto

en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no, ta.

Usar BCP 47 completo para variantes (por ejemplo pt-BR, pt-PT, en-US, en-GB, zh-Hans, zh-Hant). El catálogo versionado debe mantener nombre, escrituras, dirección, variantes admitidas y recursos por idioma.

## 3. Tipos conceptuales propuestos

```ts
export type EngineLanguageCode =
  | "en" | "zh" | "es" | "fr" | "de" | "ru" | "ja" | "pt" | "it" | "ar"
  | "ko" | "nl" | "hi" | "bn" | "ur" | "tr" | "pl" | "sv" | "fa" | "id"
  | "vi" | "el" | "he" | "uk" | "ro" | "cs" | "th" | "da" | "no" | "ta"
  | "und" | "mul";

export interface LanguageProfileRef {
  language: EngineLanguageCode;
  locale?: string;       // BCP 47, por ejemplo pt-BR o zh-Hant
  script?: string;       // ISO 15924 cuando se conozca
  direction?: "ltr" | "rtl" | "auto";
  profileId?: string;
  profileVersion?: string;
}

export interface TranslationRequestOptions {
  source: LanguageProfileRef;
  target: LanguageProfileRef;
  style?: "literal" | "faithful" | "literary" | "localized";
  preserveNames?: boolean;
  glossaryId?: string;
  includeNotes?: boolean;
}

export interface AlignedTextSegment {
  sourceEvidence: TextEvidence[];
  targetText: string;
  targetLanguage: LanguageProfileRef;
  segmentIndex: number;
  status: "draft" | "reviewed" | "approved" | "ambiguous" | "untranslated";
  notes: string[];
  engine: { name: string; version: string; resourceVersions: string[] };
}
```

Los tipos son ilustrativos. Deben revisarse con los tres equipos antes de adoptarse; no introducir `any`, ni sustituir la estructura de evidencia común. `targetText` no se debe presentar como evidencia del documento original: el artefacto destino tendrá su propio documentId/revision y offsets propios.

## 4. Evolución de las interfaces

Proponer una versión mayor coordinada del contrato cuando los tres paquetes puedan migrar:
- EngineLanguage ampliado a los 30 códigos, más und y mul.
- DocumentSnapshot con LanguageProfileRef y posibilidad de detección por segmento.
- OperationRequest con sourceLanguage, targetLanguage y locale/variante en opciones tipadas.
- Resultado de traducción con documento destino independiente, segmentos alineados, cobertura, omisiones, advertencias y procedencia de motor/recursos.
- Metadatos para idioma/script/dirección por bloque sin modificar el significado de offsets UTF-16.
- Pruebas de compatibilidad y fixtures compartidos para los 30 idiomas y 870 pares.

## 5. Responsabilidad por área

- 1 produce texto fuente fiel, estructura editorial, detección/segmentación lingüística, idioma por bloque y procedencia; recibe el idioma destino solo para preparar exportación/layout si se solicita.
- 2 produce contexto narrativo multilingüe trazable y equivalencias revisables de entidades/términos; no traduce ni confirma identidades automáticamente.
- 3 coordina análisis, asistencia de escritura, generación/revisión de traducción, glosarios y QA; genera un artefacto separado y no altera el original.

## 6. Decisiones pendientes antes de adoptar el contrato

1. Semver y ruta de migración (propuesta inicial: contrato 2.0.0 por ampliación del conjunto cerrado EngineLanguage y nuevos metadatos).
2. Si locale y script se guardan en DocumentSnapshot, por bloque o ambos.
3. Forma de representar segmentos con varios idiomas y citas incrustadas.
4. Identidad, almacenamiento y versionado de glosarios y decisiones editoriales por proyecto.
5. Contrato del adaptador de generación: ejecución local/modelo instalable, límites, licencias, disponibilidad y errores.
6. Representación de notas, tablas, texto en imágenes y elementos no traducibles.
7. Fixtures compartidos y política de evaluación humana bilingüe.

Hasta que exista acuerdo explícito, cada paquete conserva el contrato 1.0.0 y documenta adaptadores experimentales sin declarar integración cruzada terminada.
