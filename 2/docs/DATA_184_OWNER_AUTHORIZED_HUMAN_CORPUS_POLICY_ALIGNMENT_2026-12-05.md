# DATA-184 — corrección y alineación de permisos para corpus humanos externos

**Fecha:** 5 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Política vigente:** `OWNER-AUTHORIZED-HUMAN-CORPUS-DATA30-2026-12-05`  
**Rama de trabajo:** `docs/data30-authorized-human-corpus-policy-20261205`  
**Estado:** documentación rectora actualizada en esta rama; validación CI pendiente de ejecutar sobre el PR.

## 1. Motivo de la corrección

El repositorio contenía dos instrucciones incompatibles: DATA-159 y DATA-163 registraban autorización del propietario para utilizar textos humanos externos, mientras que `PROJECT_PERMISSIONS.md`, `AGENTS.md`, los guards, varios comandos npm y un workflow habían adoptado después una prohibición general de adquisición. Esa contradicción impedía continuar los recorridos autorizados y hacía que otras fichas repitieran una regla obsoleta.

La política `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` queda supersedida. La autoridad operativa es ahora `OWNER-AUTHORIZED-HUMAN-CORPUS-DATA30-2026-12-05`.

## 2. Alcance autorizado

El propietario autoriza buscar, identificar, consultar, descargar, almacenar en staging privado y procesar textos escritos por personas reales que sean de dominio público o estén cubiertos por una licencia compatible con la operación concreta.

La autorización cubre el trabajo práctico de DATA-30 en los 30 idiomas y 97 tags, incluidas las pruebas de adquisición, UTF-8/Unicode, estructura, párrafos, diálogos, puntuación, segmentación, integridad, duplicados, calidad, diagnósticos y trazabilidad; también permite utilizar esos materiales para validar técnicamente los componentes de COMPRENSIÓN-30.

No volver a pedir autorización general para esas actividades. Si una obra concreta no tiene derechos o condiciones verificables, se retiene únicamente esa fuente y se continúa con otra candidata.

## 3. Controles que siguen siendo obligatorios

Cada recurso se revisa por separado en cuanto a obra, autoría humana, edición, traducción, transcripción/OCR, compilación, licencia, jurisdicción, términos de acceso, privacidad y atribución. El manifiesto conserva URL exacta, identificadores/revisión, idioma original, tag, fecha, finalidad, bytes, SHA-256 y transformaciones.

Los textos completos permanecen en staging privado excluido de Git, salvo permiso explícito de publicación. No se eluden autenticación, cuotas, DRM ni términos del proveedor.

## 4. Separación de corpus

- **Material humano externo autorizado:** puede alimentar las pruebas y validaciones cubiertas por sus derechos; conserva su identidad y licencia externas.
- **Originales humanos del proyecto:** continúan sujetos al intake author-owned, declaración, firmas y revisiones de DATA-178/179/180.
- **Textos asistidos por IA:** no se convierten en autoría humana por ser revisados o procesados.
- **Fixtures sintéticos:** sirven para comprobar el software, pero no son evidencia lingüística real.
- **Gold y aceptación lingüística:** necesitan revisión humana competente y evidencia independiente; una descarga o CI verde no los produce automáticamente.

El permiso DATA-30/COMPRENSIÓN-30 no concede por sí solo entrenamiento de modelos, publicación, redistribución o incorporación al producto. Esas finalidades requieren que los derechos de cada capa las permitan expresamente y que se documenten en el manifiesto correspondiente.

## 5. Cambios aplicados en la rama

- `PROJECT_PERMISSIONS.md`: nueva política rectora y sustitución expresa de la prohibición reference-only.
- `AGENTS.md`: instrucciones de trabajo para adquisición humana externa con licencia compatible.
- `README.md`, `2/README.md`, `2/INSTRUCCIONES_IA.md` y `2/INDICE_OPERATIVO.md`: alineación de instrucciones y registros; los bloqueos históricos están identificados como históricos/supersedidos.
- DATA-159: la ficha de autorización general ya existente se conserva como referencia operativa.
- DATA-163: se confirma su vigencia y se corrigen los apartados que insinuaban una prohibición general.
- DATA-178: incorpora la ruta operativa de adquisición humana externa junto al intake de originales propios.
- `2/package.json`: `prepare:human-test-workspace`, `acquire:human-test-sample`, `acquire:human-test-github-sample` y `audit:human-test-corpus` vuelven a llamar a sus implementaciones reales.
- Auditor, adquisidores y preparador DATA-163: retirados los hard-stops globales; permanecen las comprobaciones por recurso, manifiesto, ruta privada, licencia, bytes y SHA-256.
- Guards de Área 1: sus errores describen una retención por revisión pendiente de un adaptador específico, no una prohibición global. Los flujos heredados de entrenamiento siguen sujetos a revisión específica.
- Verificador npm: se añade `verify:authorized-corpus-policy`; `verify:reference-only-policy` permanece como alias de compatibilidad.
- Pruebas: se actualizan las expectativas de política para aceptar adquisición autorizada y distinguir los holds específicos de los permisos de prueba/validación.
- Workflow `.github/workflows/area2-data163-human-pd-cc0.yml`: se reactiva la adquisición revisada para ejecución explícita/push; los PR ejecutan build y pruebas sin descargar materiales.

