/* =====================================================================
   CódigoDENGUE · Calculadora Clínica para la atención del Dengue
   (NTS N.° 211-MINSA/DGIESP-2024) · Gerencia Regional de Salud La Libertad
   Script 01: base de datos, tablas y usuario de la aplicación (SQL Server 2017+)
   Se puede ejecutar más de una vez: solo crea lo que falta.
   ===================================================================== */
IF DB_ID(N'DengueNTS211') IS NULL
    CREATE DATABASE DengueNTS211;
GO
USE DengueNTS211;
GO
SET NOCOUNT ON;
GO

/* ---------- Roles: administrador y usuario ---------- */
IF OBJECT_ID(N'dbo.Rol', N'U') IS NULL
CREATE TABLE dbo.Rol (
    RolId       TINYINT      NOT NULL CONSTRAINT PK_Rol PRIMARY KEY,
    Codigo      VARCHAR(20)  NOT NULL CONSTRAINT UQ_Rol_Codigo UNIQUE,
    Nombre      NVARCHAR(50) NOT NULL
);
GO

/* ---------- Usuarios ----------
   Usuario = DNI (8 dígitos) o 'admin' para la cuenta inicial.
   La clave se guarda solo como hash bcrypt (nunca en texto plano). */
IF OBJECT_ID(N'dbo.Usuario', N'U') IS NULL
CREATE TABLE dbo.Usuario (
    UsuarioId          INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Usuario PRIMARY KEY,
    Usuario            VARCHAR(20)   NOT NULL CONSTRAINT UQ_Usuario_Usuario UNIQUE,
    RolId              TINYINT       NOT NULL CONSTRAINT FK_Usuario_Rol REFERENCES dbo.Rol(RolId),
    ClaveHash          VARCHAR(100)  NOT NULL,
    DebeCambiarClave   BIT           NOT NULL CONSTRAINT DF_Usuario_DebeCambiar DEFAULT (1),
    Activo             BIT           NOT NULL CONSTRAINT DF_Usuario_Activo DEFAULT (1),
    IntentosFallidos   TINYINT       NOT NULL CONSTRAINT DF_Usuario_Intentos DEFAULT (0),
    BloqueadoHasta     DATETIME2(0)  NULL,
    UltimoAcceso       DATETIME2(0)  NULL,
    FechaCambioClave   DATETIME2(0)  NULL,
    FechaCreacion      DATETIME2(0)  NOT NULL CONSTRAINT DF_Usuario_FechaCreacion DEFAULT (SYSDATETIME()),
    CreadoPor          VARCHAR(20)   NULL,
    CONSTRAINT CK_Usuario_Formato CHECK (Usuario = 'admin' OR (LEN(Usuario) = 8 AND Usuario NOT LIKE '%[^0-9]%'))
);
GO

/* ---------- Auditoría de acciones de seguridad ---------- */
IF OBJECT_ID(N'dbo.Auditoria', N'U') IS NULL
CREATE TABLE dbo.Auditoria (
    AuditoriaId   BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Auditoria PRIMARY KEY,
    Fecha         DATETIME2(0)   NOT NULL CONSTRAINT DF_Auditoria_Fecha DEFAULT (SYSDATETIME()),
    Usuario       VARCHAR(20)    NULL,      -- quien hace la acción
    Accion        VARCHAR(40)    NOT NULL,  -- LOGIN_OK, LOGIN_FALLIDO, CREAR_USUARIO, RESET_CLAVE, ...
    Objetivo      VARCHAR(20)    NULL,      -- cuenta afectada
    Detalle       NVARCHAR(400)  NULL,
    Ip            VARCHAR(45)    NULL
);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Auditoria_Fecha')
    CREATE INDEX IX_Auditoria_Fecha ON dbo.Auditoria (Fecha DESC);
GO

/* ---------- Buzón de sugerencias ---------- */
IF OBJECT_ID(N'dbo.Sugerencia', N'U') IS NULL
CREATE TABLE dbo.Sugerencia (
    SugerenciaId  BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Sugerencia PRIMARY KEY,
    Fecha         DATETIME2(0)   NOT NULL CONSTRAINT DF_Sugerencia_Fecha DEFAULT (SYSDATETIME()),
    Usuario       VARCHAR(20)    NOT NULL,
    Texto         NVARCHAR(2000) NOT NULL,
    Vista         VARCHAR(20)    NOT NULL,
    Leida         BIT            NOT NULL CONSTRAINT DF_Sugerencia_Leida DEFAULT (0)
);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Sugerencia_Fecha')
    CREATE INDEX IX_Sugerencia_Fecha ON dbo.Sugerencia (Fecha DESC);
GO

/* ---------- Usuario de aplicación (lo usa el backend) ----------
   Cambie la clave antes de ejecutar en producción. */
IF NOT EXISTS (SELECT 1 FROM sys.server_principals WHERE name = 'app_dengue')
    CREATE LOGIN app_dengue WITH PASSWORD = 'CambieEstaClave#2026', CHECK_POLICY = ON;
GO
IF NOT EXISTS (SELECT 1 FROM sys.database_principals WHERE name = 'app_dengue')
    CREATE USER app_dengue FOR LOGIN app_dengue;
GO
GRANT SELECT, INSERT, UPDATE ON dbo.Usuario   TO app_dengue;
GRANT SELECT                 ON dbo.Rol       TO app_dengue;
GRANT SELECT, INSERT         ON dbo.Auditoria TO app_dengue;
GRANT SELECT, INSERT, UPDATE ON dbo.Sugerencia TO app_dengue;
GO
