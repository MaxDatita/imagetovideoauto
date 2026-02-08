# Guía: Interfaz de Carga de Imágenes

## 🎯 Nueva Funcionalidad

Ahora puedes cargar imágenes directamente desde tu navegador con **drag & drop** o selección de archivos, ver un preview en tiempo real, y generar videos automáticamente.

## 🚀 Cómo usar la interfaz

### Paso 1: Iniciar la aplicación

Ejecuta el siguiente comando para iniciar tanto la interfaz web como el servidor de uploads:

```bash
npm run dev
```

Esto inicia automáticamente:
- **Vite dev server** en http://localhost:3000 (interfaz web)
- **Upload server** en http://localhost:3001 (backend para archivos)

### Paso 2: Abrir la interfaz

Abre tu navegador en:
```
http://localhost:3000
```

Verás una interfaz moderna con un área de drag & drop.

### Paso 3: Cargar imágenes

Tienes dos opciones:

**Opción A: Arrastrar y soltar**
1. Arrastra tus imágenes desde tu computadora
2. Suéltalas en el área punteada
3. Las imágenes aparecerán en un grid de previews

**Opción B: Seleccionar archivos**
1. Haz clic en el área punteada
2. Selecciona una o más imágenes en el diálogo
3. Las imágenes aparecerán en el preview

### Paso 4: Configurar duración

1. Ajusta los "Segundos por imagen" (2-10 segundos)
2. Verás el cálculo automático de:
   - Total de imágenes
   - Duración total del video
   - Frames totales

### Paso 5: Generar video

1. Haz clic en "🎬 Generar Video"
2. Las imágenes se suben al servidor (verás "⏳ Subiendo imágenes...")
3. Se generan las animaciones aleatorias
4. Aparece el preview del video con Remotion Player

### Paso 6: Ver preview

- El video se reproduce automáticamente en el player
- Puedes pausar, retroceder, avanzar
- Verás las animaciones aplicadas a cada imagen
- El player tiene controles nativos

### Paso 7: Exportar

Haz clic en "📥 Cómo Exportar" para ver las instrucciones de renderizado.

## 🎨 Características de la interfaz

### Área de Drag & Drop
- **Hover effect**: El área se ilumina cuando arrastras sobre ella
- **Multi-selección**: Puedes arrastrar múltiples imágenes a la vez
- **Validación**: Solo acepta archivos de imagen
- **Límite de tamaño**: 50MB por imagen

### Grid de Previews
- **Thumbnails**: Miniaturas de tus imágenes
- **Botón X**: Elimina imágenes individuales
- **Contador**: Muestra número de cada imagen
- **Grid responsivo**: Se adapta al tamaño de la pantalla

### Configuración
- **Duración ajustable**: 2-10 segundos por imagen
- **Cálculos en tiempo real**: Duración total y frames
- **Validación**: No permite generar sin imágenes

### Player de Preview
- **Controles nativos**: Play, pause, seek
- **Loop automático**: El video se repite
- **Responsive**: Se adapta a la pantalla
- **Alta calidad**: Preview a 1080x1920

## 🛠️ Comandos disponibles

### Iniciar la interfaz web
```bash
npm run dev
```
Inicia Vite (puerto 3000) + servidor de uploads (puerto 3001)

### Solo la interfaz web
```bash
npm run dev:vite
```
Solo Vite en puerto 3000

### Solo el servidor de uploads
```bash
npm run dev:server
```
Solo el backend en puerto 3001

### Remotion Studio (alternativa)
```bash
npm start
```
Abre Remotion Studio para edición manual

## 📁 ¿Dónde se guardan las imágenes?

Las imágenes subidas se guardan en:
```
public/uploads/
```

Cada imagen tiene un nombre único con timestamp para evitar conflictos:
```
1737841234567-mi-foto.jpg
```

## 🎬 Flujo completo de trabajo

```
┌─────────────────────┐
│  Seleccionar        │
│  Imágenes           │
│  (Drag & Drop)      │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Configurar         │
│  Duración           │
│  (3-5 segundos)     │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Generar Video      │
│  (Subir + Animar)   │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Preview en         │
│  Remotion Player    │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Exportar MP4       │
│  (Remotion CLI)     │
└─────────────────────┘
```

