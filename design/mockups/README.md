# Mockups de rediseño visual

Estos archivos son mockups estáticos para revisar la dirección visual antes de tocar el código de la aplicación. La intención es una estética de finanzas personales premium: sobria, calma y fácil de leer.

## Archivos

| Archivo               | Uso                                          |
| --------------------- | -------------------------------------------- |
| `login-dark.svg`      | Pantalla de inicio de sesión en modo oscuro. |
| `dashboard-dark.svg`  | Dashboard principal en modo oscuro.          |
| `dashboard-light.svg` | Dashboard principal en modo claro.           |

## Paleta propuesta

| Rol              | Color                | Uso recomendado                         |
| ---------------- | -------------------- | --------------------------------------- |
| Fondo oscuro     | `#0f172a`, `#111827` | Superficies principales en dark mode.   |
| Superficie       | `#ffffff`, `#111827` | Tarjetas, formularios y paneles.        |
| Texto principal  | `#0f172a`, `#f8fafc` | Titulares y datos financieros clave.    |
| Texto secundario | `#64748b`, `#94a3b8` | Ayudas, subtítulos y navegación.        |
| Acento principal | `#4f46e5`, `#2563eb` | Botones, selección activa y gráficos.   |
| Riesgo           | `#d97706`, `#f59e0b` | Alertas de presupuesto o gasto elevado. |
| Éxito            | `#059669`, `#10b981` | Progreso, ahorro y estados positivos.   |

## Cómo abrir en OpenPencil

1. Abrí OpenPencil.
2. Usá **File → Open** o arrastrá el archivo SVG al lienzo.
3. Si OpenPencil no agrupa bien los elementos, importá el SVG como imagen de referencia y recreá encima los componentes principales.

## Recomendación para implementación futura

Cuando esta dirección visual esté aprobada, convertí las pantallas en componentes pequeños y legibles: tarjetas, navegación, métricas, alertas y formulario de login. Evitá componentes grandes; apuntá a piezas de menos de 200 líneas.
