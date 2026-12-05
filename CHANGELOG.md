# Registro de cambios

Todas las versiones de **Updaboxd**. El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/)
y la numeración, [SemVer](https://semver.org/lang/es/).

Este archivo es la única fuente: la web genera desde aquí su página de cambios y el canal Atom.

## [Pendiente]

- Autoguardado de borradores de reseñas.
- Filtro del feed de actividad para ocultar «añadido a la watchlist» y las reseñas de una línea.
- Buscador de listas con carpetas y orden alfabético que se quede guardado.
- Limpieza de etiquetas duplicadas y etiquetado en bloque.
- Etiquetas rápidas al registrar una película.
- Botón «Añadir a la watchlist» en las novedades.
- Filmografía completa de una persona dentro de Following.
- Aviso cuando una película anunciada recibe fecha de estreno en tu país.

## [0.4.1] - 2026-12-05

Una corrección en el Diario.

### Corregido

- El aviso que sale cuando no se detecta tu usuario ya no enlaza a una pestaña de Ajustes que no existe.

## [0.4.0] - 2026-12-05

La extensión estrena nombre: Updaboxd.

### Cambiado

- Nuevo nombre en la extensión, el paquete de descarga y la web.
- La vista se abre ahora en `letterboxd.com/#updaboxd`.

## [0.3.0] - 2026-12-05

Mapa del año clicable, estrenos de un día como hoy y adiós a la pestaña de ajustes.

### Añadido

- Sección «Estrenadas un día como hoy», con las cuatro películas más conocidas según Wikidata.
- «Tal día como hoy» enseña cuatro años y deja ver el resto.
- El mapa del año se puede pulsar para saltar a ese día en el calendario.
- Icono nuevo.

### Cambiado

- El enlace «Following» del menú es ahora un clon de un elemento nativo.
- El país de los estrenos se elige en el propio título de la sección; la pestaña de ajustes desaparece.
- Menos peticiones, cachés más largas, limpieza de caché y observadores acotados.
- Un permiso menos: ya no se pide `tabs`.

### Corregido

- La foto de perfil de las personas seguidas se obtiene de forma más fiable.

## [0.2.1] - 2026-12

### Cambiado

- El mapa del año ocupa todo el ancho.
- El calendario se abre en el mes anterior si el actual está vacío.

### Corregido

- La vista de Updaboxd se monta dentro del contenido de la página y ya no queda sobre el gris del pie.
- Desaparecen los falsos avisos de «no pude leer el diario».

## [0.2.0] - 2026-12

Rediseño completo para que la extensión parezca parte de Letterboxd.

### Cambiado

- Nueva interfaz con la paleta, las cabeceras y los pósters de Letterboxd.

### Corregido

- El enlace del menú se insertaba mal porque el buscador no era hijo directo.
- El diario se lee también cuando las fechas no terminan en barra.
- El usuario conectado se detecta desde el menú de la cuenta.
- La vista de Updaboxd sobrevive cuando la portada se vuelve a pintar.

## [0.1.0] - 2026-12

Primera versión.

### Añadido

- Seguir a personas, con novedades y próximos estrenos.
- «Tal día como hoy», calendario mensual y mapa del año.
- Pantalla de ajustes.