## 6. Muestras actualmente configuradas

El workflow DATA-163 ya contiene seis identificadores de muestra configurados: tamil, español, inglés, francés, portugués e italiano. Son fuentes candidatas con manifiestos/revisiones específicos; no representan todavía cobertura de los 30 idiomas ni de los 97 tags.

La cobertura se informa únicamente después de ejecutar de nuevo la adquisición, auditar hashes y derechos, confirmar idioma/tag original y revisar los resultados. No se declara que esta corrección documental haya completado la adquisición 30/97.

## 7. Validación y evidencia

La rama incluye pruebas para:
- auditoría de manifiesto y hash;
- rutas privadas y archivos regulares;
- duplicados y límites;
- adquisición por los dos adaptadores DATA-163;
- ausencia de hard-stop general en los cuatro CLI DATA-163;
- retención de adaptadores heredados no revisados;
- política rectora y alcance permitido;
- build de Área 2 y ejecución de las pruebas en el workflow de PR.

**Estado honesto al crear esta ficha:** los cambios están comprometidos en esta rama; la ejecución CI de esta versión aún debe confirmarse. No se contabiliza ningún nuevo documento adquirido por el mero hecho de reactivar el workflow. No se afirma 30/30 o 97/97.

## 8. Próximos pasos

1. Abrir PR y ejecutar build/pruebas de Área 2 y las verificaciones de política.
2. Ejecutar DATA-163 para las muestras cuya revisión de derechos esté vigente y conservar únicamente informes agregados en CI.
3. Ampliar el catálogo de muestras hacia los 30 idiomas y revisar los 97 tags por separado; no inferir variante regional desde el idioma base.
4. Completar manifiestos para los adaptadores restantes solo después de verificar sus derechos y términos.
5. Mantener separados los contadores externos, originales propios, IA-asistidos, fixtures y gold.

## Referencias

- [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md)
- [AGENTS.md](../../AGENTS.md)
- [DATA-159 — autorización de materiales lingüísticos externos](DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md)
- [DATA-163 — corpus humano PD/CC0](DATA_163_OWNER_AUTHORIZED_PD_CC0_HUMAN_TEST_CORPUS.md)
- [DATA-178 — procedimiento DATA-30](DATA_178_DATA30_SIX_STEP_ACQUISITION_RUNBOOK.md)
- [DATA-179 — declaración de autoría humana](DATA_179_HUMAN_AUTHORSHIP_DECLARATION_INTAKE_V2.md)
- [DATA-180 — firma Ed25519 y trust store](DATA_180_ED25519_CREATOR_ATTESTATION_AND_TRUST_STORE.md)


## 9. Mandato de desarrollo práctico DATA-30 — 5 de diciembre de 2026

La corrección de permisos no constituye por sí sola la entrega de DATA-30. La directiva vinculante [DATA-185](DATA_185_PRACTICAL_DATA30_DELIVERY_MANDATE_2026-12-05.md) exige desarrollar y ejecutar: corpus original en 30 idiomas/97 variantes; adquisición ejecutable; preparación UTF-8/Unicode, estructura, párrafos, diálogos, puntuación y segmentación; calidad e integridad; trazabilidad completa; y validación real con pruebas/build/workflows que ejerciten material y procesos reales. No cuenta como avance una tanda dedicada únicamente a repetir comprobaciones sin recibir o procesar documentos.

Se añadió el comando ejecutable `acquire:human-test-batch`, que recorre los 30 recursos allowlisted de 30 idiomas base: 25 GitHub, tres Wikisource, uno Litteraturbanken y uno rumano TEI de DraCor. La existencia del comando no significa que el lote ya se haya descargado: la ejecución debe registrarse separadamente. Tras cada descarga el runner invoca la preparación DATA-30 y almacena `prepared/data30-prepared-v1.jsonl` dentro del workspace privado. El adaptador rumano conserva XML original y texto extraído con hashes separados; los dos recursos CC BY-SA conservan atribución y licencia, y `Student Hidjo` queda marcado como transcripción incompleta. Ningún tag regional queda acreditado por este lote; los materiales externos son material de prueba/validación y no corpus original propio.
