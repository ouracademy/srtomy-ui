# Glosario

Los términos del dominio de Sr. Tommy tal como los usa este repo. Cómo funciona cada uno en la UI está en [docs/architecture.md](docs/architecture.md); aquí solo qué significa.

## La iglesia y sus lugares

- **Iglesia**: la raíz del árbol (`CHURCH`). Nace con el alta de iglesia, junto con su primera sede y sus cargos.
- **Sede** (`LOCATION`): cuelga de la iglesia.
- **Grupo** (`GROUP`) y **ministerio** (`MINISTRY`): cuelgan de la iglesia o de una sede.
- **Nodo**: cualquiera de los cuatro (iglesia, sede, grupo o ministerio). Forman un árbol (`parentId`), y lo que vale en un nodo vale en todo lo que cuelga de él.
- **Directorio**: la información básica y el equipo de cada nodo de la iglesia. Siempre visible para la iglesia.
- **Visibilidad** (`memberVisibility`): quién ve la lista de personas de un nodo (cualquiera con el enlace, toda la iglesia, solo los miembros, solo líderes).

## Personas

- **Persona**: alguien registrado en la iglesia. Hay una sola por iglesia; lo que cambia es en qué nodos está y con qué estado. Se dice «Personas», no «Miembros».
- **Estado** (`memberState`): cuánto participa la persona en un nodo: **Visitante** (`VISITOR`), **Asistente** (`MEMBERSHIP_IN_PROGRESS`, membresía en proceso) o **Miembro** (`MEMBER`). Quien tiene un cargo es miembro.
- **Usuario** o **cuenta**: quien entra con Auth0. Se vincula a una persona de la iglesia; una persona puede no tener cuenta («sin cuenta»).
- **Eliminar una persona**: es un _soft delete_; sus membresías y cargos se cierran y quedan como historial, y se puede reactivar.

## Accesos

- **Cargo**: un puesto en la iglesia (Pastor, Diácono, Tesorera…). Da una lista de permisos en el nodo donde se tiene y en lo que cuelga de él. Liderar es tener un cargo: no hay marca de líder. El **equipo** de un nodo es quien tiene un cargo en él.
- **Permiso**: una acción que se puede hacer (`members.write`, `events.read`…). La UI los muestra en español, agrupados por módulo.
- **Rol**: un grupo de permisos que la API guarda dentro de un cargo. La UI no los muestra.
- **Propietario**: un acceso a la iglesia que no viene de un cargo: se agrega aparte, por correo, y solo en la iglesia.
- **Invitación**: un correo con un enlace para que alguien entre a la iglesia; se acepta iniciando sesión con ese mismo correo.

## Eventos

- **Evento**: algo que pasa en un nodo, en una fecha. Puede ser de una **serie** (se repite) y cada repetición es una **ocurrencia**.
- **Curso**: un evento marcado como curso (`isACourse`). No se puede pasar de evento a curso ni al revés.
- **Compartir**: dar a ver o editar un evento a personas por correo (Lector o Editor), a la iglesia o a cualquiera con el enlace.
- **Inscripción**: anotarse en un evento, con cupos y precio, o con **tickets** si hay más de un tipo. Es aparte del compartir y de la asistencia; se puede cancelar sin cuenta.
- **Asistencia**: quién vino a un evento: la lista de personas con su estado, más un contador de **invitados** que no dieron su nombre. Se toma también con el QR del evento o leyendo el del ticket.
- **Mi espacio** (`/portal/me`): lo propio de cada usuario: sus eventos, sus grupos, lo compartido con él y sus invitaciones.
