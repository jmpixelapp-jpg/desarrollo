> **DIRECTIVA VIGENTE — 2026-12-06:** la evaluación operativa de RUNTIME-30 la realiza el asistente mediante IA; no se exige validación humana externa. Las menciones de este documento a revisión por hablantes, adjudicación humana o gold independiente son límites/historial de evidencia, no puertas de aceptación. Seguir [RUNTIME30_AI_EVALUATION_POLICY.md](RUNTIME30_AI_EVALUATION_POLICY.md). No ampliar las fuentes autorizadas por la política de corpus.

# RUNTIME-30 — reconciliación de relaciones morfosintácticas

**Módulo:** `src/language-morphosyntax-relations.ts`  
**Integración:** `processLanguageDocument(input)` → `grammaticalRelationProfiles`  
**Schema:** `1.6.0` · **Motor:** `0.7.0`  
**Runtime público:** schema `1.3.0` · engine `0.6.21`

## Propósito

Esta capa cruza dos anotaciones revisadas que ya existen por separado: las categorías UPOS de un análisis morfológico y los tokens/arcos de una anotación sintáctica. Su tarea es comprobar que ambas capas están alineadas y no se contradicen en cada token de una dependencia.

La integración pública ocurre después de generar `morphologyProfiles` y `syntaxProfiles`. El resultado se devuelve por oración en `grammaticalRelationProfiles`.

## Regla de alineación

Una forma sintáctica y una morfológica solo se consideran el mismo token cuando coinciden exactamente sus tres componentes: `startUtf16`, `endUtf16` y texto original. No se usa similitud, lema aproximado, posición ordinal ni traducción para forzar una unión. Si no existe la coincidencia exacta, el token se marca no verificado.

Para cada dependencia se comparan tanto el UPOS del dependiente como el del núcleo (si el head no es root). El arco original `dependentId`/`headId`/`relation` se conserva íntegro.

## Estados de evidencia

- `consistent`: todas las lecturas morfológicas disponibles coinciden con UPOS sintáctico.
- `ambiguous`: la superficie tiene varias lecturas y solo una parte coincide.
- `conflict`: ninguna lectura morfológica coincide con el UPOS anotado en sintaxis.
- `unverified`: no hay lectura exacta aprobada, la palabra queda sin analizar o no se puede alinear el span.

El perfil global es `complete` solo cuando todos los extremos de todas las dependencias están sustentados como consistentes. Cualquier ambigüedad, conflicto o falta de evidencia deja el perfil `partial`.

## Conservación de todos los rasgos FEATS

Cada extremo de dependencia incluye `morphologyAnalyses`: todas las lecturas morfológicas exactas alineadas con el span, cada una con su UPOS y el mapa completo de rasgos FEATS revisados. Se conservan tanto rasgos frecuentes como `Tense`, `Aspect`, `Mood`, `VerbForm` y `Voice`, como rasgos nominales o específicos de idioma/variante. Las lecturas alternativas no se colapsan ni se escoge una por orden.

Para verbos y auxiliares se mantiene además `headPredicateFeatures`, que expone las lecturas del núcleo predicativo. La información completa también permanece visible en `morphologyAnalyses` del token correspondiente.

La conservación de un rasgo no supone una regla de concordancia. Las comprobaciones comparativas continúan deliberadamente limitadas a:
- `nsubj`: número; número y persona cuando el dependiente es pronombre;
- `amod` y `det`: número, género y caso, solo cuando ambos extremos los anotan.

El resto de los rasgos se entrega intacto a las capas posteriores, sin afirmar compatibilidad o conflicto universal.

## Qué no hace

Esta capa no crea, corrige ni reordena dependencias; no elige una lectura homógrafa; no resuelve conflictos por mayoría; no convierte una anotación no verificada en un hecho.

No inventa reglas de concordancia para `Tense`, `Aspect`, `Mood`, `VerbForm`, `Voice` ni para rasgos particulares de una lengua. Tampoco infiere selección semántica de argumentos, causalidad, temporalidad real, significado contextual, pragmática, matices culturales ni continuidad narrativa. Las etiquetas `nsubj`, `obj`, `root` u otras siguen siendo afirmaciones de la anotación sintáctica original.

Una relación `consistent` significa **compatibilidad entre fuentes de anotación revisadas**, no comprensión lingüística certificada ni gold.

## Recursos y revisión

Tanto sintaxis como morfología deben proceder de paquetes propios aprobados y cargados mediante sus loaders, con variante BCP-47 exacta, revisión independiente y hashes de bytes verificados. No se admite construir a mano arrays con campos que se autodeclaren aprobados.

Los fixtures usados en las pruebas son sintéticos. Prueban alineación exacta, conflicto, ambigüedad y abstención; no sustituyen validación independiente por hablantes competentes ni revisión de derechos.

## Criterios de aceptación siguientes

1. Añadir pruebas de integración del runtime público para concordancia, conflicto, homografía y ausencia de morfología.
2. Aplicar los cruces a paquetes reales aprobados por idioma y variante.
3. Ampliar la evidencia desde UPOS a rasgos de flexión y restricciones de concordancia, sin inferir reglas universales.
4. Medir precisión/recall por idioma en un conjunto gold independiente antes de usar estas relaciones como conocimiento narrativo.
## Evolución del contrato 1.6.0 / motor 0.7.0

Los resultados por dependiente y cabeza ahora preservan todas las lecturas FEATS exactas mediante `morphologyAnalyses`, además de las comprobaciones conservadoras de compatibilidad ya existentes. Las pruebas incluyen rasgos nominales `Animacy`, `Case`, `Number`, `Definite` y rasgos verbales `Tense`, `Aspect`, `Mood`, `VerbForm`, `Voice`. Este incremento de cobertura de datos no amplía las reglas de concordancia ni cambia el estado de aceptación gold.

**Contrato vigente (2026-12-05):** schema 1.6.0, motor 0.7.0. Los resultados por dependencia preservan todas las lecturas FEATS revisadas de ambos extremos en `morphologyAnalyses`; el ledger documental compara esos datos con la salida morfológica original y detecta campos cambiados o ausentes. La conservación de FEATS no implica reglas universales de concordancia.


## Integración pública FEATS — verificada 2026-12-05

La prueba de integración pública carga JSONL morfológico con rasgos nominales (`Animacy`, `Case`, `Definite`, `Gender`, `Number`) y verbales (`Aspect`, `Mood`, `Number`, `Person`, `Tense`, `VerbForm`, `Voice`), y verifica que llegan intactos a `grammaticalRelationProfiles` tras `processLanguageDocument`. La integración de las 30 locales comprueba además que al menos un mapa FEATS llega al resultado público en cada idioma base. Evidencia CI: run `47514456807` (**2.309/2.309**, 9/9 guardas) y run `47514456778` (Área 1 completa, paquetes propios y muestras originales aprobados; Node 26 3/3).

Estos fixtures son sintéticos y de propiedad del proyecto: demuestran integridad del contrato y tránsito de datos, no que las anotaciones sean gold ni que los 30 idiomas estén validados por hablantes competentes.
