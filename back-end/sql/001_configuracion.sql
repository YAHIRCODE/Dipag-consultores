-- Tabla de configuración clave/valor (p. ej. el número X de folios que muestra el panel).
-- synchronize está en false, por lo que hay que ejecutarla a mano una vez.
CREATE TABLE IF NOT EXISTS configuracion (
  clave VARCHAR(50) NOT NULL PRIMARY KEY,
  valor VARCHAR(255) NOT NULL,
  actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT IGNORE INTO configuracion (clave, valor) VALUES ('limite_folios', '10');
