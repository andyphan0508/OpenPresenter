/// <reference types="vite/client" />

import type { OpenPresenterApi } from "../../preload";

declare global {
  const __APP_VERSION__: string; // package.json version, injected by electron-vite
  interface Window {
    api: OpenPresenterApi;
  }
}
