@echo off
cd /d "%~dp0"
title Remi Kucing Online
node live.js
if errorlevel 1 pause
