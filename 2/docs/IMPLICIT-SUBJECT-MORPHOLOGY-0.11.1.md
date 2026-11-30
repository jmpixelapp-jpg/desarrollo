# Expansión morfológica de sujetos implícitos (0.11.1)

## Alcance

Se amplía el perfil experimental de sujetos gramaticales implícitos de primera persona para español y portugués con formas de **pretérito imperfecto de primera persona plural**.

Formas cubiertas como muestra:
- Español: `cantábamos`, `hablábamos`, `teníamos`, `vivíamos`, `escribíamos`.
- Portugués: `cantávamos`, `falávamos`, `tínhamos`, `vivíamos`, `escrevíamos`.

El inventario se mantiene explícito y acotado; no se infieren conjugaciones productivas mediante reglas generales.

## Decisión de precisión: singular imperfecto excluido

No se incorporan formas como `cantaba` (español) o `cantava` (portugués). En ambos idiomas, la forma de primera persona singular del imperfecto coincide con la tercera persona singular. Sin contexto sintáctico adicional, asignar primera persona sería una falsa certeza.

Por tanto, se prefiere abstenerse ante estas formas homógrafas. Esta exclusión es deliberada y está cubierta por pruebas negativas.

## Contrato conservado

- El hallazgo sigue siendo `candidate`, nunca una identidad confirmada.
- `referentEntityIds` permanece vacío y `referentResolution` permanece `unresolved`.
- La primera palabra léxica de la oración sigue siendo el único punto de detección.
- Se conservan los offsets UTF-16 y el fragmento literal mediante `createTextEvidence`.
- Los límites de longitud y cantidad de candidatos no cambian.
- No se añaden perfiles para inglés ni para segunda/tercera persona.

## Verificación

Se añadieron cuatro pruebas: detección de imperfecto plural en español y portugués, y abstención ante los homógrafos singulares de ambos idiomas.

**Estado de ejecución:** las pruebas se añadieron al repositorio, pero no se ejecutaron en un entorno Node con dependencias instaladas durante este avance. No se declara typecheck, build ni suite completa aprobados.

## Archivos

- `src/implicit-subject-candidates.ts`: inventario explícito y versión del extractor.
- `tests/implicit-subject-candidates.test.mjs`: pruebas positivas y negativas.
- `src/adapter.ts`, `package.json`: versión del paquete 0.11.1.
