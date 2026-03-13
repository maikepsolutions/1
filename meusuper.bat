@echo off
cd /d "%~dp0"

echo ================================
echo INICIAR MEU SUPER PRO
echo ================================

:: =================================
:: MATAR PROCESSOS ANTIGOS
:: =================================
echo Matando processos antigos...
taskkill /F /IM node.exe >nul 2>&1
taskkill /F /IM python.exe >nul 2>&1

:: =================================
:: CRIAR PASTAS
:: =================================
if not exist logs mkdir logs
if not exist uploads mkdir uploads
if not exist ai-service\uploads mkdir ai-service\uploads
del /f /q logs\*.log >nul 2>&1

:: =================================
:: INICIAR AI SERVICE
:: =================================
echo Iniciando AI Service...
start /B cmd /c "cd ai-service && venv\Scripts\python app.py"

:: Esperar IA ficar pronta (max 30s)
echo Aguardando IA ficar pronta...
set WAITTIME=30
:WAIT_AI
timeout /t 1 /nobreak >nul
curl -s http://localhost:5001/health >nul 2>&1
if errorlevel 1 (
    set /a WAITTIME-=1
    if %WAITTIME% leq 0 (
        echo ERRO: IA service nao respondeu em 30 segundos.
        pause
        exit
    )
    goto WAIT_AI
)
echo IA Service pronto!

:: =================================
:: DETECTAR PORTA LIVRE BACKEND NODE
:: =================================
for /f %%p in ('powershell -command "for($p=3001;$p -lt 4000;$p++){if(-not (Get-NetTCPConnection -LocalPort $p -ErrorAction SilentlyContinue)){echo $p; break}}"') do set BACKEND_PORT=%%p
echo Porta livre backend encontrada: %BACKEND_PORT%

:: =================================
:: INICIAR BACKEND NODE
:: =================================
if not exist server (
  echo ERRO: pasta server nao encontrada
  pause
  exit
)
echo Iniciando Backend na porta %BACKEND_PORT%...
start /B cmd /c "cd server && set PORT=%BACKEND_PORT% && node index.js"

:: Esperar backend ficar pronto (max 30s)
echo Aguardando backend ficar pronto...
set WAITTIME=30
:WAIT_BACKEND
timeout /t 1 /nobreak >nul
curl -s http://localhost:%BACKEND_PORT%/api/ia/health >nul 2>&1
if errorlevel 1 (
    set /a WAITTIME-=1
    if %WAITTIME% leq 0 (
        echo ERRO: Backend nao respondeu em 30 segundos.
        pause
        exit
    )
    goto WAIT_BACKEND
)
echo Backend pronto!

:: =================================
:: DETECTAR PORTA LIVRE FRONTEND VITE
:: =================================
for /f %%p in ('powershell -command "for($p=5173;$p -lt 5200;$p++){if(-not (Get-NetTCPConnection -LocalPort $p -ErrorAction SilentlyContinue)){echo $p; break}}"') do set FRONTEND_PORT=%%p
echo Porta livre frontend encontrada: %FRONTEND_PORT%

:: =================================
:: INICIAR FRONTEND VITE
:: =================================
echo Iniciando Frontend na porta %FRONTEND_PORT%...
start /B cmd /c "set PORT=%FRONTEND_PORT% && npm run dev"

:: Esperar frontend inicializar um pouco
timeout /t 5 /nobreak >nul

:: =================================
:: ABRIR BROWSER
:: =================================
start http://localhost:%FRONTEND_PORT%

echo.
echo ================================
echo Sistema iniciado com sucesso
echo ================================
exit