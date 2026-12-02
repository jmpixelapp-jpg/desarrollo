# DATA-46 — adquisición directa de texto fuente multilingüe (CLI 0.1.0)

**Área:** 2 — adquisición de señales de texto  
**Paquete:** 0.12.97  
**Implementación:** `scripts/observe-source-text.mjs`  
**Pruebas:** `tests/observe-source-text-cli.test.mjs`  
**Catálogo:** `data/source-corpus-intake/target-registry.json` (30 idiomas / 97 variantes)

## Propósito

Incorporar una ruta ejecutable para que el propio paquete Área 2 reciba texto original en UTF-8 desde un archivo local o desde la entrada estándar y lo procese con el observador integrado ya existente. La herramienta no necesita conectarse a otra carpeta, no envía texto a servicios externos, no modifica el manuscrito y no instala dependencias funcionales.

## Ejecución

Desde la raíz del repositorio:

```sh
npm --prefix 2 run observe:source-text -- --language es --variant es-MX --project-id proyecto-local --document-id capitulo-01 --input ./capitulo.txt --pretty
```

También admite `stdin`:

```sh
cat capitulo.txt | npm --prefix 2 run observe:source-text -- --language ja --variant ja-JP --project-id proyecto-local --document-id capitulo-01 --input -
```

Opciones adicionales:
- `--revision N`: revisión entera no negativa (predeterminada: 0).
- `--max-code-points N`, `--max-numeric-candidates N`, `--max-punctuation-marks N`: límites para el procesamiento.
- `--include-spans`: solicita explícitamente las superficies y spans observados; el informe predeterminado no contiene esas superficies.
- `--pretty`: salida JSON indentada.
- `--help`: muestra ayuda.

El archivo se decodifica como UTF-8 estricto. Bytes inválidos y BOM inicial producen error; no se sustituyen, normalizan ni corrigen silenciosamente. El CLI limita la entrada binaria a 8 MiB; el motor mantiene además sus propios límites UTF-16 y de puntos de código.

## Flujo funcional ejecutado

1. Valida los 30 códigos base y la pertenencia de la variante declarada a los 97 tags del catálogo local propio.
2. Recupera el perfil ejecutable del idioma base.
3. Llama a `observeNarrativeSourceSurface`, que ejecuta las capas existentes de puntos de código/escritura, ajuste de perfil, grafemas, estructura, unidades de texto, citas, números y puntuación.
4. Devuelve estado completo/parcial, métricas agregadas por capa, límites y advertencias, dirección aproximada y huella SHA-256 del texto.
5. Mantiene los offsets y fragmentos literales del observador cuando se solicitan explícitamente.

No detecta automáticamente el idioma ni la variante: el llamador debe declarar ambos. Un tag aceptado por catálogo no implica reglas regionales propias. En esta versión las variantes se validan y registran, pero el extractor sigue aplicando el perfil del idioma base (`base-language-rules-only`). La segmentación china, japonesa y tailandesa conserva tramos no resueltos cuando el léxico interno provisional no encuentra coincidencia; no inventa palabras.

## Privacidad y procedencia

- El informe agregado predeterminado excluye superficies literales y no almacena el texto.
- Incluye una huella SHA-256 para identificar la entrada examinada; el hash no demuestra autoría ni derechos.
- `--include-spans` es una opción explícita que puede incluir contenido literal en el JSON de salida.
- No se crean autores, documentos de corpus, permisos, revisiones ni anotaciones gold.
- Los fixtures de la suite son sintéticos de QA y no se contabilizan como corpus humano.
- Se usan módulos propios y APIs nativas de Node.js; no se agregan paquetes, modelos, servicios, APIs ni corpus de terceros.

## Aceptación y límites

La suite nueva comprueba el recorrido integrado en 30 códigos base, la validación de los 97 tags, rechazo de variantes ajenas al idioma, privacidad predeterminada, UTF-8 estricto, conservación de secuencias Unicode y ejecución CLI sobre archivo local.

DATA-46 añade una puerta de entrada operativa a la extracción técnica; no equivale a validación empírica con obras humanas revisadas. No cambia:
- `PROFILE-30`: 30/30 perfiles existentes; el CLI los consume, pero no demuestra calidad lingüística.
- `G-DATA-30`: permanece 0/30 paquetes completos acreditados.
- `G-EXTRACT-30`: permanece 0/30 con adquisición integral empíricamente validada.
- La interpretación continúa bloqueada hasta cumplir las puertas vigentes.

La herramienta no genera el corpus humano que falta. El siguiente trabajo prioritario es ampliar reglas y observaciones específicas donde los datos originales de cada idioma demuestren brechas, y recibir corpus de autoría interna real con revisión competente, procedencia, permisos y evaluación por variante.
