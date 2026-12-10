-- Base de datos de demostración de DIPAG: tablas (si faltan) y datos de ejemplo.
-- Se ejecuta completo en MySQL 8. Usa CURDATE(), así que los folios salen siempre con la fecha de hoy.

SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS `cadenas_texto` (
  `id_cadena` int NOT NULL AUTO_INCREMENT,
  `texto_original` text NOT NULL,
  `procesado` tinyint NOT NULL DEFAULT '0',
  `creado_en` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `id_folio` int DEFAULT NULL,
  PRIMARY KEY (`id_cadena`),
  KEY `FK_800672a85ca6b25e07058f061e3` (`id_folio`),
  CONSTRAINT `FK_800672a85ca6b25e07058f061e3` FOREIGN KEY (`id_folio`) REFERENCES `folios` (`id_folio`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE IF NOT EXISTS `configuracion` (
  `clave` varchar(50) NOT NULL,
  `valor` varchar(255) NOT NULL,
  `actualizado_en` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`clave`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE IF NOT EXISTS `empresas` (
  `id_empresa` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(255) NOT NULL,
  `expediente` varchar(255) NOT NULL,
  `direccion` varchar(255) DEFAULT NULL,
  `telefono` varchar(255) DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  `contacto_principal` varchar(255) DEFAULT NULL,
  `activo` tinyint NOT NULL DEFAULT '1',
  `creado_en` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id_empresa`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE IF NOT EXISTS `folio_opciones_memoria` (
  `folio_id` int NOT NULL,
  `opcion_id` int NOT NULL,
  PRIMARY KEY (`folio_id`,`opcion_id`),
  KEY `IDX_976d18cad478bd708b35778172` (`folio_id`),
  KEY `IDX_7f126a9ae53e774b7d80d4bd1f` (`opcion_id`),
  CONSTRAINT `FK_7f126a9ae53e774b7d80d4bd1f9` FOREIGN KEY (`opcion_id`) REFERENCES `opciones_memoria` (`id`),
  CONSTRAINT `FK_976d18cad478bd708b357781724` FOREIGN KEY (`folio_id`) REFERENCES `folios` (`id_folio`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE IF NOT EXISTS `folios` (
  `id_folio` int NOT NULL AUTO_INCREMENT,
  `fecha_creacion` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `fecha_actualizacion` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  `campo_memoria` text,
  `folio_codigo` varchar(255) DEFAULT NULL,
  `uso_app` tinyint NOT NULL DEFAULT '0',
  `tipo_problema` varchar(255) NOT NULL,
  `status` enum('proceso','finalizado','no terminado') NOT NULL DEFAULT 'proceso',
  `telefono_cliente` varchar(255) NOT NULL,
  `centro_trabajo` varchar(255) NOT NULL,
  `ubicacion_domicilio` text NOT NULL,
  `ubicacion_terminal` text NOT NULL,
  `ubicacion_tecnico` text NOT NULL,
  `id_usuario` int DEFAULT NULL,
  `id_empresa` int DEFAULT NULL,
  PRIMARY KEY (`id_folio`),
  KEY `FK_afed941bad60cfdd1c21f033956` (`id_usuario`),
  KEY `FK_b1ec69c1b8ae7a8d08feb2af126` (`id_empresa`),
  CONSTRAINT `FK_afed941bad60cfdd1c21f033956` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id_usuario`),
  CONSTRAINT `FK_b1ec69c1b8ae7a8d08feb2af126` FOREIGN KEY (`id_empresa`) REFERENCES `empresas` (`id_empresa`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE IF NOT EXISTS `opciones_memoria` (
  `id` int NOT NULL AUTO_INCREMENT,
  `descripcion` varchar(255) NOT NULL,
  `activo` tinyint NOT NULL DEFAULT '1',
  `creado_en` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE IF NOT EXISTS `reportes` (
  `id_reporte` int NOT NULL AUTO_INCREMENT,
  `calificacion` varchar(255) NOT NULL,
  `observaciones` text NOT NULL,
  `exportado` tinyint NOT NULL DEFAULT '0',
  `formato_exportado` varchar(255) DEFAULT NULL,
  `fecha_reporte` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `id_folio` int DEFAULT NULL,
  `id_usuario` int DEFAULT NULL,
  PRIMARY KEY (`id_reporte`),
  KEY `FK_9f890e53f7b41338cb3031f8fae` (`id_folio`),
  KEY `FK_4e46a641512009395f41f950bc0` (`id_usuario`),
  CONSTRAINT `FK_4e46a641512009395f41f950bc0` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id_usuario`),
  CONSTRAINT `FK_9f890e53f7b41338cb3031f8fae` FOREIGN KEY (`id_folio`) REFERENCES `folios` (`id_folio`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE IF NOT EXISTS `usuarios` (
  `id_usuario` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(255) NOT NULL,
  `username` varchar(255) DEFAULT NULL,
  `password` varchar(255) DEFAULT NULL,
  `expediente` varchar(255) DEFAULT NULL,
  `ip` varchar(255) DEFAULT NULL,
  `telefono` varchar(255) DEFAULT NULL,
  `rol` enum('admin','tecnico','supervisor') NOT NULL,
  `email` varchar(255) DEFAULT NULL,
  `permisos` json DEFAULT NULL,
  `activo` tinyint NOT NULL DEFAULT '1',
  `ultimo_acceso` timestamp NULL DEFAULT NULL,
  `intentos_fallidos` int NOT NULL DEFAULT '0',
  `bloqueado` tinyint NOT NULL DEFAULT '0',
  `creado_en` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `actualizado_en` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  `id_empresa` int DEFAULT NULL,
  PRIMARY KEY (`id_usuario`),
  KEY `FK_697e1ff0c298cd6ca97701e8307` (`id_empresa`),
  CONSTRAINT `FK_697e1ff0c298cd6ca97701e8307` FOREIGN KEY (`id_empresa`) REFERENCES `empresas` (`id_empresa`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

SET FOREIGN_KEY_CHECKS = 1;

-- ============ DATOS DE DEMOSTRACIÓN ============
-- Contraseña de admin, supervisor y técnicos: PruEBaDEM33256
-- Se puede ejecutar varias veces: no duplica usuarios, empresas ni los folios del día.
SET NAMES utf8mb4;

INSERT INTO empresas (nombre, expediente)
SELECT v.nombre, v.expediente FROM (
    SELECT 'Empresa de prueba' AS nombre, 'EMP-001' AS expediente
    UNION ALL SELECT 'Redes del Altiplano', 'EMP-002'
    UNION ALL SELECT 'Enlaces Tlaxcala', 'EMP-003') v
WHERE NOT EXISTS (SELECT 1 FROM empresas e WHERE e.nombre = v.nombre);

SET @pw = '$2b$10$4TsiUK5v6QV3zwx6U4FS5OAlLOt8ey46mOZqNpDaE5wzQfAep.qZq';

INSERT INTO usuarios (nombre, username, password, expediente, rol, id_empresa)
SELECT v.nombre, v.username, @pw, v.expediente, v.rol,
       (SELECT id_empresa FROM empresas WHERE nombre = v.empresa)
FROM (
    SELECT 'Admin Demo' AS nombre, 'admin' AS username, NULL AS expediente, 'admin' AS rol, NULL AS empresa
    UNION ALL SELECT 'Supervisor Demo', 'supervisor', 'S-001', 'supervisor', NULL
    UNION ALL SELECT 'Tecnico Demo', NULL, 'T-001', 'tecnico', 'Empresa de prueba'
    UNION ALL SELECT 'Laura Méndez', NULL, 'T-002', 'tecnico', 'Redes del Altiplano'
    UNION ALL SELECT 'Carlos Rojas', NULL, 'T-003', 'tecnico', 'Enlaces Tlaxcala') v
WHERE NOT EXISTS (
    SELECT 1 FROM usuarios u WHERE u.rol = v.rol AND (u.username <=> v.username) AND (u.expediente <=> v.expediente));

INSERT INTO opciones_memoria (descripcion)
SELECT v.d FROM (
    SELECT 'Cliente ausente' AS d UNION ALL SELECT 'Cable dañado' UNION ALL SELECT 'Equipo reemplazado'
    UNION ALL SELECT 'Servicio restablecido' UNION ALL SELECT 'Requiere segunda visita') v
WHERE NOT EXISTS (SELECT 1 FROM opciones_memoria o WHERE o.descripcion = v.d);

INSERT INTO configuracion (clave, valor) VALUES ('limite_folios', '10'), ('radio_zona_metros', '200')
ON DUPLICATE KEY UPDATE clave = clave;

-- 14 folios con fecha de hoy (uno de cada cuatro queda fuera de zona)
SET @prefijo = CONCAT('D', DATE_FORMAT(CURDATE(), '%Y%m%d'), '-');

INSERT INTO folios (folio_codigo, fecha_creacion, id_usuario, id_empresa, centro_trabajo, tipo_problema, status,
                    uso_app, telefono_cliente, ubicacion_domicilio, ubicacion_terminal, ubicacion_tecnico, campo_memoria)
SELECT CONCAT(@prefijo, LPAD(v.n, 2, '0')),
       NOW() - INTERVAL (15 - v.n) * 6 MINUTE,
       (SELECT id_usuario FROM usuarios WHERE rol = 'tecnico' AND expediente = CONCAT('T-00', v.t)),
       (SELECT id_empresa FROM empresas WHERE expediente = CONCAT('EMP-00', v.e)),
       v.centro, v.problema, v.estado, v.app, v.tel, v.dom, v.term, v.tec, v.memoria
FROM (VALUES
    ROW(1, 1, 1, 'Centro Tlaxcala', 'Sin servicio', 'proceso', 0, '2460001000', '19.31820, -98.23750', '19.31880, -98.23700', '19.31860, -98.23750', 'Cliente ausente'),
    ROW(2, 2, 3, 'Centro Tlaxcala', 'Intermitencia', 'finalizado', 1, '2460001001', '19.31820, -98.23750', '19.31880, -98.23700', '19.31860, -98.23750', 'Cable dañado'),
    ROW(3, 3, 2, 'Centro Apizaco', 'Cambio de equipo', 'finalizado', 1, '2460001002', '19.41310, -98.14060', '19.41370, -98.14010', '19.41350, -98.14060', 'Equipo reemplazado'),
    ROW(4, 1, 1, 'Centro Tlaxcala', 'Instalación', 'no terminado', 0, '2460001003', '19.31820, -98.23750', '19.31880, -98.23700', '19.32620, -98.23750', 'Servicio restablecido'),
    ROW(5, 2, 3, 'Centro Apizaco', 'Sin servicio', 'proceso', 1, '2460001004', '19.41310, -98.14060', '19.41370, -98.14010', '19.41350, -98.14060', 'Requiere segunda visita'),
    ROW(6, 3, 2, 'Centro Huamantla', 'Intermitencia', 'finalizado', 1, '2460001005', '19.31360, -97.92250', '19.31420, -97.92200', '19.31400, -97.92250', 'Cliente ausente'),
    ROW(7, 1, 1, 'Centro Tlaxcala', 'Cambio de equipo', 'finalizado', 0, '2460001006', '19.31820, -98.23750', '19.31880, -98.23700', '19.31860, -98.23750', 'Cable dañado'),
    ROW(8, 2, 3, 'Centro Tlaxcala', 'Instalación', 'no terminado', 1, '2460001007', '19.31820, -98.23750', '19.31880, -98.23700', '19.32620, -98.23750', 'Equipo reemplazado'),
    ROW(9, 3, 2, 'Centro Tlaxcala', 'Sin servicio', 'proceso', 1, '2460001008', '19.31820, -98.23750', '19.31880, -98.23700', '19.31860, -98.23750', 'Servicio restablecido'),
    ROW(10, 1, 1, 'Centro Apizaco', 'Intermitencia', 'finalizado', 0, '2460001009', '19.41310, -98.14060', '19.41370, -98.14010', '19.41350, -98.14060', 'Requiere segunda visita'),
    ROW(11, 2, 3, 'Centro Tlaxcala', 'Cambio de equipo', 'finalizado', 1, '2460001010', '19.31820, -98.23750', '19.31880, -98.23700', '19.31860, -98.23750', 'Cliente ausente'),
    ROW(12, 3, 2, 'Centro Apizaco', 'Instalación', 'no terminado', 1, '2460001011', '19.41310, -98.14060', '19.41370, -98.14010', '19.42110, -98.14060', 'Cable dañado'),
    ROW(13, 1, 1, 'Centro Huamantla', 'Sin servicio', 'proceso', 0, '2460001012', '19.31360, -97.92250', '19.31420, -97.92200', '19.31400, -97.92250', 'Equipo reemplazado'),
    ROW(14, 2, 3, 'Centro Tlaxcala', 'Intermitencia', 'finalizado', 1, '2460001013', '19.31820, -98.23750', '19.31880, -98.23700', '19.31860, -98.23750', 'Servicio restablecido')
) AS v(n, t, e, centro, problema, estado, app, tel, dom, term, tec, memoria)
WHERE NOT EXISTS (SELECT 1 FROM folios WHERE folio_codigo LIKE CONCAT(@prefijo, '%'));

-- Casillas marcadas y texto original de cada folio de hoy
INSERT IGNORE INTO folio_opciones_memoria (folio_id, opcion_id)
SELECT f.id_folio, o.id FROM folios f
JOIN opciones_memoria o ON o.descripcion = f.campo_memoria
WHERE f.folio_codigo LIKE CONCAT(@prefijo, '%');

INSERT INTO cadenas_texto (texto_original, procesado, id_folio)
SELECT CONCAT('Expediente: ', u.expediente, '\nTécnico: ', u.nombre, '\nEmpresa: ', e.nombre,
              '\nFolio: ', f.folio_codigo, '\nTeléfono Cliente: ', f.telefono_cliente,
              '\nCentro de Trabajo: ', f.centro_trabajo, '\nDomicilio: ', f.ubicacion_domicilio,
              '\nTerminal: ', f.ubicacion_terminal, '\nUbicación Técnico: ', f.ubicacion_tecnico),
       1, f.id_folio
FROM folios f JOIN usuarios u ON u.id_usuario = f.id_usuario JOIN empresas e ON e.id_empresa = f.id_empresa
WHERE f.folio_codigo LIKE CONCAT(@prefijo, '%')
  AND NOT EXISTS (SELECT 1 FROM cadenas_texto c WHERE c.id_folio = f.id_folio);
