@echo off
echo Starting ML Agent Platform Frontend...
cd /d %~dp0
if not exist node_modules (
    echo Installing dependencies...
    call npm install
)
echo Starting development server...
call npm run dev

