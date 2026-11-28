"use client";

import { useEffect } from "react";

/**
 * Muestra la versión celular real de la app dentro de un marco de teléfono.
 * Es un iframe de la misma página a 390 px de ancho: el navegador aplica el diseño
 * de celular (app a pantalla completa y pestañas App / Tablero / Demo).
 */
export default function MobilePreview({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  return (
    <div className="mprev" role="dialog" aria-modal="true" aria-label="Versión celular" onClick={onClose}>
      <div className="mprev-in" onClick={(e) => e.stopPropagation()}>
        <div className="mprev-bar">
          <span>Versión celular (390 × 844)</span>
          <button onClick={onClose} aria-label="Cerrar">
            Cerrar ✕
          </button>
        </div>
        <div className="mprev-phone">
          <iframe src={window.location.pathname} title="SiloControl en un celular" />
        </div>
        <p className="mprev-note">
          Es la misma app, con los mismos datos de la base. La simulación de sensores corre aparte de la ventana grande.
        </p>
      </div>
    </div>
  );
}
