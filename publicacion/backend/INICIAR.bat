@echo off
cd /d "%~dp0"
where py >nul 2>&1
if errorlevel 1 (
  echo.
  echo No arranco. Falta Python 3.11 o superior.
  echo Instale Python y el ODBC Driver 18 for SQL Server, y vuelva a abrir este archivo.
  echo.
  pause
  exit /b 1
)
if not exist .venv (
  py -3 -m venv .venv
)
call .venv\Scripts\activate
python -m pip install -r requirements.txt
if errorlevel 1 (
  echo.
  echo No arranco. Fallo la instalacion de las librerias.
  echo.
  pause
  exit /b 1
)
if not exist .env (
  echo.
  echo No arranco. Falta el archivo .env.
  echo Copie .env.example a .env y complete DATABASE_URL y JWT_SECRET.
  echo.
  pause
  exit /b 1
)
echo.
echo Servidor en marcha. No cierre esta ventana.
echo.
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
echo.
echo El servidor se detuvo.
pause
