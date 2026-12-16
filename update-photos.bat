@echo off
REM Rebuilds js\photos-data.js from every image in assets\photos.
cd /d "%~dp0"
python tools\build-photos.py
pause
