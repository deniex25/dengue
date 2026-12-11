/* =====================================================================
   CódigoDENGUE · Script 02: datos iniciales
   - Roles ADMIN y USUARIO
   - Cuenta de administrador inicial: usuario admin / clave geresa2026
     (hash bcrypt de costo 10; cambie la clave después del primer ingreso)
   Se puede ejecutar más de una vez sin duplicar datos.
   ===================================================================== */
USE DengueNTS211;
GO
SET NOCOUNT ON;
SET XACT_ABORT ON;
GO
BEGIN TRANSACTION;

MERGE dbo.Rol AS t
USING (VALUES (1, 'ADMIN', N'Administrador'), (2, 'USUARIO', N'Usuario')) AS s (RolId, Codigo, Nombre)
    ON t.RolId = s.RolId
WHEN MATCHED AND (t.Codigo <> s.Codigo OR t.Nombre <> s.Nombre)
    THEN UPDATE SET Codigo = s.Codigo, Nombre = s.Nombre
WHEN NOT MATCHED
    THEN INSERT (RolId, Codigo, Nombre) VALUES (s.RolId, s.Codigo, s.Nombre);

IF NOT EXISTS (SELECT 1 FROM dbo.Usuario WHERE Usuario = 'admin')
BEGIN
    INSERT INTO dbo.Usuario (Usuario, RolId, ClaveHash, DebeCambiarClave, Activo, CreadoPor)
    VALUES ('admin', 1, '$2b$10$keGWs/MkDjNLqSBwx0RDxejEhjIBrmLbZwxmJLvbsfNYA4ytMM2Ry', 0, 1, 'sistema');

    INSERT INTO dbo.Auditoria (Usuario, Accion, Objetivo, Detalle)
    VALUES ('sistema', 'INSTALACION', 'admin', N'Creación de roles y cuenta de administrador inicial');
END

COMMIT TRANSACTION;
GO
