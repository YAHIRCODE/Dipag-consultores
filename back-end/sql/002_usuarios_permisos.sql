-- Permisos por usuario (lista JSON de módulos). NULL = usa los permisos por defecto de su rol.
ALTER TABLE usuarios ADD COLUMN permisos JSON NULL;
