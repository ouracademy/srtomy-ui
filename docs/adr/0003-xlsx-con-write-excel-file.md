# 0003. Los .xlsx se escriben con write-excel-file

- **Estado**: Aceptada (2026-12-14; cambiada el 2026-12-15: los avisos de `minimatch` se corrigen con una versión nueva, ya no se ignoran). Ticket: ouracademy/srtomy-ui#244. Investigación: los comentarios de `choose-dependency` en ese issue.

## Contexto

«Exportar a Excel» (#244) necesita escribir en el navegador un `.xlsx` de una hoja con texto: un encabezado y filas. No lee archivos, ni da formato, fórmulas o varias hojas.

Una primera versión de este PR escribía el `.xlsx` a mano, sin librería. La QA encontró que un nombre con un carácter de control (por ejemplo U+0001) dejaba el archivo entero sin abrir. Las tres librerías de abajo ya resolvían ese caso.

## Opciones

Tamaños: un ejemplo mínimo de escritura para el navegador, minificado y con gzip.

- **write-excel-file** 4.1.17 (MIT, 20 KB): hecha para escribir `.xlsx` en el navegador. Trae `archiver-node` 8, que pide `minimatch` `^10.2.2`, y `pnpm audit` marca dos avisos moderados de esa versión (GHSA-g3hv-75wg-m249 y GHSA-c859-jr93-m5j4), corregidos en `minimatch` 11.0.8.
- **write-excel-file** 4.1.1 (junio de 2026): sin avisos, pero sin los arreglos de las versiones 4.1.2 a 4.1.17, entre ellos texto igual a `"constructor"` o `"toString"` (4.1.2), el filtro de caracteres que XML no admite (4.1.4) y el texto con la forma `_xHHHH_` (4.1.10).
- **exceljs** 4.4.0 (MIT, 263 KB): más funciones, la última versión estable es de 2023, y tiene avisos en `unzipper`, `uuid` y `glob`, de lectura o de Node.
- **xlsx** (SheetJS): la versión de npm (0.18.5, 92 KB) tiene dos avisos altos al leer archivos; las versiones corregidas solo se publican en el CDN de SheetJS, fuera de npm, de `pnpm audit` y de Dependabot.
- **Escribirlo a mano** (1,3 KB): descartado, ver Motivo.

## Decisión

Usamos write-excel-file, fijada en `4.1.17` sin `^`. `app/(components)/xlsx.ts` la importa con `import()` al exportar, así que no pesa en la carga de ninguna página, y la llama con `worker: false`.

Los dos avisos de `minimatch` se corrigen, no se ignoran. No se puede actualizar el padre: write-excel-file 4.1.17 es su última versión y pide `archiver-node` 8. Por eso `pnpm.overrides` de `package.json` sube a `^11.0.8` solo el `minimatch` que piden `archiver-node` y `readdir-glob` (la única cadena por la que llega). No hay ningún aviso ignorado, y `pnpm audit --prod` falla con cualquier aviso.

## Motivo

El dueño del producto prefiere reutilizar una librería para un formato como `.xlsx` antes que mantener uno propio: el formato tiene casos raros, y el fallo de la QA fue uno que las librerías ya resolvían.

La primera versión descartó las librerías porque `pnpm audit` las marcaba, sin mirar si los avisos tocaban el uso real. Ninguno lo hacía. Aun así no se ignoran: si hay una versión corregida compatible, se fuerza esa versión, porque ignorar un aviso deja la barrera del CI con una excepción que alguien tiene que recordar quitar.

Entre las librerías, write-excel-file hace justo lo que pedimos y es la más liviana. Se fija la última versión y no la 4.1.1 porque los arreglos de 4.1.2 a 4.1.17 tocan textos que pueden venir en un nombre. Se fija sin `^` porque el mantenedor publica seguido (16 versiones en diciembre de 2026, y 4.1.2 a 4.1.7 generaban archivos dañados con una opción), así que cada subida debe pasar por un PR con sus pruebas.

Sin workers, porque una exportación son unos miles de filas como mucho y un worker necesitaría que la página permita workers `blob:`.

## Por qué el override de `minimatch` es seguro

- **Qué corrige**: GHSA-g3hv-75wg-m249 (moderado, `minimatch` < 11.0.1, negación de servicio con patrones glob) y GHSA-c859-jr93-m5j4 (moderado, `minimatch.escape()`, corregido en 11.0.8).
- **Uso**: `readdir-glob` solo crea `new Minimatch(patrón, { dot: true, ... })` y llama a `match`, que no cambian de la 10 a la 11. `archiver-node` solo lo nombra en un comentario. Se probó `readdir-glob` con un patrón y una exclusión, y `write-excel-file/node` escribiendo un archivo, con `minimatch` 11.0.12.
- **Alcance**: además, ese código no llega al navegador. `archiver-node` solo lo usa la entrada `write-excel-file/node`, y nosotros importamos `write-excel-file/browser`, cuyo paquete no incluye ni `archiver-node` ni `minimatch` (se revisó el bundle).
- **Node**: `minimatch` 11 pide Node 20 o 22+, y el proyecto usa Node 22.

## Consecuencias

- `package.json` suma `write-excel-file` y dos entradas en `pnpm.overrides`; `pnpm-lock.yaml` suma sus dependencias.
- Los overrides de `minimatch` se quitan cuando write-excel-file pida `archiver-node` 9 o más: `archiver-node` 9 ya no usa `minimatch` 10, pero write-excel-file 4.1.17, su última versión, sigue pidiendo `archiver-node` 8. Está en la deuda técnica (ítem 38). Al subir write-excel-file se corren las pruebas de `xlsx.test.ts`. Un aviso nuevo se trata igual: primero se actualiza, y si no hay versión que lo corrija se busca un override acotado.
- Si un día hace falta formato, fechas, fórmulas o varias hojas, write-excel-file ya lo tiene; para leer `.xlsx` se vuelve a pasar por `choose-dependency`.
