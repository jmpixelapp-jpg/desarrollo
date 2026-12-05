# DATA-192 — solicitud local de alta de clave de creador Ed25519

**Fecha:** 5 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** implementación en PR #351; CI del nuevo HEAD pendiente.

## Bloqueo operativo que aborda

El trust store `authority/creator-trust-store.json` se prepara vacío y solo acepta claves de creador con estado `active`. El firmador de declaraciones ya permite a un autor firmar un recurso local, pero no había un artefacto uniforme para que el responsable recibiera y comprobara una solicitud inicial de alta de clave.

## Implementación

Nuevo script `scripts/create-creator-key-enrollment-request.mjs` y comando:

```sh
npm --prefix 2 run create:creator-key-enrollment-request -- --creator-reference internal-creator:ref --key-id CREATOR_KEY_2026 --public-key ./creator-public.pem --private-key ./creator-private.pem --output ./creator-key-request.json
```

El script:
1. Lee una clave pública PEM Ed25519 y una clave privada local, comprobando que forman el mismo par.
2. Crea un requestId aleatorio y un challenge aleatorio de 32 bytes.
3. Vincula creatorReference, keyId, algoritmo, clave pública, huella SHA-256, challenge y timestamps.
4. Firma el payload canónico con la clave privada y comprueba localmente la firma con la clave pública.
5. Escribe un único JSON nuevo con creación exclusiva `wx` y permisos de archivo `0600`; no sobrescribe solicitudes.
6. Devuelve un estado explícito `proof-of-possession-verified-pending-owner-review`.

El autor puede verificar el archivo antes de remitirlo:

```sh
npm --prefix 2 run verify:creator-key-enrollment-request -- ./creator-key-request.json
```

Prueba específica:

```sh
npm --prefix 2 run test:creator-key-enrollment-request
```

## Separación de confianza

Esta función **no**:
- añade claves al trust store;
- cambia el estado de ninguna clave a `active`;
- autentica una identidad civil ni confirma por sí sola a qué persona pertenece `creatorReference`;
- verifica derechos, originalidad lingüística, naturalidad o competencia en un idioma;
- autoriza la recepción de documentos ni modifica G-DATA-30/G-EXTRACT-30.

La prueba Ed25519 demuestra únicamente que quien creó el artefacto tuvo acceso a la clave privada correspondiente a la clave pública incluida. El archivo y sus timestamps son autodeclarados por el solicitante; no son un sello de tiempo de una autoridad externa ni una prueba de que la misma persona envió el archivo al responsable.

El responsable debe comprobar por un canal independiente la asociación entre el creador y la referencia interna, revisar la clave pública y decidir manualmente si la inscribe en el trust store protegido. La clave permanece fuera del repositorio y del request.

## Seguridad y privacidad

- El archivo de solicitud contiene solo la clave pública, su huella, challenge, referencias internas y firma.
- La clave privada se lee localmente, nunca se copia a la solicitud, trust store o salida JSON.
- Las rutas de las claves privadas no se escriben en la solicitud ni en el reporte.
- Se rechazan symlinks, archivos no regulares, tamaños fuera de límite, pares público/privado que no coinciden, claves RSA, PEM que contenga claves privadas, solicitudes alteradas y solicitudes expiradas.
- La vigencia de siete días es una regla local autodeclarada; no sustituye la verificación independiente del responsable.
- La escritura de la solicitud no sobrescribe un archivo existente.

## Pruebas añadidas

`tests/creator-key-enrollment-request.test.mjs` valida:
- generación y verificación de una solicitud válida;
- que el trust store siga sin cambios y las banderas de identidad/autoría sigan en `false`;
- rechazo de pares de claves que no coinciden;
- manipulación de creatorReference y challenge;
- expiración y huella incorrecta;
- campos extra, clave RSA, PEM de clave privada y firma alterada;
- ausencia de sobrescritura y validación del parser CLI.

Todos los pares de claves y solicitudes de los tests se generan en memoria o en carpetas temporales de QA. No se ha inscrito ninguna clave de autor real.

## Próximos pasos

1. Validar build y suite de Área 2 y workflows de integración en CI.
2. Probar con una clave real proporcionada por un autor autorizado, sin almacenar nunca la privada.
3. Documentar la verificación independiente de la asociación del creador y la decisión manual del responsable antes de cualquier inscripción.
