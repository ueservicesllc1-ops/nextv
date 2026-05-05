import type { CapacitorConfig } from "@capacitor/cli";

/**
 * El APK carga la app Next.js desde una URL pública (Railway, etc.).
 * Antes de `npx cap sync` define la URL, por ejemplo:
 *   PowerShell: $env:CAPACITOR_SERVER_URL="https://tu-app.up.railway.app"; npx cap sync
 * Si la URL es http:// (solo LAN/túnel de prueba), se activa cleartext en Android.
 */
const serverUrl = process.env.CAPACITOR_SERVER_URL?.trim();

const config: CapacitorConfig = {
  appId: "com.nexttv.app",
  appName: "NextTV",
  webDir: "capacitor-www",
  ...(serverUrl
    ? {
        server: {
          url: serverUrl,
          cleartext: serverUrl.startsWith("http://"),
        },
      }
    : {}),
};

export default config;
