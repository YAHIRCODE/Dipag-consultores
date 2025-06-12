base de datos

CREATE TABLE usuarios (
  id_usuario INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  username VARCHAR(50),             -- para admin
  password VARCHAR(255),            -- para admin (bcrypt)
  expediente VARCHAR(50),           -- para técnico
  ip VARCHAR(45),                   -- para técnico
  telefono VARCHAR(20),
  rol ENUM('tecnico', 'admin') NOT NULL,
  id_empresa INT,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_empresa) REFERENCES empresas(id_empresa)
);


CREATE TABLE empresas (
  id_empresa INT AUTO_INCREMENT PRIMARY KEY,
  expediente VARCHAR(50),
  nombre VARCHAR(100) NOT NULL
);


CREATE TABLE folios (
  id_folio INT AUTO_INCREMENT PRIMARY KEY,
  id_usuario INT NOT NULL,                     -- técnico que registró el folio
  id_empresa INT NOT NULL,
  inicio_expediente DATETIME NOT NULL,
  fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  campo_memoria TEXT,
  folio_codigo VARCHAR(50),
  uso_app BOOLEAN DEFAULT FALSE,
  tipo_problema VARCHAR(100),
  status ENUM('proceso', 'finalizado', 'no terminado') DEFAULT 'proceso',
  telefono_cliente VARCHAR(20),
  centro_trabajo VARCHAR(100),
  ubicacion_domicilio TEXT,
  ubicacion_terminal TEXT,
  ubicacion_tecnico TEXT,
  FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario),
  FOREIGN KEY (id_empresa) REFERENCES empresas(id_empresa)
);

CREATE TABLE reportes (
  id_reporte INT AUTO_INCREMENT PRIMARY KEY,
  id_folio INT NOT NULL,
  id_usuario INT NOT NULL,                   -- supervisor que calificó
  calificacion VARCHAR(100),
  observaciones TEXT,
  exportado BOOLEAN DEFAULT FALSE,
  formato_exportado VARCHAR(50),
  fecha_reporte TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_folio) REFERENCES folios(id_folio),
  FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
);

