
## Corrección de offsets base antes de CI

Durante la revisión estática posterior al commit inicial se comprobó el contrato interno de `add()`: recibe offsets relativos y aplica `baseOffset` una sola vez. Se corrigió el escáner para pasar offsets relativos, evitando sumar dos veces el desplazamiento. También se tipó explícitamente como tupla cada entrada del mapa cierre→apertura para mantener compatibilidad estricta de TypeScript.

Commits correctivos: `2ee65f73e9aab85f36955c35d7e025bcb0225e58` y `ef44c36c56e2da00447fe447a92ab8df7c6dad01`. La prueba con emoji anterior al delimitador verifica el offset absoluto esperado (103 con baseOffset 100).

# Integridad de delimitadores multilingües en calidad textual

**Estado:** implementación añadida; validación de ejecución pendiente de CI  
**Versión del analizador:** `0.3.0`  
**Fecha:** 2026-12-01  
**Ámbito:** exclusivamente `3/`

## Objetivo

Añadir una comprobación estructural determinista que pueda ejecutarse sobre snapshots de cualquiera de los 30 idiomas admitidos, sin depender de diccionarios ni de servicios externos.

## Reglas nuevas

- `unmatched-closing-delimiter`: un cierre no tiene una apertura compatible en la cima de la pila.
- `unclosed-opening-delimiter`: una apertura permanece sin cierre compatible al terminar el texto.

Se reconocen pares ASCII, full-width, CJK y árabes:
`()`, `[]`, `{}`, `（）`, `［］`, `｛｝`, `【】`, `〔〕`, `〖〗`, `〘〙`, `〚〛`, `「」`, `『』`, `《》`, `〈〉` y `﴿﴾`.

El recorrido usa puntos de código para reconocer delimitadores y conserva offsets UTF-16 originales. Los hallazgos mantienen la evidencia exacta y son candidatos informativos. No generan sustituciones ni inserciones, ni modifican el manuscrito.

## Abstenciones deliberadas

- No se analizan comillas ASCII rectas, apóstrofos, comillas curvas ni signos angulares ASCII: su uso es ambiguo en texto natural, contracciones, diálogos y expresiones matemáticas.
- No se interpreta el significado del contenido entre delimitadores.
- Un delimitador tipográficamente válido puede tener un uso estilístico o editorial especial; el resultado requiere revisión contextual.
- La regla es independiente del idioma declarado, pero su cobertura funcional no equivale a validación lingüística humana en 30 idiomas.

## Pruebas añadidas

- Evidencia exacta con offset base y carácter suplementario antes del delimitador.
- Apertura sin cierre y cierre sin apertura.
- Anidamiento correcto.
- Pares full-width/CJK y par árabe.
- Anidamiento cruzado incorrecto `([)]`.
- Ejecución de humo sobre los 30 códigos admitidos.
- Ausencia de sugerencias que alteren el texto.

## Ejecución

Desde `3/`:

```sh
npm run typecheck
npm test
```

En esta sesión se publicaron los cambios y se inspeccionaron los archivos remotos; no se ejecutó Node/npm localmente. El resultado de CI debe comprobarse antes de marcar la capacidad como validada.

## Dependencias y procedencia

La implementación usa TypeScript/JavaScript y primitivas del runtime ya declarado. No añade dependencias, servicios, modelos ni recursos lingüísticos externos. El código es nuevo dentro de Área 3.

## Siguiente paso

Ejecutar typecheck/build/tests en CI. Después, incorporar el resultado a informes editoriales sin convertir candidatos en errores confirmados y ampliar reglas por idioma solo cuando exista un conjunto de pruebas propio y límites documentados.
