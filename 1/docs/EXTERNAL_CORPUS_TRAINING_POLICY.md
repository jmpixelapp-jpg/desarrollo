# Área 1 — política vigente para material lingüístico externo licenciado

**Decisión vigente:** `OWNER-LICENSED-EXTERNAL-DATA-2026-12-04`  
**Fuentes de verdad:** [`PROJECT_PERMISSIONS.md`](../../PROJECT_PERMISSIONS.md) y [`AGENTS.md`](../../AGENTS.md).  
**Ámbito:** RUNTIME-30 / Área 1.  
**Estado:** autorización del propietario vigente, condicionada a la legalidad y licencia de cada fuente y operación.

## Uso permitido sujeto a licencia

El propietario autoriza buscar, descargar, almacenar, procesar y utilizar recursos externos para desarrollo, entrenamiento y/o evaluación de RUNTIME-30 cuando el acceso sea lícito y la licencia, el dominio público verificado o el permiso del titular cubra cada acción concreta. La autorización interna no sustituye derechos de terceros.

Se pueden estudiar o adquirir, según la licencia: textos, corpus, diccionarios, léxicos, datos paralelos, transcripciones, anotaciones, documentación y recursos lingüísticos. Cada fuente tendrá una matriz separada de permisos para acceso, descarga, almacenamiento, transformación, entrenamiento, validación, evaluación, publicación y redistribución. No asumir que una licencia del dataset cubre automáticamente los textos u obras subyacentes.

## Auditoría obligatoria antes de incorporar

Registrar proveedor/titular, título, URL oficial, versión/commit, fecha de consulta/adquisición, licencia exacta y versión legal, jurisdicción, atribución, archivos/IDs, idiomas/variantes, tareas permitidas, transformaciones, hashes y destino. Verificar derechos sobre el dataset, anotaciones y obras/textos individualmente cuando corresponda. Respetar privacidad, consentimiento, términos de acceso, cuotas y medidas técnicas.

Si la licencia es ausente, ambigua, incompatible o no cubre una operación prevista, esa fuente u operación permanece en cuarentena; se continúa con una fuente válida. No eludir autenticación, paywalls, restricciones de API ni controles técnicos.

## Separación de datos y splits

Mantener separados y etiquetados los datos externos licenciados, datos originales sintéticos del proyecto, datos humanos recopilados por el proyecto con consentimiento, anotaciones humanas de terceros y conjuntos revisados/adjudicados/gold.

Registrar hashes y procedencia por archivo o registro. Mantener splits de entrenamiento, validación y evaluación reproducibles y sin contaminación. No presentar un corpus externo como creado por el proyecto ni anotaciones de terceros como revisión humana propia. CC0, dominio público, CC BY, CC BY-SA, CC BY-NC y CC BY-ND tienen obligaciones distintas; confirmar por obra, operación y jurisdicción antes de utilizarlos.

## Implementación y pruebas del runtime

El código de ejecución debe ser propio o contar con permiso/licencia compatible; esta autorización de datos no concede permiso general para copiar código, pesos o componentes de software de terceros. Los tests deben declarar si usan fixtures sintéticos propios o datos externos licenciados, con manifiestos y splits identificables. No contar volumen descargado, catálogo, perfil estadístico ni corpus adquirido como aceptación lingüística gold.

Los lotes sintéticos asistidos por IA siguen siendo candidatos y necesitan validación competente antes de servir como evidencia gold. La aceptación técnica y la aceptación lingüística son puertas distintas.

## Pipelines heredados

Los importadores/entrenadores antiguos y launchers de Windows no se reactivan automáticamente por la nueva autorización. Pueden ejecutarse solo después de comprobar que validan manifiestos, licencias y derechos de textos subyacentes, privacidad, hashes, splits y operaciones permitidas. Si no garantizan esas condiciones, permanecen bloqueados. Su bloqueo técnico no revoca la autorización del propietario para otras fuentes lícitas.

## Próximo control

En cada tanda, registrar fuentes revisadas, decisiones, archivos/manifiestos incorporados, hashes, pruebas, CI, limitaciones y próximos pasos. Para dudas, prevalecen `AGENTS.md` y `PROJECT_PERMISSIONS.md`.


## Pipeline habilitado — Tatoeba texto (2026-12-05)

El pipeline de Tatoeba está habilitado de forma específica, no como permiso genérico para todos los corpus. Solo acepta registros de texto cuya licencia individual sea `CC0 1.0` o `CC BY 2.0 FR`. Debe conservar atribución y URL por sentencia cuando corresponde CC BY; excluye audio, licencias desconocidas/problemáticas, redistribución y publicación de textos/modelos. La adquisición se guarda en staging privado y la CI publica solo resultados agregados.

Comandos habilitados: `npm run acquire:tatoeba --prefix 1`, `npm run audit:tatoeba --prefix 1`, `npm run prepare:external-training-data --prefix 1`, `npm run audit:external-corpus-quality --prefix 1`, `npm run train:character-ngram-profiles --prefix 1` y `npm run train:authorized-external-corpus --prefix 1`.

Common Voice, CLDR, UD y otros pipelines siguen bloqueados hasta incorporar su propia revisión de licencia, procedencia, privacidad y permisos por operación. Tatoeba es corpus de oraciones; sirve para perfiles ortográficos/lingüísticos de RUNTIME-30, no como gold narrativo para COMPRENSIÓN-30.
