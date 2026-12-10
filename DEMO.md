# Guía de la demo DIPAG

Guía para quien presenta la demo. Los nombres de menús y botones son los que aparecen en la aplicación.

## 1. Cómo arrancar

- Requisitos: Docker en marcha, Node y npm, y `back-end/.env` completo (variables DB_* y `DEMO_PASSWORD` de 8 caracteres o más).
- Desde la raíz del proyecto:

  ```
  ./scripts/demo.sh
  ```

- El script levanta MySQL (contenedor `dipag-mysql-dev`; lo crea si no existe), compila el back-end, agrega los datos de demostración y arranca API y front.
- Abrir **http://localhost:5180**. Para otro puerto: `PUERTO=5190 ./scripts/demo.sh`.
- Ctrl+C detiene el front y la API.
- Los datos de demo se agregan sin borrar nada. Si ya existen folios de hoy, no se duplican.

## 2. Usuarios

El administrador entra con usuario y contraseña. Técnico y supervisor entran por IP, sin contraseña.

| Rol | Cómo entra | Datos |
|---|---|---|
| Administrador | Opción **Administrador** | Usuario `admin` y la contraseña `DEMO_PASSWORD` de `back-end/.env` |
| Técnico | Opción **Técnico / Supervisor** | `Tecnico Demo` / `T-001` (también `Laura Méndez` / `T-002`, `Carlos Rojas` / `T-003`) |
| Supervisor | Opción **Técnico / Supervisor** | `Supervisor Demo` / `S-001` |

- La primera vez se pulsa **Registrar este equipo**; después, al abrir la app, entra directo y saluda.
- Un equipo (IP) pertenece a un solo usuario. Para mostrar otro desde la misma computadora, el administrador usa **Usuarios y permisos > Liberar equipo**.
- Tras **Cerrar sesión**, la pestaña no entra sola: muestra el saludo y el botón **Entrar**.
- **Panel general:** solo lo ven administrador y supervisor (pastel por centro y últimos folios del día de todos). El técnico no lo tiene: entra a **Mi trabajo**, con solo sus folios (por terminar, finalizados y capturados hoy, y cuáles quedaron fuera de zona). En **Usuarios y permisos** la casilla Panel no se ofrece a técnicos.
- Para desactivar el acceso por IP y volver a las contraseñas: `ACCESO_POR_IP=0 ./scripts/demo.sh`.

## 3. Guion de 10 minutos

Preparar dos pestañas: una con el técnico y otra con el administrador (cada pestaña tiene su propia sesión). Cuando el equipo ya está registrado, una pestaña nueva entra sola como ese usuario: en la del administrador, pulsar **Cerrar sesión** y elegir la opción **Administrador**.

**0:00 a 1:00 · Introducción.** Mostrar el menú lateral "DIPAG · Seguimiento". Explicar que el técnico captura el folio y el administrador revisa el seguimiento.

**1:00 a 4:00 · Técnico (Tecnico Demo, T-001).** Antes de empezar, si el equipo está ligado a otro usuario, libéralo desde el administrador.
1. En **Técnico / Supervisor**, registrar el equipo con `Tecnico Demo` y `T-001`. Al entrar aparece **Mi trabajo**: mostrar la lista "Por terminar" (del más antiguo al más reciente), las cifras y la marca de zona; un clic en una fila abre el folio.
2. Pulsar **Capturar folio** (o ir a **Captura** en el menú). En "1 · Cadena de texto", pulsar **Cargar ejemplo**.
3. Pulsar **Extraer datos**. Revisar "2 · Datos extraídos" y elegir la **Empresa** en el desplegable.
4. En "3 · Campo de memoria", escribir el **Tipo de problema** (sugerencias: Sin servicio, Intermitencia, Cambio de equipo, Instalación), marcar una casilla y, si se quiere, la casilla "Se usó la app de geolocalización".
5. Pulsar **Guardar folio**. La aplicación regresa a **Folios** (el título de la pantalla es "Mis folios"); el folio nuevo también aparece en **Mi trabajo**.
6. Explicar que la ubicación del técnico del ejemplo está a unos 1 km del domicilio, así que sale fuera de zona. El ejemplo usa el nombre y expediente del técnico que inició sesión.
7. Abrir un folio con clic en la fila. Como dueño puede cambiar el **Estado** (En proceso, Finalizado, No terminado).

