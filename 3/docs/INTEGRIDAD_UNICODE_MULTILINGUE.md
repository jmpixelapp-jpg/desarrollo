# Análisis de integridad Unicode multilingüe

**Módulo:** `src/multilingual-text-integrity.ts`  
**Versión:** 0.1.0  
**Estado:** implementado; pendiente de confirmación CI para el commit actual.

## Objetivo

Proporcionar una inspección determinista y conservadora de la integridad Unicode del texto recibido por Área 3. El módulo no detecta la lengua ni corrige el documento. No requiere corpus, paquetes, modelos ni servicios externos.

## Controles implementados

- Cuenta por separado unidades UTF-16 y valores escalares Unicode válidos.
- Detecta sustitutos altos/bajos aislados, con spans UTF-16 del texto original.
- Compara con NFC sin modificar ni sustituir el contenido.
- Identifica controles bidireccionales, caracteres invisibles/de formato, controles no permitidos y U+FFFD.
- Informa si el documento mezcla finales de línea LF, CRLF y CR.
- Devuelve conteos por tipo, severidad, punto de código, extracto y offsets.

## Seguridad y límites

Los controles bidireccionales pueden ser legítimos en textos RTL; se informan para revisión contextual, no se eliminan. ZWJ/ZWNJ pueden ser ortográficamente relevantes en lenguas como persa, árabe y escrituras índicas; el hallazgo no implica que deban borrarse. La comparación NFC es informativa y nunca modifica el texto.

El módulo no certifica decodificación original, autoría, derechos, privacidad, idioma, calidad lingüística ni equivalencia visual. Los offsets son unidades UTF-16, no bytes ni grafemas. El límite de entrada es 2.000.000 unidades UTF-16.

## Pruebas propias

`tests/multilingual-text-integrity.test.mjs` usa cadenas sintéticas de control para verificar conteos, normalización informativa, sustitutos aislados, controles bidireccionales, invisibles, U+FFFD, finales de línea, entradas inválidas y límite de tamaño. Estas pruebas no son corpus ni evidencia humana.

## API

`analyzeMultilingualTextIntegrity(input)` devuelve `OperationResult<MultilingualTextIntegrityReport>` con operación `multilingual-text-integrity`. Está exportada desde `src/index.ts`.

## Validación pendiente

La implementación y las pruebas están guardadas en GitHub. No marcar como CI aprobada hasta consultar el workflow del commit y confirmar typecheck, build y suite de pruebas.
