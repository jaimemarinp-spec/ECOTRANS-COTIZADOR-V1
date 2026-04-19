# Ecotrans Web V3

Sitio web/cotizador listo para subir a GitHub y correr con Vite.

## Requisitos
- Node.js 18+

## Instalar
```bash
npm install
```

## Desarrollo
```bash
npm run dev
```

## Build
```bash
npm run build
```

## Incluye
- Página pública Ecotrans
- Cotizador con rutas Santiago → Arica, Iquique, Calama, Antofagasta, Copiapó y La Serena
- Retiro local proporcional desde Quilicura base $90.000
- Radio urbano proporcional desde Quilicura base $90.000
- Descuento por cantidad
- Seguro por tramos
- Botón copiar cotización
- Botón vista previa con modal
- Logos e imagen de fondo en `/public/assets`

## Nota
Si después quieres separar módulo público e interno, conviene crear rutas como `/` y `/interno`.
