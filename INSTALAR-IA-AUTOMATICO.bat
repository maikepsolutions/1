@echo off
chcp 65001 >nul
echo ==========================================
echo  Meu Super Pro - Instalador Automatico IA
echo ==========================================
echo.

set "PROJETO_DIR=%~dp0"
cd /d "%PROJETO_DIR%"

echo [1/6] A instalar axios...
call npm install axios
if errorlevel 1 (
    echo ERRO: Nao foi possivel instalar axios
    pause
    exit /b 1
)

echo.
echo [2/6] A copiar ficheiros Python IA...
if not exist "ai-service" mkdir ai-service
copy /Y "modulo-ia\ai-service\*.py" "ai-service\" >nul 2>&1
copy /Y "modulo-ia\ai-service\requirements.txt" "ai-service\" >nul 2>&1
copy /Y "modulo-ia\ai-service\INSTALAR-IA.md" "ai-service\" >nul 2>&1

echo.
echo [3/6] A copiar componentes React...
if not exist "src\components\tabs" mkdir "src\components\tabs"
copy /Y "modulo-ia\src\components\tabs\RelatoriosIATab.tsx" "src\components\tabs\" >nul 2>&1
copy /Y "modulo-ia\src\components\AssistenteIA.tsx" "src\components\" >nul 2>&1
copy /Y "modulo-ia\src\components\OCRUpload.tsx" "src\components\" >nul 2>&1

echo.
echo [4/6] A copiar rotas do servidor...
copy /Y "modulo-ia\server\routes-ia.js" "server\" >nul 2>&1

echo.
echo [5/6] A atualizar Dashboard.tsx com IA...
powershell -ExecutionPolicy Bypass -File "modulo-ia\atualizar-dashboard.ps1"
if errorlevel 1 (
    echo AVISO: Nao foi possivel atualizar Dashboard automaticamente
    echo Por favor, copia o ficheiro Dashboard-IA.tsx manualmente
)

echo.
echo [6/6] A atualizar server\index.js com IA...
powershell -ExecutionPolicy Bypass -File "modulo-ia\atualizar-server.ps1"
if errorlevel 1 (
    echo AVISO: Nao foi possivel atualizar server/index.js automaticamente
    echo Por favor, adiciona as rotas de IA manualmente
)

echo.
echo ==========================================
echo  Instalacao Concluida!
echo ==========================================
echo.
echo Proximos passos:
echo 1. Instala Python 3.8+ e Tesseract OCR
echo 2. Executa: cd ai-service ^&^& pip install -r requirements.txt
echo 3. Inicia o servico IA: python ai-service/app.py
echo 4. Inicia o servidor: npm run server
echo 5. Inicia o frontend: npm run dev
echo.
pause
