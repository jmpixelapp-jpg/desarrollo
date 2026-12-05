# DATA-193 — inspección de huella de clave pública Ed25519

**Fecha:** 5 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** implementación y 11 pruebas incorporadas; CI de la comparación fuera de banda pendiente.

## Objetivo

Reducir errores operativos al comprobar una clave pública Ed25519 antes de que el responsable del proyecto la inscriba manualmente en el trust store de creadores. La utilidad muestra una huella SHA-256 calculada sobre la representación DER/SPKI de la clave, independiente de saltos de línea o formato visual del PEM.

## Comando

Desde la raíz del repositorio:

```bash
npm --prefix 2 run inspect:creator-public-key -- --public-key ./creator-ed25519-public.pem
npm --prefix 2 run inspect:creator-public-key -- --public-key ./creator-ed25519-public.pem --expected-fingerprint 'SHA256:HUELLA_RECIBIDA_POR_CANAL_INDEPENDIENTE'
```

La segunda variante compara la huella calculada con un valor recibido por un canal independiente. También se puede entregar el SHA-256 como 64 caracteres hexadecimales minúsculos. El Base64 se valida además como codificación canónica de 32 bytes. Si no coincide, el proceso termina con código 2; un formato inválido termina con código 1.

La salida JSON contiene:

- `status=public-key-inspected-not-trusted`.
- Algoritmo Ed25519.
- Huella `SHA256:` en Base64 sin padding y el digest hexadecimal completo.
- `expectedFingerprint` y `fingerprintMatches` (`null` si no se pidió comparación).
- `trusted=false`, `identityVerified=false` y `trustStoreModified=false`.

La huella se calcula sobre `publicKey.export({ type: "spki", format: "der" })`, no sobre bytes PEM arbitrarios. La misma clave conserva la misma huella aunque cambien los saltos de línea del archivo.

## Salvaguardas

- Solo admite un bloque PEM `PUBLIC KEY` SPKI válido; rechaza claves privadas, múltiples bloques y claves que no sean Ed25519.
- Solo lee archivos regulares locales de hasta 16 KiB; rechaza enlaces simbólicos.
- No realiza llamadas de red, no imprime el PEM ni la ruta del archivo y no escribe en el workspace.
- No registra claves ni cambia `authority/creator-trust-store.json`.
- La huella no acredita identidad, titularidad, autoría ni competencia lingüística. El responsable debe comparar el valor con el creador por un canal independiente y documentar esa comprobación antes de cualquier alta manual.

## Pruebas

`tests/inspect-human-creator-public-key.test.mjs (11 casos: cálculo, comparación Base64 y hex, discordancia, Base64 no canónico, claves privadas/RSA, rutas y PEM inválidos).` cubre comparación positiva/negativa de huella y validación de formato, además de huella reproducible contra un digest calculado independientemente, privacidad de salida, rechazo de claves privadas y RSA, archivos vacíos/excesivos, enlaces simbólicos, PEM malformado o múltiple, argumentos inválidos y ayuda.

La prueba usa pares Ed25519 efímeros generados en memoria. No crea claves de autor reales ni las incorpora al trust store. La regresión de `human-authorship-attestation.test.mjs` también comprueba que una clave privada PKCS#8 no puede entrar en `publicKeyPem` del trust store.

## Validación CI anterior a la comparación fuera de banda\n\nEn el commit `06c9aa9c98040590d79fbd1784f91d5def9a08df`, antes de añadir la comparación esperada y sus pruebas, la CI terminó con Área 2 1.311/1.311, Área 3 2.734/2.734 e integración real 2→3 16/16. La versión actual añade la comparación Base64/hex y pruebas adicionales; debe superar una ejecución CI propia antes de considerarse validada.\n\n## Límites y estado de adquisición

Este avance prepara el paso operativo de verificación de una clave; no recibe escritos ni cambia cobertura. El registro de trabajo vigente indica que el trust store productivo permanece vacío y que no hay originales humanos recibidos: **0/194 slots**. Los textos asistidos por IA, fixtures y datos sintéticos no cuentan como originales humanos.

La herramienta no modifica las políticas de fuentes ni autoriza descargas o incorporación de corpus externos. El intake propio sigue limitado a obras realmente creadas por autores del proyecto y a la verificación y revisión previstas por DATA-178, DATA-179 y DATA-180.

## Próximos pasos

1. Confirmar la suite completa de Área 2 en CI con este CLI.
2. El responsable debe verificar por un canal independiente la identidad/asociación del primer creador y su huella antes de inscribir la clave pública.
3. Recibir una primera obra original con declaración Ed25519 vinculada al SHA-256 exacto del JSONL.
4. Ejecutar el preflight, resolver advertencias de procedencia, derechos, privacidad, Unicode y duplicación y obtener dos revisiones independientes.
5. Repetir el circuito por idioma, tag y familia; no elevar G-DATA-30 ni G-EXTRACT-30 sin evidencia real suficiente.
