# DATA-81 — Contraste de registro formal e informal

**Lote:** OWN-BASE-REGISTER-CONTRAST-60-2026-12-02  
**Cobertura:** 30 idiomas base × 2 registros = 60 muestras.  
**Escenario compartido:** pedir a una persona que espere mientras se consulta el catálogo de un archivo.

## Diseño lingüístico

Cada idioma contiene una petición formal/deferente candidata y otra informal/familiar candidata. Se conserva el mismo acto comunicativo y la misma situación para facilitar comparaciones de tratamiento, mitigación, morfología verbal, pronombres, partículas y elecciones léxicas.

La etiqueta formal/informal es una hipótesis de anotación, no una afirmación de que los 30 idiomas posean una oposición binaria equivalente. En algunas lenguas, la distinción depende de edad, relación, región, género, número, jerarquía o contexto; las formas concretas requieren validación por hablantes competentes.

## Estructura y validación

Cada registro incluye idioma, escritura, dirección, escenario emparejado, etiqueta de registro, oración y spans UTF-16 para la oración y la pista de registro. El verificador comprueba 60 filas, 30/30 idiomas, 30 pares, IDs y oraciones únicos, spans exactos y procedencia.

## Procedencia y límites

Contenido original redactado para Motor Literario directamente en cada idioma objetivo; no traducido desde una lengua pivote ni copiado de corpus externos. Son borradores asistidos por IA, no corpus humano/empírico ni datos gold. Requieren revisión nativa/regional, sociolingüística, cultural, de derechos y privacidad. Permanecen fuera de manifiestos y paquetes activos; no modifican DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni otras carpetas.

## Verificación

Desde `1/`:

```sh
npm run verify:register-contrast
node --test tests/own-register-contrast-60.test.mjs
```
