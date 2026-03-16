@echo off
set IMAGE=infinite-stairs
set CONTAINER=infinite-stairs
set PORT=8080

echo [1/3] Stopping existing container...
docker rm -f %CONTAINER% 2>nul

echo [2/3] Building image...
docker build -t %IMAGE% .
if errorlevel 1 (
    echo Build failed.
    pause
    exit /b 1
)

echo [3/3] Starting container on port %PORT%...
docker run -d --name %CONTAINER% -p %PORT%:80 %IMAGE%
if errorlevel 1 (
    echo Run failed.
    pause
    exit /b 1
)

echo.
echo Game is running at http://localhost:%PORT%/
pause
