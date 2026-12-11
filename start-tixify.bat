@echo off
title Tixify Launcher
set "ROOT=%~dp0"

echo ==========================================
echo   Starting Tixify (Backend + Frontend)
echo ==========================================
echo.

where java >nul 2>nul
if %errorlevel% neq 0 (
    for /d %%D in ("C:\Program Files\Eclipse Adoptium\jdk-21*") do (
        set "JAVA_HOME=%%~fD"
        set "PATH=%%~fD\bin;%PATH%"
    )
)

where java >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Java 21 is not installed or not in PATH.
    echo Run this command to install Java 21:
    echo   winget install EclipseAdoptium.Temurin.21.JDK
    pause
    exit /b 1
)

echo Using Java: %JAVA_HOME%
echo Starting Backend on http://localhost:8081 ...
start "Tixify Backend (8081)" cmd /k "set "JAVA_HOME=%JAVA_HOME%" && set "PATH=%PATH%" && cd /d "%ROOT%backend\tixify-backend" && mvnw.cmd spring-boot:run"

echo Starting Frontend on http://localhost:5173 ...
start "Tixify Frontend (5173)" cmd /k "cd /d "%ROOT%frontend" && npm.cmd run dev"

timeout /t 4 >nul
start http://localhost:5173

echo.
echo Both servers are starting in separate windows!
echo.
echo Demo Accounts (loaded automatically on first run):
echo   Customer : customer@tixify.com / customer123
echo   Admin    : admin@tixify.com    / admin123
echo   Owner    : owner@tixify.com    / owner123
echo.
pause
