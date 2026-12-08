import { app, BrowserWindow, session } from "electron";
import { electronApp, optimizer } from "@electron-toolkit/utils";
import { registerBibleIpc } from "./ipc/bibleIpc";
import { registerDecklinkIpc, stopDecklink } from "./ipc/decklinkIpc";
import { registerDisplayIpc } from "./ipc/displayIpc";
import { registerFileIpc } from "./ipc/fileIpc";
import { registerMediaIpc } from "./ipc/mediaIpc";
import { registerMenuIpc } from "./ipc/menuIpc";
import { registerNetIpc } from "./ipc/netIpc";
import { registerOcrIpc } from "./ipc/ocrIpc";
import { registerPptxIpc } from "./ipc/pptxIpc";
import { registerRemoteIpc } from "./ipc/remoteIpc";
import { registerStreamIpc, stopStream } from "./ipc/streamIpc";
import { registerStorageIpc } from "./ipc/storageIpc";
import { registerUpdateIpc } from "./ipc/updateIpc";
import { buildAppMenu } from "./menu";
import {
  handleMediaProtocol,
  registerMediaScheme,
} from "./services/mediaProtocol";
import { applyGpuFlags } from "./services/gpuFlags";
import { stopRemote } from "./services/remoteServer";
import { createMainWindow } from "./windows/mainWindow";

registerMediaScheme();
applyGpuFlags();

// The hidden Blackmagic window would otherwise keep the app alive after the console closes.
const openMainWindow = () =>
  createMainWindow().on("closed", () => {
    stopDecklink();
    void stopStream();
  });

app.whenReady().then(() => {
  electronApp.setAppUserModelId("com.openpresenter");
  app.on("browser-window-created", (_, window) =>
    optimizer.watchWindowShortcuts(window),
  );

  // queryLocalFonts() (font picker) only checks, and Electron denies 'local-fonts' without a check handler.
  // A handler replaces the default for every permission, so keep allowing the rest (media, midi, fullscreen...).
  session.defaultSession.setPermissionCheckHandler(() => true);

  buildAppMenu();
  registerMenuIpc();
  handleMediaProtocol();
  registerStorageIpc();
  registerDisplayIpc();
  registerBibleIpc();
  registerFileIpc();
  registerMediaIpc();
  registerNetIpc();
  registerOcrIpc();
  registerPptxIpc();
  registerRemoteIpc();
  registerDecklinkIpc();
  registerUpdateIpc();
  registerStreamIpc();

  openMainWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) openMainWindow();
  });
});

app.on("window-all-closed", () => {
  stopRemote();
  if (process.platform !== "darwin") app.quit();
});
