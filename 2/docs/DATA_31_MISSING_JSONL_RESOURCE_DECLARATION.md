# DATA-31 — conservar identidad de recursos cuando falta documents.jsonl

**Fecha:** 2026-12-01  
**Área:** 2 — adquisición de datos originales  
**Paquete:** 0.12.81  
**Preflight:** 0.7.0  
**Estado:** código, regresiones y documentación comprometidos; CI del HEAD pendiente de verificación.

## 1. Hallazgo

DATA-30.1/30.2 ya detectaban resource.json cuando documents.jsonl existía pero tenía cero bytes. Sin embargo, el preflight intentaba leer primero el JSONL. Si el archivo no existía, saltaba al catch ENOENT y clasificaba el slot como not-received sin comprobar si existía una declaración resource.json.

Eso dejaba una brecha: una declaración de recurso podía reclamar un resourceId, omitir el payload y eludir tanto el estado bloqueado como la unicidad global de identidad.

## 2. Regla nueva

Para cada slot se distinguen tres situaciones:

| documents.jsonl | resource.json | Resultado |
|---|---|---|
| Presente y con bytes | Presente y válido | Ejecutar validación estructural/ingesta |
| Ausente o vacío | Presente con resourceId válido | Bloquear slot y registrar el resourceId |
| Ausente o vacío | Ausente | not-received |

Si el JSONL contiene bytes pero falta resource.json, sigue siendo blocked. Si existe metadata pero es inválida, el slot también queda blocked y se registra una identidad solamente cuando se pudo parsear un resourceId no vacío.

El registro de identidad se realiza antes de validar la carga completa. Por tanto, la declaración sin payload también bloquea cualquier otro slot que reclame el mismo resourceId. El identificador no se incluye en el informe.

## 3. Implementación

Se centraliza la lectura y el reclamo del resourceId en readResourceDeclaration(target,family,result). Se utiliza en los caminos de payload presente y cero bytes. En el camino ENOENT del JSONL, el preflight intenta leer los metadatos:
- Si falta también resource.json, conserva not-received.
- Si hay una declaración parseable, registra el ID y bloquea por documents.jsonl ausente.
- Si los metadatos existen pero son inválidos/inseguros, bloquea con el diagnóstico sanitizado.

La clasificación global de DATA-30.2 se mantiene: un lote con declaraciones bloqueadas y ningún documento es blocked/CLI 2; un workspace sin declaraciones sigue empty/CLI 3.

## 4. Regresiones

Se añaden dos pruebas:
1. resource.json presente con resourceId, documents.jsonl ausente y otro slot regional con el mismo ID y payload independiente. Ambos slots deben quedar blocked; un grupo de duplicación; dos slots afectados; no se filtran IDs ni textos.
2. documents.jsonl ausente y sin resource.json. El slot sigue not-received; el informe global sigue empty; los 194 slots aparecen no recibidos y CLI devuelve 3.

Ambas pruebas distinguen ausencia legítima de una declaración incompleta, sin modificar los datos que ya existían.

## 5. Límites

El preflight solo detecta una identidad declarada dentro del staging que puede parsear localmente. No acredita autoría, titularidad, derechos, competencia lingüística, revisión humana o firmas Ed25519. No crea texto, corpus, traducciones ni datos sintéticos. Tampoco incorpora recursos al producto ni cambia G-DATA-30/G-EXTRACT-30.

## 6. Resultado empírico

Sin cambios: G-DATA-30 **0/30**, G-EXTRACT-30 integral **0/30**, corpus literario/dialogal humano recibido **0**, interpretación **BLOQUEADA**. Los slots sin fuente real siguen not-received. Próxima acción productiva: recibir originales propios para cada tag/familia, completar procedencia/derechos/privacidad, revisión humana independiente, registro autorizado en Área 1 e ingesta firmada en Área 2.

## 7. Commits

- Código: ec3e194c360ecc23b8509f12813fe1fd8a4600e1.
- Pruebas: c0cb4beee7711efd546692465477c23a1ef5f248.
- Versión del informe 0.7.0: version increment in code commit ec3e194c360ecc23b8509f12813fe1fd8a4600e1 and assertion update 46f0a09f1af1b64559df3dcfab110c6303b45b23.
- Paquete 0.12.81: 266ae9a91d6094d45f425f117546e10dfbd315c4.

**Validación:** no se afirma build, typecheck ni suite aprobados. Debe verificarse la CI del HEAD exacto.
