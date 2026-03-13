@echo off
title Meu Super Pro - Sistema Completo

echo ==========================================
echo INICIAR SISTEMA
echo ==========================================

cd /d "%~dp0"

if not exist logs mkdir logs

echo.
echo INICIAR IA SERVICE
start "AI Service" cmd /k "cd ai-service && python app.py"

timeout /t 5 >nul

echo.
echo INICIAR BACKEND NODE
start "Backend" cmd /k "cd server && node index.js"

timeout /t 3 >nul

echo.
echo INICIAR FRONTEND
start "Frontend" cmd /k "npm run dev"

timeout /t 6 >nul

echo.
echo ABRIR SISTEMA
start http://localhost:5173

exit