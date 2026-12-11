/* =====================================================================
   CódigoDENGUE · Script 03: buzón de sugerencias
   Para una base DengueNTS211 que ya existe.
   Se puede ejecutar más de una vez: solo crea lo que falta.
   ===================================================================== */
USE DengueNTS211;
GO
SET NOCOUNT ON;
GO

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
IF COL_LENGTH(N'dbo.Sugerencia', N'Vista') IS NULL
    ALTER TABLE dbo.Sugerencia ADD Vista VARCHAR(20) NOT NULL CONSTRAINT DF_Sugerencia_Vista DEFAULT ('DATOS');
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Sugerencia_Fecha')
    CREATE INDEX IX_Sugerencia_Fecha ON dbo.Sugerencia (Fecha DESC);
GO
GRANT SELECT, INSERT, UPDATE ON dbo.Sugerencia TO app_dengue;
GO
