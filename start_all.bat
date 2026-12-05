@echo off
chcp 65001 >nul
title MedAI Clinic - Khoi dong he thong 3 tang

echo ====================================================================
echo   MEDAI CLINIC - KHOI DONG HE THONG DAT LICH KHAM TICH HOP AI
echo ====================================================================
echo.
echo [1/3] Dang bat AI Service (Python + FastAPI - cong 8000)...
start "MedAI - AI Service (8000)" cmd /k "cd /d %~dp0 && python -m uvicorn app.main:app --app-dir ai-service --host 0.0.0.0 --port 8000"

echo [2/3] Dang bat Backend API (Node.js + Express + SQL Server - cong 5000)...
start "MedAI - Backend API (5000)" cmd /k "cd /d %~dp0 && npm --prefix backend start"

echo [3/3] Dang bat Frontend Web (React + Vite - cong 5173)...
start "MedAI - Frontend Web (5173)" cmd /k "cd /d %~dp0 && npm --prefix frontend run dev"

echo.
echo Dang cho 4 giay de cac dich vu khoi dong xong roi mo trinh duyet...
timeout /t 4 /nobreak >nul
start "" "http://localhost:5173/"

echo.
echo Hoan tat! Trang web dang mo tai: http://localhost:5173/
echo (Muon tat he thong, chi can dong 3 cua so den vua mo.)
pause
