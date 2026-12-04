# Revisión humana doble de léxicos propios — 30 idiomas

**Estado:** herramienta de recepción preparada; no implica que se hayan recibido revisiones ni que un recurso esté aprobado. La herramienta lee únicamente recursos propios locales y verifica sus hashes. No descarga datos externos.

## Crear el kit

Desde la raíz del repositorio:

```bash
npm run create:lexicon-review-kit --prefix 1
```

Crea las plantillas y el registro bajo:

- `1/data/own-language-packs/reviews/lexicon-review-kit-v0.1.0/review-templates.jsonl`
- `1/data/own-language-packs/reviews/lexicon-review-kit-v0.1.0/registry.json`

Cada entrada queda vinculada al hash SHA-256 del recurso completo y al hash de su línea JSONL exacta. Se incluyen el lema, categoría gramatical, glosa y definición, junto con dos espacios vacíos de revisión. El recurso fuente no se modifica.

## Entregar dos revisiones independientes

Cada respuesta se guarda como un objeto JSON por línea en `reviews.jsonl`. Debe incluir `reviewItemId`, `baseLanguage`, `variantTag`, `resourceId`, `resourceSha256`, `sourceEntrySha256`, `reviewerReference`, `competenceEvidenceReference`, `reviewedAt`, `independenceDeclaration: true`, `decision` y `reviewEvidenceReference`.

Decisiones admitidas:

- `accept`: confirma la entrada sin cambios.
- `revise`: aporta al menos una sugerencia (`suggestedLemma`, `suggestedPartOfSpeech`, `suggestedGlossEs` o `suggestedDefinitionEs`) y una razón.
- `reject`: aporta una razón y no propone sustituir la entrada.

Las referencias de personas son identificadores opacos, no nombres, correos ni otros datos personales. La competencia y la evidencia se documentan mediante referencias a un registro controlado separado. Los revisores deben ser personas distintas y declarar independencia.

## Resolver desacuerdos

Dos decisiones idénticas producen un consenso pendiente de aceptación del proyecto. Las correcciones acordadas permanecen como sugerencias; no cambian la fila JSONL. Si las revisiones discrepan, se requiere una tercera persona adjudicadora, distinta de ambos revisores. La adjudicación también queda pendiente de aceptación del proyecto.

El auditor no escribe manifiestos, no cambia `reviewStatus`, no genera gold y no integra entradas en producción.

## Auditar

```bash
npm run audit:lexicon-reviews --prefix 1 -- --reviews data/own-language-packs/reviews/lexicon-review-kit-v0.1.0/reviews.jsonl
```

Con adjudicaciones:

```bash
npm run audit:lexicon-reviews --prefix 1 -- --reviews data/own-language-packs/reviews/lexicon-review-kit-v0.1.0/reviews.jsonl --adjudications data/own-language-packs/reviews/lexicon-review-kit-v0.1.0/adjudications.jsonl
```

El informe detalla revisiones recibidas, espacios restantes, consensos, desacuerdos y adjudicaciones por idioma y recurso. Una modificación posterior del texto fuente invalida las respuestas ligadas al hash anterior.

## Puertas que permanecen cerradas

- No descargar, importar, copiar, entrenar ni evaluar el producto con corpus de terceros.
- Las entradas revisadas requieren aceptación explícita del proyecto antes de modificar su estado.
- Esta herramienta no verifica por sí sola la identidad ni las credenciales de las referencias opacas; esas evidencias deben revisarse fuera del kit.
- No cambia la aceptación lingüística 0/30 ni declara listo ningún paquete.
- No afirma que un idioma esté completo por tener plantillas o recibir dos respuestas.

## Pruebas

```bash
npm run verify:lexicon-review-intake --prefix 1
```
