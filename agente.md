# Guía para trabajar en el backend y el frontend

Consulta las reglas comunes y el registro de cambios en [RULES.md](RULES.md). Las especificaciones funcionales están en [mp-front/RULES.md](mp-front/RULES.md) y [mp-back/RULES.md](mp-back/RULES.md). Antes de editar, sigue el flujo desde el punto de entrada hasta la persistencia o la interfaz. Usa los manifiestos, los lockfiles y el código ejecutado para verificar el estado actual.

## Mantenimiento de especificaciones

Cada vez que agregues, modifiques, traslades o elimines una especificación, actualiza el archivo de la aplicación afectada y el `RULES.md` de la raíz en el mismo cambio. Registra en el archivo raíz qué cambió y enlaza las especificaciones afectadas. Si cambia un requisito común, actualiza también su regla en la raíz. Si el cambio afecta el contrato API o un flujo de ambos lados, actualiza y contrasta los dos archivos de paquete.

## Skills de `.github`

| Skill | Cómo aplicarla |
| --- | --- |
| [express-backend](.github/skills/express-backend/SKILL.md) | Organiza la API con `express.Router()`, valida entradas, aplica los permisos antes de acceder al recurso y centraliza los errores. |
| [react-tailwind-redux](.github/skills/react-tailwind-redux/SKILL.md) | Organiza el frontend por funcionalidades. Usa Actions de React 19 para envíos de formularios, Redux Toolkit para datos compartidos y utilidades Tailwind explícitas. |
| [code-localization](.github/skills/code-localization/SKILL.md) | Escribe en inglés los comentarios técnicos y logs del código nuevo o editado. Añade JSDoc en inglés a cada ruta de Express o componente de React nuevo, con parámetros y retorno. Conserva el idioma de los textos de interfaz y el contrato de los mensajes de API. |

## Estado del repositorio y prioridades

| Orden | Hallazgo | Mejora propuesta |
| --- | --- | --- |
| 1 | `mp-back` arranca en `src/server.js` y escucha en `3000` por defecto. `src/app.js` monta `/cycles` y rutas de prototipo. El cliente y `.env.example` apuntan a `5000/api/v1`. | Alinear puerto, URL y prefijos de forma coordinada. Montar cada router en su recurso y actualizar `mp-back/api.http` y los ejemplos de entorno junto con el cambio. |
| 2 | Los routers `*.routes.js`, los guards y los modelos SQL y MongoDB son marcadores. El backend de ciclos usa datos en memoria y `getAllCycles` y `getCycle` descartan el resultado de `filter` y `find`. | Completar primero los flujos de identidad, aprobación y aislamiento. Incorporar pruebas de lista y detalle por grupo y verificar que cada respuesta devuelve el recurso solicitado. |
| 3 | `AuthContext` arranca con una sesión simulada, `authSlice` también declara estado de sesión y Axios lee el token desde `localStorage`. El acceso con Google y el onboarding aún no completan el flujo con la API. | Centralizar la sesión del cliente en `AuthContext`, integrar Google y sincronizar navbar, guards, Axios y limpieza de datos de Redux al cerrar sesión. Mostrar la pantalla de espera cuando el servidor confirme `PENDING_APPROVAL`. |
| 4 | Redux comparte un estado de carga para lista y detalle de programas. Las listas no se identifican por ciclo. El editor sincroniza actividades con Redux por debounce, y la página de detalle carece de guardado HTTP. | Identificar las consultas por grupo y recurso, y conectar el guardado explícito al `PUT` después de consolidar el borrador pendiente. |
| 5 | `mp-back` tiene archivos de prueba sin casos ejecutables. Ninguno de los dos paquetes declara un script `test`. | Habilitar las herramientas de `RULES.md` como parte del primer cambio aplicativo que necesite sus pruebas. Ejecutar lint y build del frontend al tocar su código. |

## Backend · `mp-back`

