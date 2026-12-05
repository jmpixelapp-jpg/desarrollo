> **REGLA MAESTRA VIGENTE — 2026-12-04:** las carpetas 1/ (RUNTIME-30), 2/ (DATA-30) y 3/ (COMPRENSIÓN-30) se desarrollan simultáneamente. Esta área no espera el cierre de RUNTIME-30 para iniciar/continuar DATA-30, y el gate DATA-30 no puede ordenar a Área 3 que detenga su desarrollo independiente. El orden RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 rige integración y aceptación dependiente, no el inicio del trabajo. Los gates solo limitan aceptación e integración que requiera esa entrada. Cualquier mandato histórico que diga “solo después de la puerta RUNTIME-30” o “primero DATA-30 y después comprensión” queda sustituido como regla de inicio. Política completa: [DESARROLLO_PARALELO_3_AREAS.md](../DESARROLLO_PARALELO_3_AREAS.md).

---

# Contrato de integración entre las tres áreas

**Versión:** 1.0.0  
**Estado:** contrato inicial obligatorio; cualquier cambio incompatible exige documentar migración en las tres carpetas antes de integrarlo.

Este mismo contrato se mantiene copiado en las carpetas `1`, `2` y `3`. Cada equipo puede proponer mejoras, pero no cambiarlo unilateralmente ni crear formatos privados incompatibles.

## 1. Objetivo

Los tres desarrollos deben poder ensamblarse en un único Motor Literario sin reescribir sus módulos. Para ello intercambian estructuras TypeScript/JavaScript simples, serializables y versionadas. Ninguna carpeta importa código fuente de otra carpeta durante el desarrollo paralelo.

## 2. Reglas técnicas comunes

- Implementación de producto en TypeScript/JavaScript puro, con TypeScript como lenguaje de desarrollo y JavaScript ESM como destino compatible.
- Sin servicios remotos, APIs externas obligatorias ni dependencia de modelos alojados para funcionar.
- No usar Rust como implementación de producto ni trasladar el runtime a otro lenguaje.
- Sin dependencias circulares entre áreas.
- No compartir estado mutable global. Las entradas se tratan como inmutables y las salidas no deben exponer referencias internas mutables.
- No usar `any` salvo justificación excepcional documentada; preferir `unknown`, validadores y tipos explícitos.
- Validar todas las entradas públicas, límites, tamaños y versiones.
- Resultados deterministas para una misma entrada, configuración y versión.
- No ocultar truncamientos, datos omitidos, errores ni incertidumbre.
- No afirmar que una capacidad está implementada sin código, pruebas y evidencia verificable.

## 3. Tipos comunes de referencia

Los nombres siguientes son conceptuales y deben convertirse en tipos TypeScript equivalentes en cada paquete, sin alterar su semántica:

```ts
export type EngineLanguage = "es" | "pt" | "en" | "und";

export interface DocumentSnapshot {
  projectId: string;
  documentId: string;
  revision: number;
  language: EngineLanguage;
  title?: string;
  text: string;
  sourceFormat: "txt" | "md" | "epub" | "pdf" | "docx" | "html" | "unknown";
}

export interface TextEvidence {
  projectId: string;
  documentId: string;
  revision: number;
  start: number; // UTF-16 absoluto en DocumentSnapshot.text
  end: number;   // exclusivo
  excerpt: string;
  page?: number;
  chapterId?: string;
  blockId?: string;
}

export type FindingStatus =
  | "candidate"
  | "supported"
  | "ambiguous"
  | "insufficient-evidence"
  | "rejected";

export interface EngineFinding<T> {
  id: string;
  kind: string;
  status: FindingStatus;
  value: T;
  evidence: TextEvidence[];
  confidence?: number; // 0..1, solo si está calibrada y documentada
  explanation: string;
  limitations: string[];
  extractor: { name: string; version: string };
}

export interface OperationRequest {
  requestId: string;
  projectId: string;
  documentIds: string[];
  operation: string;
  options?: Record<string, unknown>;
  budgets?: {
    maxTextUnits?: number;
    maxItems?: number;
    maxDurationMs?: number;
  };
}

export interface OperationResult<T> {
  requestId: string;
  projectId: string;
  operation: string;
  status: "complete" | "partial" | "unavailable" | "rejected" | "failed";
  data: T;
  warnings: string[];
  omissions: string[];
  engineVersion: string;
  contractVersion: "1.0.0";
}
```

