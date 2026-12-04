# Carga verificada de léxicos propios en RUNTIME-30

## Propósito

\`loadApprovedLanguageLexiconFromPackage\` conecta los manifiestos de datos propios con el segmentador de palabras de RUNTIME-30. No crea aprobaciones: solo libera entradas cuando el manifiesto, los bytes y los recibos de revisión ya cumplen los contratos existentes.

## Flujo de integración

1. La aplicación identifica el manifiesto propio y el locale solicitado.
2. Entrega al cargador los bytes de cada recurso léxico que el manifiesto declara aplicable a ese locale.
3. El cargador valida el idioma y la variante contra el catálogo de los 30 idiomas, y valida titularidad, derechos, formato y metadata del manifiesto.
4. Comprueba longitud y SHA-256 de los bytes reales en memoria. Copia cada \`Uint8Array\` antes de verificar y decodificar; el tamaño agregado está limitado a 32 MiB y el troceado de hash a 1 MiB.
5. Decodifica UTF-8 en modo fatal, valida cada línea JSONL y requiere aprobación de cada fila por dos revisores distintos, evidencia y fecha UTC.
6. Aísla las filas del locale exacto y verifica IDs/conceptos duplicados entre recursos.
7. Solo con resultado \`loaded\` la aplicación pasa \`entries\` a \`processLanguageDocument\` como \`approvedLexiconEntries\`.

El cargador no abre rutas ni accede al sistema de archivos. El llamador suministra los bytes. No persiste los bytes ni los lemas; la salida es un objeto en memoria que el llamador conserva o descarta según sus propias políticas de sesión.

## Ejemplo

\`\`\`ts
import {
  loadApprovedLanguageLexiconFromPackage,
  processLanguageDocument
} from "./index.js";

const lexicon = await loadApprovedLanguageLexiconFromPackage({
  manifest,
  languageTag: "de-DE",
  assets: [
    { resourceId: "own-de-lexicon-de-DE-01", bytes: lexiconBytes }
  ]
});

if (lexicon.status !== "loaded") {
  // No elevar cobertura ni usar filas pendientes/rechazadas.
  return {
    lexiconStatus: lexicon.status,
    code: lexicon.error.code
  };
}

const document = processLanguageDocument({
  projectId: "project-1",
  documentId: "document-1",
  revision: 1,
  fileName: "chapter.txt",
  bytes: sourceBytes,
  languageTag: "de-DE",
  approvedLexiconEntries: lexicon.entries
});
\`\`\`

## Integración automática con el procesamiento documental mixto — adaptador 1.0.0

La API pública `processLanguageDocumentWithApprovedLexiconPackages({ document, lexiconPackages })` conecta la carga verificada con el procesamiento en una sola operación. El adaptador obtiene primero los tags canónicos realmente presentes en los bloques, exige que cada paquete corresponda a una variante declarada y carga los paquetes mediante `loadApprovedLanguageLexiconFromPackage`. Después entrega al runtime únicamente las entradas cuyo cargador devolvió estado `loaded`.

```ts
const result = await processLanguageDocumentWithApprovedLexiconPackages({
  document: {
    projectId: "project-1",
    documentId: "chapter-1",
    revision: 1,
    fileName: "chapter.txt",
    bytes: sourceBytes,
    languageTag: "de-DE",
    blockLanguageOverrides: [
      { blockIndex: 1, languageTag: "zh-Hans" }
    ]
  },
  lexiconPackages: [
    { languageTag: "de-DE", manifest: germanManifest, assets: germanAssets },
    { languageTag: "zh-Hans", manifest: chineseManifest, assets: chineseAssets }
  ]
});
```

El resultado conserva el procesamiento del documento y añade `lexiconCoverage.byVariant`, con estados `loaded`, `pending`, `unavailable`, `rejected` o `not-supplied`. Un bloque sin paquete aprobado sigue usando el fallback normal y puede permanecer `partial`; los paquetes de otras variantes siguen aislados. No se permite pasar `approvedLexiconEntries` manualmente por este adaptador, duplicar paquetes de un locale ni entregar paquetes que no correspondan a un bloque declarado.

El adaptador limita a 97 los tags/paquetes por documento, a 256 los assets por paquete, a 32 MiB la suma de bytes capturados en la operación y a 50.000 las entradas combinadas. La carga de paquetes se realiza en secuencia para mantener acotada la memoria temporal. La operación realiza un preflight documental para conocer los tags canónicos reales de los bloques y una segunda pasada del runtime cuando hay entradas aprobadas que aplicar; esta doble pasada es deliberada para no cargar el léxico de una variante que no aparece realmente en el documento.

**Importante:** el estado `loaded` sigue dependiendo de revisiones humanas y derechos válidos en el manifiesto y en cada fila. Los paquetes propios actuales cuyos recibos siguen `pending` no se activan; el adaptador los informa sin promoverlos. La carga aprobada tampoco equivale automáticamente a aceptación gold integral del idioma.

## Validación observada — 4 de diciembre de 2026

- Área 1 [workflow #47439629467](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47439629467), commit `a6851a7`: build/type-check, **2.096/2.096 PASS**, benchmarks y guards **22/22 PASS**.
- Matriz Node.js 26: Ubuntu, Windows y macOS **316/316 PASS** cada uno.
- Integración transversal [workflow #47439817538](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47439817538), commit `11d5247`: todos los pasos sustantivos finalizaron `success` —Área 1 **2.096/2.096**, Área 2 **1.235/1.235**, Área 3 **2.661/2.661**, auditoría QA 30/97 e integración real **23/23**—, pero el workflow global quedó `cancelled` por una actualización concurrente de `main`. No se etiqueta el workflow como aprobado.
- Los ocho casos de este adaptador se ejecutan dentro de la suite completa de Área 1: carga exacta aprobada, documento mixto con variante sin paquete, estado pending, duplicados, tag no declarado, entrada manual, tag no catalogado y presupuesto agregado de bytes.
- No se activaron los paquetes reales pendientes ni se incorporaron corpus de terceros. La suite de muestras originales mantiene revisiones nativas pendientes.

## Regresión de no fuga sobre los 30 paquetes propios reales

La suite `tests/own-language-lexicon-real-packages.test.mjs` recorre los 30 manifiestos registrados y, además de comprobar integridad y estructura de sus recursos léxicos, ejecuta el adaptador RUNTIME-30 una vez por idioma base.

Para esa ejecución usa únicamente un texto sintético del proyecto y el manifiesto real correspondiente. Suministra `assets: []` deliberadamente: los recursos actuales siguen con revisión pendiente y el cargador debe detenerse por esa condición antes de solicitar bytes. La prueba exige, para cada uno de los 30 idiomas:

- documento procesado con reconstrucción exacta;
- una sola variante declarada y un paquete suministrado para el tag exacto;
- estado de paquete `pending`, con cero paquetes y cero entradas cargadas;
- cobertura por variante con `entryCount: 0` y resultado general `partial`.

Esta regresión comprueba el límite entre los borradores almacenados y el motor ejecutable; **no aprueba los paquetes, no valida calidad nativa/gold y no demuestra que los 30 léxicos estén activos**. Se ejecuta dentro de la suite de pruebas propias de Área 1. Commit de incorporación: `d6548ef4669f8e8f39e90087057f9d5045ecb7cb`.

## Benchmark de coste del adaptador

El comando `npm run bench` incluye `bench/language-document-lexicon-package-runtime-benchmark.mjs`. El benchmark compara la ejecución documental directa con el recorrido completo del adaptador, usando un paquete alemán sintético con aprobación de prueba, sin usar recursos de producción ni contenido de terceros. Corre tres tamaños (aprox. 2 KiB, 16 KiB y 64 KiB), siete iteraciones, y reporta medianas, p95 y relación de sobrecoste.

Línea base CI (Node.js 22.23.5, Linux): medianas directas/adaptador de 18,628/36,986 ms, 97,140/217,993 ms y 414,041/919,435 ms. El adaptador quedó entre 1,985× y 2,244× el runtime directo en esta ejecución. La medición confirma que el preflight actual ejecuta demasiado trabajo duplicado; la siguiente mejora debe descubrir locales de forma ligera, preservando la validación exacta de bloques y el paso final con entradas aprobadas. Las cifras son de referencia, no un SLA ni una aprobación lingüística.

## Estados públicos

| Estado | Significado | Acción del llamador |
|---|---|---|
| \`loaded\` | Bytes, hash, formato, variante y doble revisión válidos. | Puede pasar \`entries\` al runtime. |
| \`pending\` | Recurso o filas aún sin aprobación humana completa. | No pasar ninguna entrada. |
| \`unavailable\` | Falta recurso o asset aplicable al locale. | Informar que no hay léxico aprobado disponible. |
| \`rejected\` | Manifiesto, rights, bytes, UTF-8, JSONL, variante o colección inválidos. | Bloquear la carga y registrar el código; no hacer fallback silencioso a otra variante. |

## Límites deliberados

- Se cargan únicamente los recursos de familia \`lexicon\` aplicables al tag exacto solicitado.
- Un recurso regional debe cumplir el contrato de variantes de su manifiesto; cada fila también se valida contra los tags declarados por ese recurso.
- Una fila pendiente bloquea el recurso completo. No se entrega un subconjunto aparentemente aprobado.
- El cargador no firma ni crea recibos de revisión, no interpreta muestras, no genera lemas y no aprueba material escrito por IA.
- Los borradores de los paquetes actuales permanecen pendientes hasta que revisores nativos independientes aporten evidencia real.
- El flujo funcional solo acepta recursos propios o encargados al proyecto con derechos válidos. No incorpora datos ni software de terceros.
- Una salida \`loaded\` prueba integridad y recibos estructurales según el manifiesto; no constituye por sí sola una auditoría lingüística gold ni certifica la calidad semántica del léxico.
- En ausencia de un léxico aprobado, el runtime conserva su comportamiento normal y sus limitaciones declaradas; el cargador nunca lo disfraza como cobertura léxica validada.

## Pruebas

\`tests/language-approved-lexicon-package.test.mjs\` cubre carga de variante exacta, integración con el runtime, plegado \`Straße\`/\`STRASSE\`, recursos y filas pendientes, hash adulterado, conceptos repetidos, UTF-8 inválido, paquete de terceros, variante ausente y bloqueo explícito.

Para validar en el paquete:

\`\`\`sh
npm run typecheck
npm run build
node --test tests/language-approved-lexicon-package.test.mjs
\`\`\`
