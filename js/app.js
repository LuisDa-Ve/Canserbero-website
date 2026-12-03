/* =============================================================
   app.js — PUNTO DE ENTRADA (bootstrap MVC)
   ------------------------------------------------------------
   Único responsable: instanciar Modelo, Vista y Controlador y
   arrancar la aplicación una vez disponible el DOM.

   Este archivo NO contiene lógica de negocio: sólo composición
   de dependencias (Dependency Injection manual).

   Se usa `type="module"` en index.html, por lo que los scripts
   se ejecutan de forma diferida y el DOM ya está parseado.
   ============================================================= */

import { MusicModel } from "./model/MusicModel.js";
import { MusicView } from "./view/MusicView.js";
import { MusicController } from "./controller/MusicController.js";

/**
 * Arranca la aplicación.
 * Orden explícito: Modelo (datos) → Vista (DOM) → Controlador (cableado).
 */
function bootstrap() {
  const model = new MusicModel();
  const view = new MusicView();
  const controller = new MusicController(model, view);

  controller.init();

  // Depuración cómoda en consola (no afecta a la UI)
  if (typeof window !== "undefined") {
    window.__canserbero = { model, view, controller };
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
} else {
  bootstrap();
}
