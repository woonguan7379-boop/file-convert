@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "TOOL="
for /r "%~dp0tool" %%f in (WssBarrage*.exe) do if not defined TOOL set "TOOL=%%f"
set "EDGE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE%" set "EDGE=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
echo.
echo   嗡！漆盘陀螺 一键开播
echo.
if not defined TOOL echo   没找到小工具。请先照说明，把它解压到 tool 资料夹。游戏会先打开给你试玩。
if not defined TOOL pause
if defined TOOL echo   正在打开小工具。Windows 问你要不要允许，请按「是」。
if defined TOOL powershell -NoProfile -Command "Start-Process -FilePath $env:TOOL -WorkingDirectory (Split-Path $env:TOOL) -Verb RunAs"
if defined TOOL timeout /t 6 /nobreak >nul
if exist "%EDGE%" start "" "%EDGE%" --app="file:///%~dp0game.html" --window-size=560,1000 --user-data-dir="%LOCALAPPDATA%\QipanTuoluo" --no-first-run --autoplay-policy=no-user-gesture-required --disable-backgrounding-occluded-windows --disable-renderer-backgrounding --disable-background-timer-throttling --disable-features=CalculateNativeWinOcclusion
if not exist "%EDGE%" start "" "%~dp0game.html"
echo.
echo   1. 在游戏里按「抖音自动开播」
echo   2. 用 Edge 打开你自己的抖音直播间网页，不要关
echo   3. 播完之后，双击「2-播完恢复网络.bat」
echo.
pause
