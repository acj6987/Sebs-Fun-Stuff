@echo off
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (
  py -3 computer_helper.py
) else (
  python computer_helper.py
)
if errorlevel 1 echo If Python is missing, get it from https://www.python.org/downloads/
pause
