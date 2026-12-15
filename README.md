# Apertura Gravity

Plataforma web para seguir el protocolo de apertura de boulders **por zona** en la sala de boulder de Gravity (Mall Sport), con el gimnasio cerrado durante la apertura.

## Qué hace

- **Panel de zonas** (`/`): las 8 zonas de la apertura con su estado, avance, abridor y boulders por color. Muestra los pendientes del jefe de abridores y la mezcla de colores de todo el gimnasio.
- **Tarjeta de zona** (`/zona/1` … `/zona/8`): la tarjeta digital que sigue cada abridor:
  1. Preparar la zona (checklist)
  2. Mientras instalas (reglas)
  3. Boulders de la zona: color, altura con control automático del techo del color, checks del abridor, **revisión cruzada** por otro abridor y OK del jefe cuando se necesita
  4. Cierre de la zona
  5. Reportes de daños y riesgos
  6. Aprobación del jefe: solo con todo lo anterior completo
- **Reparto por zona** (en el panel): tabla de color y nivel (− y +) por zona. Al crear la apertura se elige la modalidad (Liga 64 o Boulder Beats 80 boulders) y la app reparte una mezcla base alternando niveles entre zonas. El jefe cambia cualquier número de la tabla o define la mezcla y vuelve a repartir. Cada abridor ve en su tarjeta lo que le toca abrir.
- **Chapas QR** (`/chapas`): una etiqueta por boulder con su código (por ejemplo Z3-05) y un QR. El escalador lo escanea y vota si le pareció fácil, justo o difícil para su color, sin cuenta. Los votos se ven en la tarjeta de la zona, en el panel y en el CSV.
- **Equipo** (`/equipo`): lo que abrió y revisó cada abridor y cómo lo votaron los escaladores. El jefe carga aquí la lista de abridores.
- **Fotos**: cada boulder puede llevar una foto, que se comprime en el teléfono antes de subirla.
- **Historial**: cada zona guarda quién hizo qué y a qué hora.
- **Registro en CSV**: botón «Descargar registro» en el panel, para Excel o Google Sheets.
- **Sin señal**: los cambios quedan guardados en el teléfono y se envían solos cuando vuelve la conexión.
- **Guía de criterios** (`/guia`): colores, grados V, alturas, caídas, Liga y Boulder Beats, colores que no van juntos.
- **Tarjetas imprimibles** (`/imprimir`): una tarjeta A4 doble faz por zona, de respaldo en papel.

Todo se guarda online y se actualiza solo cada pocos segundos, así el jefe ve el avance de todas las zonas en vivo.

### Reglas que la app hace cumplir
- Un boulder no queda **Aprobado** si el revisor es la misma persona que lo abrió.
- Si la altura supera el máximo del color, el boulder queda **Bloqueado** (verde 3 m; amarillo, azul y rojo 3,5 m).
- Morado, negro y rosado sobre 4 m, o cualquier posición expuesta sobre 3 m, necesitan el **OK del jefe**.
- Si se cambia el color, la altura o la exposición de un boulder ya revisado, la revisión se reinicia.
- Si se cambia algo en una zona ya aprobada, la zona vuelve a quedar pendiente.
- Solo el jefe crea aperturas, aprueba zonas y marca reportes como resueltos.
- El revisor siempre es la persona con la sesión abierta («Reviso yo»): nadie puede firmar por otro. Solo el revisor marca la revisión.
- Solo quien abrió el boulder, el abridor de la zona o el jefe pueden borrarlo.
- Después de 5 PIN incorrectos, se bloquea 10 minutos.
- Si el jefe carga la lista del equipo, los abridores solo entran con un nombre de esa lista.
- Cada apertura nueva rota el reparto entre zonas.

### Consumo de la base de datos
Los teléfonos preguntan cada 10 segundos si hubo cambios (1 operación) y solo vuelven a leer todo cuando algo cambió. Con la pantalla bloqueada o en otra pestaña no consultan nada. Así una apertura completa cabe holgada en el plan gratis de Upstash.

## Acceso
Se entra con nombre y PIN. Hay dos PIN: uno para abridores y otro para el jefe de abridores. El nombre que escribe cada uno es el que queda en los registros.

## Cambiar textos, zonas o colores
Todo el contenido del protocolo está en **`lib/protocolo.ts`**: reglas, checklists, colores y sus niveles, alturas, nombres de las zonas, metas por modalidad y mezcla base. Al cambiarlo, se actualizan la app y las tarjetas imprimibles.

## Publicar en Vercel (una vez)

1. **Sube el proyecto a GitHub** (repositorio privado).
2. En [vercel.com](https://vercel.com) → **Add New → Project** → importa el repositorio. Vercel detecta Next.js solo.
3. Antes de desplegar, en **Environment Variables** agrega:
   - `ABRIDOR_PIN`: PIN compartido de abridores (opcional; deja de valer apenas creas el primer usuario de apertura en «Usuarios»)
   - `JEFE_PIN`: el PIN del jefe de abridores
   - `AUTH_SECRET`: un texto largo al azar (por ejemplo, lo que entrega `openssl rand -hex 32`)
4. **Deploy**.
5. Conecta la base de datos: en el proyecto de Vercel → **Storage** → **Upstash for Redis** (Marketplace, plan gratis) → crear y conectar al proyecto. Esto agrega solas las variables `KV_REST_API_URL` y `KV_REST_API_TOKEN`.
6. **Redeploy** (Deployments → ⋯ → Redeploy) para que tome la base de datos.
7. Entra con el PIN del jefe y crea la primera apertura con **Nueva apertura**. Comparte el link y el PIN de abridores.

Cada vez que se haga un cambio en GitHub, Vercel publica la nueva versión solo.

## Probar en tu computador

```bash
npm install
npm run dev
```

Abre http://localhost:3000. Sin variables de entorno, los PIN de prueba son `1234` (abridor) y `9999` (jefe) y los datos se guardan en `.data/db.json`.
