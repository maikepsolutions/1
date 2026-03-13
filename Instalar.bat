@echo off

if "%1" neq "run" (
start "" cmd /k ""%~f0" run"
exit
)

setlocal EnableExtensions EnableDelayedExpansion
title GestaHora Faturas - Instalacao Automatica
cd /d "%~dp0"

color 0B
cls

echo ==============================================================
echo            GESTAHORA FATURAS - INSTALADOR AUTOMATICO
echo ==============================================================
echo.

set MIN_NODE_MAJOR=18

echo [1/13] A verificar Node.js...

where node >nul 2>&1
if errorlevel 1 (
color 0C
echo ERRO: Node.js nao encontrado.
goto erro
)

for /f "tokens=1 delims=v." %%a in ('node -v') do set NODE_MAJOR=%%a

if !NODE_MAJOR! LSS %MIN_NODE_MAJOR% (
color 0C
echo ERRO: Node.js precisa ser versao %MIN_NODE_MAJOR% ou superior.
goto erro
)

echo Node OK
echo.

echo [2/13] A fechar processos Node...

taskkill /f /im node.exe >nul 2>&1
taskkill /f /im npm.exe >nul 2>&1

timeout /t 2 >nul

echo Processos finalizados.
echo.

echo [3/13] A instalar dependencias...

call npm install --legacy-peer-deps

if errorlevel 1 (
color 0C
echo ERRO ao instalar dependencias Node
goto erro
)

echo Dependencias instaladas.
echo.

echo [4/13] A instalar Axios...

call npm install axios

if errorlevel 1 (
color 0C
echo ERRO ao instalar Axios
goto erro
)

echo Axios instalado.
echo.

echo [5/13] A verificar Python...

where python >nul 2>&1
if errorlevel 1 (
color 0C
echo ERRO: Python nao encontrado.
goto erro
)

echo Python encontrado.
echo.

echo [6/13] A configurar IA...

if exist ai-service (

cd ai-service

if not exist venv (
echo Criando ambiente virtual Python...
python -m venv venv
)

echo Atualizando pip...
venv\Scripts\python -m pip install --upgrade pip setuptools wheel

echo Instalando PyMuPDF corrigido...
venv\Scripts\python -m pip install PyMuPDF==1.23.8 --only-binary :all:

echo Instalando dependencias base da IA...

venv\Scripts\python -m pip install flask
venv\Scripts\python -m pip install flask-cors
venv\Scripts\python -m pip install pillow
venv\Scripts\python -m pip install pytesseract
venv\Scripts\python -m pip install pandas
venv\Scripts\python -m pip install numpy
venv\Scripts\python -m pip install scikit-learn

echo Instalando dependencias adicionais se existir requirements.txt...

if exist requirements.txt (
venv\Scripts\python -m pip install -r requirements.txt
)

cd ..

)

echo IA configurada.
echo.

echo [7/13] Configuracao da porta do servidor
echo.

:askPort
set SERVER_PORT=
set /p SERVER_PORT=Escolha a porta do servidor (default 3001):

if "%SERVER_PORT%"=="" set SERVER_PORT=3001

netstat -ano | findstr :%SERVER_PORT% >nul

if not errorlevel 1 (
color 0C
echo Porta %SERVER_PORT% em uso.
goto askPort
)

echo Porta %SERVER_PORT% disponivel.
echo.

echo [8/13] Porta PostgreSQL

set DB_PORT=
set /p DB_PORT=Porta PostgreSQL (default 5432):

if "%DB_PORT%"=="" set DB_PORT=5432

echo Porta DB definida: %DB_PORT%
echo.

echo [9/13] A criar estrutura...

if not exist config mkdir config
if not exist certificados mkdir certificados
if not exist uploads mkdir uploads
if not exist logs mkdir logs

echo Estrutura OK.
echo.

echo [10/13] Criando .env...

(
echo SERVER_PORT=%SERVER_PORT%
echo DB_PORT=%DB_PORT%
) > .env

echo .env criado.
echo.

echo [11/13] Configuracao da base de dados
echo.

set db=
set /p db=Deseja configurar agora? (S/N):

if /I "%db%"=="S" goto configurarDB
goto fimDB

:configurarDB

set DB_HOST=
set /p DB_HOST=Host (default localhost):
if "%DB_HOST%"=="" set DB_HOST=localhost

set DB_NAME=
set /p DB_NAME=Nome da base:

set DB_USER=
set /p DB_USER=Utilizador (default postgres):
if "%DB_USER%"=="" set DB_USER=postgres

set DB_PASS=
set /p DB_PASS=Password:

(
echo {
echo   "servidor": {
echo     "porta": %SERVER_PORT%
echo   },
echo   "database": {
echo     "host": "%DB_HOST%",
echo     "port": %DB_PORT%,
echo     "database": "%DB_NAME%",
echo     "user": "%DB_USER%",
echo     "password": "%DB_PASS%"
echo   }
echo }
) > config\database.json

if exist scripts\setup-database.js (
node scripts\setup-database.js
)

goto fimDB

:fimDB

echo [12/13] Criando scripts de arranque...

(
echo @echo off
echo cd /d %%~dp0
echo call npm start
echo pause
) > iniciar-sistema.bat

(
echo @echo off
echo cd ai-service
echo venv\Scripts\python app.py
echo pause
) > iniciar-ia.bat

(
echo @echo off
echo start cmd /k "cd ai-service && venv\Scripts\python app.py"
echo start cmd /k "npm start"
) > iniciar-tudo.bat

echo Scripts criados.
echo.

echo [13/13] Instalacao concluida.

color 0A

echo.
echo Para iniciar tudo execute:
echo iniciar-tudo.bat
echo.

pause
goto fim

:erro
color 0C
echo.
echo ERRO DURANTE INSTALACAO
pause
exit /b

:fim