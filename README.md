# TrazaMovilV2

Aplicación móvil para gestión de recorridos GPS y trazabilidad.
**Seminario de Actualización II** | ID Proyecto: `7ec24c4b-49fc-4ca4-9852-96943001c9e9`

## Stack
- Ionic 8 + Angular 19 + Capacitor 6
- Standalone Components (sin NgModules)
- TypeScript 5.6

## Credenciales de acceso
```
Usuario: conductor01
Contraseña: 1234
```

## Instalación y ejecución

### 1. Instalar dependencias
```bash
npm install
```

### 2. Ejecutar en el navegador
```bash
npm start
# Abre http://localhost:8100
```

### 3. Sincronizar con Android (después de tener Android Studio + SDK)
```bash
npm run build
npx cap sync android
npx cap open android
```

## Funcionalidades
- ✅ Login local (conductor01 / 1234)
- ✅ Configuración de vehículo, interno y ruta
- ✅ GPS cada 5 segundos con Haversine
- ✅ Hitos de control cada 1000 metros
- ✅ Cámara para evidencias fotográficas
- ✅ Modo Offline con sincronización automática
- ✅ Doble envío (API principal + auditoría docente)
- ✅ ID de proyecto en cada trama
- ✅ Suspensión automática a las 24 horas
