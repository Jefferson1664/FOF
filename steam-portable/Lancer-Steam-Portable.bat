@echo off
chcp 65001 >nul
setlocal

set "ROOT=%~dp0"
set "STEAM_DIR=%ROOT%Steam"

if exist "%STEAM_DIR%\Steam.exe" goto :launch

set "SETUP="
for %%F in ("%ROOT%Steam*.exe") do if not defined SETUP set "SETUP=%%~fF"

if exist "%ROOT%Steam.zip" goto :unzip
if defined SETUP goto :extract

echo [1/3] Aucun fichier Steam local trouve : telechargement depuis les serveurs officiels Steam...
powershell -NoProfile -Command "Invoke-WebRequest -Uri 'https://steamcdn-a.akamaihd.net/client/installer/SteamSetup.exe' -OutFile '%ROOT%SteamSetup.exe' -UseBasicParsing"
set "SETUP=%ROOT%SteamSetup.exe"
if not exist "%SETUP%" (
  echo Echec du telechargement : verifie ta connexion internet, puis relance le script.
  pause
  exit /b 1
)

:extract
echo [2/3] Extraction de %SETUP% sans installation...
call :extract_exe "%SETUP%"
goto :check

:unzip
echo [2/3] Extraction de Steam.zip...
call :extract_zip "%ROOT%Steam.zip"
goto :check

:check
if not exist "%STEAM_DIR%\Steam.exe" (
  if exist "%STEAM_DIR%\Steam\Steam.exe" (
    xcopy "%STEAM_DIR%\Steam\*.*" "%STEAM_DIR%\" /E /H /Y >nul
    rmdir /S /Q "%STEAM_DIR%\Steam"
  )
)
if not exist "%STEAM_DIR%\Steam.exe" (
  echo Echec de l'extraction : depose SteamSetup.exe ou Steam.zip a cote du script, ou installe 7-Zip.
  pause
  exit /b 1
)

:launch
echo [3/3] Lancement de Steam...
start "" "%STEAM_DIR%\Steam.exe"
echo.
echo Steam est lance. Ce script ne modifie aucun reglage reseau (proxy, pare-feu, DNS) : internet reste pleinement utilisable.
pause
exit /b 0

:find7z
set "SEVENZ="
where 7z >nul 2>nul && set "SEVENZ=7z"
if defined SEVENZ exit /b 0
if exist "%ProgramFiles%\7-Zip\7z.exe" set "SEVENZ=%ProgramFiles%\7-Zip\7z.exe"
if defined SEVENZ exit /b 0
if exist "%ROOT%7za.exe" set "SEVENZ=%ROOT%7za.exe"
exit /b 0

:extract_exe
call :find7z
if defined SEVENZ (
  "%SEVENZ%" x "%~1" -o"%STEAM_DIR%" -y >nul
  exit /b 0
)
echo 7-Zip introuvable : installateur en mode utilisateur dans %%LOCALAPPDATA%% (aucun droit administrateur requis).
start /wait "" "%~1"
set "STEAM_DIR=%LOCALAPPDATA%\Programs\Steam"
exit /b 0

:extract_zip
call :find7z
if defined SEVENZ (
  "%SEVENZ%" x "%~1" -o"%STEAM_DIR%" -y >nul
  exit /b 0
)
powershell -NoProfile -Command "Expand-Archive -LiteralPath '%~1' -DestinationPath '%STEAM_DIR%' -Force"
exit /b 0
