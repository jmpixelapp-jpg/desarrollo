# Paquete de elicitación original — 30 idiomas

**Versión:** 0.1.0  
**Estado:** prompts redactados; revisión lingüística independiente pendiente  
**Cobertura:** 30 idiomas base; no declara cobertura regional de las 97 variantes.

## Qué contiene

`prompts.jsonl` contiene una instrucción original por idioma base. Cada entrada propone una tarea comunicativa diferente, redactada directamente para ese idioma y no traducida desde una semilla compartida. Las instrucciones buscan obtener respuestas humanas nuevas, no crear respuestas de corpus.

## Qué no contiene

- No contiene respuestas de hablantes humanos.
- No es un corpus, no es gold y no cuenta como adquisición real.
- No prueba competencia nativa ni exactitud dialectal.
- No amplía automáticamente el alcance a variantes regionales.
- No incorpora textos, ejemplos ni datos de terceros.

## Uso operativo

1. Someter cada prompt a revisión lingüística independiente para idioma y variante concreta antes de enviarlo.
2. Identificar el alcance regional real de la convocatoria; el prompt base no certifica una variante regional.
3. Obtener participación voluntaria y autorización directa, específica y documentada para el uso previsto.
4. Solicitar una respuesta escrita originalmente en el idioma declarado, sin traducción, copia ni asistencia de generación automática.
5. Mantener identidad y consentimientos en custodia privada; no almacenarlos en Git ni en el manifiesto público.
6. Recibir el original en staging privado y ejecutar el flujo de intake, privacidad, integridad, revisión gold y partición.
7. No cambiar el estado a recibido ni contar la respuesta hasta que exista un artefacto real verificable.

## Campos y estado

Cada línea declara `materialClass=project-authored-unreviewed`, `status=awaiting-human-response`, `countsAsHumanCorpus=false` y `independentLanguageReview=pending`. La respuesta humana, cuando exista, debe registrarse como otro artefacto y otro registro de intake; nunca debe sobrescribirse el prompt.

## Limitaciones y mantenimiento

Los prompts son autoría original del proyecto y están sujetos a revisión de calidad lingüística, naturalidad, sensibilidad cultural, claridad y sesgo. Si una revisión recomienda cambios, se versiona el prompt y se conserva la versión anterior. No se atribuye representatividad a una persona ni a una respuesta individual.

Las indicaciones de originalidad, extensión, privacidad y consentimiento se ofrecen en el idioma de cada prompt. Esta localización también es autoría de proyecto no revisada y requiere revisión humana antes de uso operativo; no sustituye formularios de consentimiento jurídicamente adecuados ni la revisión ética aplicable.