**4:00 a 6:00 · Administrador (admin).**
1. En una pestaña nueva, pulsar **Cerrar sesión**, elegir la opción **Administrador** e iniciar sesión. Abrir **Panel**.
2. Mostrar el pastel "Folios por centro de trabajo" (Centro Tlaxcala, Centro Apizaco, Centro Huamantla) y la tabla "Últimos 10 folios del día". Pulsar **Actualizar** si hace falta.
3. Hacer clic en un sector del pastel o en un centro de la lista. Se abre **Reportes** en el periodo "Todo".

**6:00 a 8:00 · Reportes por niveles.** En **Reportes**, con la pestaña **Por niveles** y el selector Periodo (Hoy / Todo):
1. Nivel 1, "Folios por centro de trabajo": clic en la fila del centro.
2. Nivel 2, "Reporte por compañía": clic en la empresa (Empresa de prueba, EMP-001).
3. Nivel 3, "Reporte por técnico": la columna Calificador muestra "Técnico fuera de zona" en rojo o un estado en verde. Clic en Tecnico Demo.
4. Nivel 4, "Folios del técnico": columnas Zona, Geo cliente, Geo terminal y distancias. El folio D<AAAAMMDD>-04 de los datos de demo sale fuera de zona.
5. Volver con las migas de pan ("Centros de trabajo › …").

**8:00 a 9:00 · Reporte general.** Pestaña **General**:
- Elegir columnas con los chips (Expediente, Técnico, Folio, Empresa, etc.).
- Botones **Copiar** (pegar en Excel o en un correo), **CSV**, **Excel** e **Imprimir / PDF**.

**9:00 a 9:30 · Configuración.**
- **Últimos X folios**: cambiar el número (1 a 100) y pulsar **Guardar**. Afecta la tabla del Panel.
- **Radio de zona (metros)**: valor de demo 200. Pulsar **Guardar**. Explica cuándo un técnico queda fuera de zona.
- **Casillas del campo de memoria**: escribir en "Nueva casilla…", pulsar **Agregar** y usar **Ocultar** / **Mostrar** en la tabla.

**9:30 a 10:00 · Usuarios y empresas.**
- **Usuarios y permisos**: **Nuevo usuario** o **Editar** abren el formulario con los chips de permisos (Panel, Folios, Captura, Reporte general, Reportes por niveles) y la casilla "Acceso habilitado". Si aparece un usuario bloqueado, usar **Desbloquear**.
- **Empresas**: **Nueva empresa** o **Editar**.

## 4. Respaldo

- `./scripts/respaldo.sh` genera `respaldos/dipag-AAAAMMDD-HHMMSS.sql.gz` en la raíz del proyecto. Es un volcado de MySQL comprimido y verificado. Requiere que el contenedor `dipag-mysql-dev` esté corriendo (`./scripts/demo.sh` lo levanta).
- Para subirlo también a la nube: `RCLONE_DEST=remoto:carpeta ./scripts/respaldo.sh`. Requiere rclone configurado (ver pendientes).

## 5. Pendiente, no mostrar como terminado

- **Acceso por IP**: es identificación por equipo, no autenticación fuerte. Quien use ese equipo entra como su dueño, y con IP dinámicas puede cambiar de dueño. En WSL o detrás de otro proxy varios equipos pueden verse con la misma IP.
- **Subida a la nube**: sin configurar. Requiere instalar y configurar rclone y definir `RCLONE_DEST`. Sin eso, el respaldo queda solo en local.
- **Regla del calificador**: "fuera de zona" usa 200 m por distancia. Falta confirmarla con el cliente.
- **Formato de la cadena de texto**: el formato real no se ha validado con el cliente. El texto de "Cargar ejemplo" es una simulación.
- **Despliegue en intranet**: no hay despliegue de producción. `EXPONER=1` solo abre la demo en la red local para pruebas.