## 4. Reglas de evidencia y offsets

1. Los offsets son unidades UTF-16, con inicio inclusivo y final exclusivo, medidos sobre el texto exacto de la revisión indicada.
2. No normalizar, limpiar, recomponer ni cambiar saltos de línea del texto original sin conservar un mapa reversible hacia los offsets originales.
3. `excerpt` debe corresponder exactamente a `text.slice(start, end)` cuando la evidencia es textual directa. Si la fuente es una página/imagen, conservar además página, bloque o coordenadas en metadatos propios.
4. Evidencias de revisiones diferentes nunca se fusionan ni se presentan como actuales.
5. Una inferencia siempre referencia las evidencias que la sustentan y declara sus límites.
6. No convertir ausencia de evidencia en evidencia de ausencia.
7. No inventar páginas, capítulos, hablantes, identidades, relaciones, causalidad ni cronología.

## 5. Interfaces de paquete

Cada carpeta entregará un paquete autónomo con:

- `src/index.ts`: única entrada pública y exportaciones intencionales.
- `src/`: implementación privada de esa área.
- `tests/`: pruebas unitarias, regresión, límites, entradas adversas y determinismo.
- `docs/`: documentación técnica del área, decisiones, límites y bitácora.
- `package.json` y configuración TypeScript compatibles con el runtime del proyecto anfitrión.

La interfaz pública mínima de cada paquete debe exponer:

```ts
export interface EngineAreaAdapter {
  readonly areaId: "ingestion" | "narrative-intelligence" | "literary-quality";
  readonly version: string;
  readonly contractVersion: "1.0.0";
  getCapabilities(): readonly string[];
  validateRequest(request: OperationRequest): void;
}
```

Cada área añadirá sus operaciones tipadas concretas. No es obligatorio fingir que una operación existe: las capacidades anunciadas deben estar implementadas y probadas.

## 6. Responsabilidades y límites de cada área

- **Carpeta 1 — Ingesta y comprensión estructural:** transforma archivos y texto en documentos estructurados, bloques, segmentos y evidencias fiables. No decide el significado narrativo final ni diagnostica la calidad literaria.
- **Carpeta 2 — Inteligencia narrativa y conocimiento:** transforma evidencias y segmentos en candidatos narrativos: entidades, identidades, acciones, acontecimientos, relaciones, estados, conocimiento, ideas, lugares, objetos y tiempo. No corrige el manuscrito ni emite juicios editoriales.
- **Carpeta 3 — Análisis literario, continuidad y evaluación:** consume documentos y candidatos para producir diagnósticos literarios/editoriales, análisis de estructura y trama, continuidad, contradicciones, cabos abiertos y calidad textual. No reescribe ni modifica el manuscrito.

## 7. Integración final

La integración debe realizarse mediante adaptadores y composición explícita:

1. El anfitrión carga un libro y entrega la instantánea a Ingesta.
2. Ingesta devuelve documento estructurado, segmentos y evidencias.
3. Inteligencia Narrativa consume esos resultados y produce conocimiento narrativo con procedencia.
4. Análisis Literario consume la instantánea y, cuando corresponda, los resultados narrativos para la operación solicitada.
5. Un coordinador del programa anfitrión invoca solo la operación expresamente solicitada por el usuario.
6. Los resultados se devuelven con estado, evidencias, advertencias, omisiones y versiones.

La integración no debe obligar a ejecutar los tres paquetes completos en cada solicitud. Se invocan únicamente las capacidades necesarias para la operación pedida. La carga inicial puede ejecutar lectura, decodificación y preparación estructural indispensables; no puede disparar análisis especializados no solicitados.

## 8. Compatibilidad y cambios

- Toda salida pública debe incluir versión de paquete y versión del contrato.
- Los campos nuevos opcionales son compatibles; cambiar significado, eliminar campos o cambiar unidades requiere nueva versión mayor del contrato.
- Las migraciones deben documentar origen, destino, transformación, compatibilidad y pruebas.
- Antes de integrar, ejecutar pruebas de contrato cruzadas con fixtures compartidos.
- Cada carpeta mantiene una copia idéntica de este archivo. Si una IA detecta necesidad de cambio, documenta una propuesta en su carpeta y no altera unilateralmente las otras copias.
