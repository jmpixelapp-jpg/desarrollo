# Ampliación original de variantes regionales — 134 textos (v0.1.0)

**Área:** 1 — Ingesta · **Etapa:** LNG-011B.19 · **Fecha:** 2026-12-01  
**Rama:** `main` · **Regla:** AUT-DATA-30  
**Estado:** borradores originales asistidos; 134/134 filas preparadas, revisión nativa/regional pendiente.

## 1. Alcance creado

Para cada una de las 67 etiquetas regionales adicionales se añadieron dos textos nuevos:
- una micro-narrativa;
- un diálogo de dos turnos.

El lote contiene **67 variantes × 2 clases = 134 textos**, redactados directamente para Motor Literario, en el idioma/escritura correspondiente y sin copiar ni traducir corpus externos.

Archivo: `data/own-language-packs/drafts/own-regional-variant-supplement-134-v0.1.0.jsonl`.

## 2. Cobertura resultante de muestras

Cada variante regional adicional cuenta ahora con tres clases de borrador, combinando el párrafo regional anterior con este suplemento:
1. prosa regional;
2. micro-narrativa;
3. diálogo de dos turnos.

Los 30 códigos base ya disponían de tres muestras cada uno en `own-original-language-samples-30-v0.1.0.jsonl`. En conjunto, las colecciones base y regionales suman **97 etiquetas × 3 muestras = 291 borradores originales**. Esto es una colección propia de desarrollo y revisión, no 291 documentos humanos independientes.

## 3. Procedencia

Cada fila conserva `assistant-authored-original-draft`, `writtenSpecificallyFor: Motor Literario`, `translatedFrom: null` y `externalTextCopied: false`. La revisión nativa, regional, derechos, privacidad y gold permanece pendiente. No se inventaron fuentes humanas ni titulares independientes. En variantes sensibles, el texto constituye una hipótesis editorial de partida, no una norma dialectal confirmada.

## 4. Validación propia

- Verificador: `scripts/verify-own-regional-variant-supplement.mjs`
- Pruebas: `tests/own-regional-variant-supplement.test.mjs`
- Comando: `npm --prefix 1 run verify:regional-variant-supplements`

El validador comprueba:
- 134 registros JSONL exactos y 134 IDs únicos;
- las 67 etiquetas esperadas, dos textos por etiqueta;
- exactamente una micro-narrativa y un diálogo por variante;
- código base, dirección declarada, escritura no vacía y longitud mínima medida en puntos de código Unicode (no unidades UTF-16);
- autoría y estados explícitos de revisión pendientes;
- SHA-256 y byteLength sobre los bytes reales.

La prueba negativa elimina una fila y exige rechazo. Estos controles demuestran estructura/integridad, no corrección nativa.

## 5. Límites y aceptación

El lote se mantiene en `drafts/`; no modifica `manifest.resources`. No cumple por sí solo la independencia de fuentes ni las particiones de corpus empírico, no es gold y no permite marcar ninguna variante como READY_OFFLINE. No aumenta los 60 pares actualmente declarados ni reduce los 1.298 pares faltantes del inventario oficial. G-DATA-30 permanece bloqueada.

El trabajo siguiente es extender las familias de datos restantes por variante, revisar lingüísticamente los borradores con evidencia real y crear documentos propios suficientes con procedencia auténtica. La regla AUT-DATA-30 exige producir lo que falte sin fingir revisiones ni datos empíricos.