- Mantén `src/server.js` como entrada de los scripts actuales y `src/app.js` como aplicación importable para Supertest. Organiza las rutas y la cadena de middleware en `src/routes`, HTTP en `src/controllers`, reglas reutilizables en `src/services` y persistencia en `src/models`.
- Usa `/api/v1` para los recursos protegidos `users`, `cycles` y `schedules` y `/auth/google` para el acceso público con Google. Al modificar una ruta, comprueba método, prefijo, parámetros, cuerpo, respuesta y errores desde el cliente que la consume. Mantén compatibilidad con los consumidores vigentes durante los cambios de contrato. [Contrato de API](mp-back/RULES.md#http-contract)
- Para ciclos y programas aplica `requireAuth`, verifica `APPROVED` y acota el recurso al `scoutGroupNumber` de `req.user`. Exige además el rol o permiso de escritura que corresponda. La aprobación de educadores compete al `GROUP_LEADER` de su grupo. En programas valida también que el ciclo padre pertenezca al mismo grupo. Aplica el alcance en la consulta y en la escritura.
- Usa PostgreSQL para usuarios, roles y grupos y MongoDB para ciclos y programas con actividades embebidas. Vincula los documentos con `scoutGroupNumber` y `cycleId`, y conserva `createdByUserId` en los ciclos para verificar la autoría. Resuelve la identidad y los permisos en SQL y aplica ese alcance al consultar MongoDB. Si se modifica un número de grupo oficial, planifica cómo mantener la correspondencia con los documentos existentes.
- Valida `req.params`, `req.query` y `req.body` antes de consultar o escribir. En `GET` usa parámetros de ruta o query. Limita tipos, tamaños y campos admitidos. Conserva Helmet y configura los límites de carga, los orígenes CORS y el rate limit de acuerdo con el entorno y las rutas.
- En Express 5, deja que los rechazos de promesas retornadas lleguen al middleware de errores. Usa `try/catch` y `next(error)` cuando haya recuperación, traducción de errores o integración con callbacks. Usa los códigos del contrato de API y mantén los detalles internos fuera de las respuestas. Excluye credenciales y tokens de los logs. [Contrato de API](mp-back/RULES.md#http-contract)

## Frontend · `mp-front`

- Trabaja por funcionalidad en `src/features/{auth,cycles,schedules,sandbox}`. Mantén las rutas en `src/App.jsx`, la infraestructura compartida en `src/core` y los componentes reutilizables en `src/components`. Reutiliza `axiosClient` en el tráfico de API y define `VITE_API_URL` con la URL y el prefijo efectivos. Trata las variables `VITE_*` como públicas.
- Conserva `/schedule` como sandbox público. Mantén el estado y la exportación en el navegador, sin llamadas a la API. Para `/cycles` y sus rutas hijas, distingue sesión ausente, onboarding, espera de aprobación, rechazo y acceso aprobado. El servidor aplica los permisos y el alcance de cada petición. [Navegación](mp-front/RULES.md#session-and-navigation)
- Usa componentes funcionales de flecha. Para envíos locales, aplica `useActionState` y lee el estado pendiente con `useFormStatus` en un componente descendiente del `<form>`. Usa `use(AuthContext)` al incorporar consumidores de sesión en React 19. Usa `useAppDispatch` y `useAppSelector` para Redux, incluidas las lecturas de datos compartidos y derivados.
- Usa `createSlice` y `createAsyncThunk` para ciclos y programas. Carga desde la página o el layout que comparte los datos. Distingue una respuesta vacía válida de una consulta pendiente o sin ejecutar. Usa `condition` para deduplicar peticiones y comprueba la clave de la consulta o el `requestId` antes de aplicar una respuesta. Usa `createSelector` para derivaciones que se beneficien de memoización. Invalida los datos asociados al salir o cambiar de sesión o grupo.
- Mantén el borrador de la actividad en estado local. Sincronízalo con el programa al perder el foco o tras 1000 ms de inactividad y consolida el último borrador al pulsar Guardar. Persiste con `PUT /schedules/:id` bajo `/api/v1`. Conserva el borrador si falla el guardado. En mutaciones optimistas, identifica el cambio para poder revertirlo sin perder ediciones posteriores.
- Usa Tailwind 4 mediante su plugin de Vite y `@import "tailwindcss"`. Escribe clases completas, usa mapas explícitos para variantes y diseña primero para móvil. Reserva `src/index.css` para la entrada de Tailwind y los estilos globales necesarios. En la exportación, representa las entradas del usuario como texto al construir el documento de impresión.

## Verificación de cambios

- Ejecuta `npm ci` en el paquete que vas a comprobar. En `mp-back`, usa `npm run dev` o `npm start` para el arranque. En `mp-front`, usa `npm run dev`, `npm run lint` y `npm run build`. Node 24 satisface los requisitos de Vite y ESLint de los lockfiles revisados.
- Para cada archivo nuevo de aplicación, añade su prueba vecina según `RULES.md`. Usa Jest y Supertest en backend para contrato HTTP, validación, autenticación, aprobación y aislamiento. Usa Vitest y React Testing Library en frontend para las interacciones modificadas, como guardar el último borrador o mostrar el estado correcto de sesión. Usa datos mínimos y una prueba de humo si el montaje completo exige bases de datos externas.
- Mantén la complejidad ciclomática de cada método nuevo o modificado en 15 como máximo. Verifica con la regla aplicable de Sonar si está disponible. Si falta el resultado, registra la comprobación local que pudiste realizar y comunica la limitación.
- Comunica el trabajo en español. Escribe en inglés los mensajes de commit y las descripciones y comentarios de PR. Sugiere un mensaje de commit si entregas cambios sin commit. Si creas uno, informa su hash y resume por separado cada archivo incluido.

## Referencias técnicas

- [Manejo de errores en Express](https://expressjs.com/en/guide/error-handling.html)
- [React `useActionState`](https://react.dev/reference/react/useActionState) y [React DOM `useFormStatus`](https://react.dev/reference/react-dom/hooks/useFormStatus)
- [Redux Toolkit `createAsyncThunk`](https://redux-toolkit.js.org/api/createAsyncThunk)
- [Detección de clases en Tailwind CSS](https://tailwindcss.com/docs/detecting-classes-in-source-files) y [variables de entorno de Vite](https://vite.dev/guide/env-and-mode)