## 🎯 Ventajas vs flujo manual

### Antes (flujo manual):
1. Copiar imágenes a `public/`
2. Editar `Root.tsx` manualmente
3. Reiniciar servidor
4. Preview en Remotion Studio

### Ahora (interfaz web):
1. Arrastra las imágenes
2. Click en "Generar Video"
3. Preview instantáneo
4. ¡Listo!

**Resultado**: 10x más rápido y fácil de usar.

## 🎨 Personalización de la interfaz

### Cambiar colores del gradiente
Edita `src/components/UploadInterface.tsx`:

```typescript
background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
// Cambia los colores hexadecimales
```

### Cambiar tamaño del player
Edita los estilos del player:

```typescript
player: {
  width: '360px',   // Cambiar ancho
  height: '640px',  // Cambiar alto
}
```

### Límite de archivos
Edita `src/server/uploadServer.ts`:

```typescript
limits: {
  fileSize: 50 * 1024 * 1024, // Cambiar límite (50MB)
}
```

## 🔧 Troubleshooting

### Error: "Error al generar el video"
**Causa**: El servidor de uploads no está corriendo.
**Solución**:
```bash
npm run dev
```
Esto inicia ambos servidores.

### Error: "Port 3000 already in use"
**Causa**: Otro proceso está usando el puerto 3000.
**Solución**:
```bash
# Detén otros procesos
pkill -f "vite"
# O usa otro puerto editando vite.config.ts
```

### Las imágenes no se muestran en el preview
**Causa**: Ruta incorrecta o servidor no corriendo.
**Solución**:
1. Verifica que http://localhost:3001 esté respondiendo
2. Revisa la consola del navegador (F12) para errores
3. Reinicia con `npm run dev`

### El player no carga
**Causa**: Animaciones no generadas correctamente.
**Solución**:
1. Verifica que las imágenes se hayan subido (revisa `public/uploads/`)
2. Revisa la consola del navegador
3. Intenta con menos imágenes primero

### Preview muestra espacios negros
**Causa**: Imágenes horizontales en lugar de verticales.
**Solución**: Usa solo imágenes verticales (9:16 o similar).

## 💡 Consejos de uso

### Para mejores resultados

1. **Usa imágenes verticales**
   - Resolución recomendada: 1080x1920
   - Formato: JPG, PNG, WEBP
   - Orientación: Vertical (portrait)

2. **Duración óptima**
   - 3 segundos: Dinámico, rápido
   - 4-5 segundos: Estándar, equilibrado
   - 6-8 segundos: Lento, cinematográfico

3. **Cantidad de imágenes**
   - Mínimo: 1 imagen
   - Óptimo: 3-10 imágenes
   - Máximo: Sin límite (pero videos muy largos tardan en renderizar)

4. **Orden de imágenes**
   - Las imágenes se reproducen en el orden que las agregues
   - Puedes eliminar imágenes individuales con el botón X
   - Puedes limpiar todo y empezar de nuevo

### Workflow recomendado

1. **Selecciona 3 imágenes** para empezar
2. **Configura 4 segundos** por imagen
3. **Genera y revisa** el preview
4. **Ajusta la duración** si es necesario
5. **Agrega más imágenes** si te gusta el resultado
6. **Exporta el video final**

## 🎬 Exportar el video final

Cuando estés satisfecho con el preview:

```bash
npx remotion render VideoComposition out/video.mp4
```

El archivo MP4 estará en `out/video.mp4` listo para:
- Subir a Instagram/TikTok
- Importar a CapCut
- Editar más
- Compartir directamente

## 🌟 Próximos pasos

Después de generar tu primer video:

1. Experimenta con diferentes duraciones
2. Prueba diferentes secuencias de imágenes
3. Ajusta la intensidad de animación (en `src/lib/animations.ts`)
4. Importa a CapCut para añadir música y transiciones
5. ¡Comparte en redes sociales!

---

**¿Preguntas?** Revisa el README.md o los otros archivos de documentación.
