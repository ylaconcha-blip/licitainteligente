# LicitaInteligente beta: versión estática para hosting compartido

Esta versión son solo archivos (HTML, JavaScript y CSS). No necesita PHP, MySQL ni Node:
funciona en cualquier hosting (LEMP, LAMP, cPanel) y en una carpeta o subcarpeta.

## Instalación

1. Descomprime el zip.
2. Sube **el contenido** de la carpeta `licitainteligente-web` al hosting por FTP o por el
   administrador de archivos. Puede ir en la raíz del dominio o en una subcarpeta
   (por ejemplo `public_html/licita/`).
3. Abre la dirección en el navegador (`https://tu-dominio/licita/`).

Usa **HTTPS**: el ticket de Mercado Público viaja desde el navegador.

## Qué incluye

- **Top Licitaciones:** barrido de licitaciones con afinidad por empresa (keywords, exclusiones, códigos ONU).
- **Compra Ágil:** abiertas, historial y competidores.
- **Mis empresas:** perfiles de búsqueda.
- **Guardadas:** licitaciones y Compras Ágiles para revisar después, con semáforo de cierre.

## Qué no incluye (necesita el servidor de LicitaInteligente)

- Historial de órdenes de compra (base de datos de 12 meses).
- Ficha de bases con IA.
- Sugerencia de keywords con IA.

## Datos y credenciales

- Cada tester ingresa **su ticket de Mercado Público** en la barra de arriba (sin ticket, la app muestra datos de demostración).
- Empresas y Guardadas se guardan **en el navegador** de cada persona: no se comparten y se pierden si se borran los datos del navegador.
- No hay ninguna clave dentro de estos archivos.
- Compra Ágil usa el proxy de Netlify de LicitaInteligente.

## Actualizar

Borra los archivos anteriores de la carpeta y sube los nuevos. Los datos de los testers
(empresas, guardadas) no se pierden: viven en su navegador.
