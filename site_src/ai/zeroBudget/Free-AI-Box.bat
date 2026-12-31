@rem FREE AI BOX: OpenCode aur free AI models, sab ek hi folder mein.
@echo off
setlocal DisableDelayedExpansion
title Free AI Box
rem Folder: C:\Users\AAP\Free-AI-Box
rem   app = tools, settings, keys      projects = aap ka kaam
rem PC ki PATH ya registry nahi badalti. Administrator nahi chahiye.
rem Is file mein koi API key nahi. Key OpenCode khud chhupa kar leta hai.
set "BOX=%USERPROFILE%\Free-AI-Box"
set "APP=%BOX%\app"
set "SYS=%SystemRoot%\System32"
set "CHOICE=%SYS%\choice.exe"
set "NAME=my-project"
set "OCVER=2.7.0"
if not exist "%SYS%\curl.exe" goto :old_windows
if not exist "%SYS%\tar.exe" goto :old_windows
call :is_ready
if not errorlevel 1 goto :work
if exist "%APP%\ok-opencode*" goto :install

echo ==================================================
echo   FREE AI BOX
echo ==================================================
echo.
echo  OpenCode, Node.js aur Git is folder mein ayenge:
echo    "%BOX%"
echo.
echo  Koi account nahi chahiye. Install ke baad OpenCode
echo  khud khul jayega.
echo  Download 200 MB se zyada hai. 1 GB jagah rakhein.
echo.
echo  Free models aap ka likha hua training ke liye use
echo  kar sakte hain. Password ya private code na dein.
echo.
echo  Y ka matlab: aap in ke terms qubool karte hain:
echo    opencode.ai   nodejs.org   git-scm.com
echo.
"%CHOICE%" /C YN /N /M " Shuru karein? [Y/N]: "
if not "%ERRORLEVEL%"=="1" exit /b

:install
if not exist "%APP%\temp" mkdir "%APP%\temp"
echo.
echo  Install ho raha hai. Window band na karein.
echo.

rem Version aur SHA256 pakke hain. OpenCode ka naya version
rem lena ho to OCVER (upar) aur yeh SHA dono badlein.
set "PKG=cli-windows-x64-baseline"
set "URL=https://registry.npmjs.org/@opencode/%PKG%/-"
set "URL=%URL%/%PKG%-%OCVER%.tgz"
set "SHA=ddf11899adc4034a0b1596a4d644b659"
set "SHA=%SHA%ac1cc109ccaaf93d9c2c4ba83e84dd54"
call :get opencode "%URL%" 2 %SHA% -%OCVER%

set "URL=https://nodejs.org/dist/v26.15.1/node-v26.15.1-win-x64.zip"
set "SHA=d2547f11d5f9b9d227c73ae32ce7c47e"
set "SHA=%SHA%a9acfdf1fe77421268909c5e0c37de1e"
call :get node "%URL%" 1 %SHA%

set "URL=https://github.com/git-for-windows/git/releases/download"
set "URL=%URL%/v2.56.1.windows.2/MinGit-2.56.1.2-64-bit.zip"
set "SHA=e9a9cad9be796c049d2bf709aadb728d"
set "SHA=%SHA%85615011675b8e0c67548bda66f30d28"
call :get git "%URL%" 0 %SHA%

if exist "%APP%\ok-opencode*" goto :work
echo.
echo  OpenCode install nahi hua. Internet check karein aur
echo  yeh file dobara kholein.
pause
exit /b 1

:old_windows
echo  Windows 10 (version 1803) ya naya chahiye.
pause
exit /b 1

rem ---------------- KAAM ----------------
:work
set "DIR=%BOX%\projects\%NAME:"=%"
if not exist "%DIR%\" mkdir "%DIR%"
cd /d "%DIR%"
if errorlevel 1 goto :bad_name
call :opencode
if not "%ERRORLEVEL%"=="0" pause
cd /d "%BOX%"

:menu
cls
echo ==================================================
echo   FREE AI BOX
echo ==================================================
echo.
echo   1. OpenCode dobara kholein
echo   2. Naya project
echo   3. Mere projects ka folder kholein
echo   4. Free models ki list dekhein
echo   5. Free accounts jorein (limit khatam ho to)
echo   6. Box ko PC se hatayen
echo   7. Band karein
echo.
"%CHOICE%" /C 1234567 /N /M " Number dabayen: "
set "PICK=%ERRORLEVEL%"
if "%PICK%"=="1" goto :work
if "%PICK%"=="2" goto :new_project
if "%PICK%"=="3" start "" "%BOX%\projects"
if "%PICK%"=="3" goto :menu
if "%PICK%"=="4" goto :free_models
if "%PICK%"=="5" goto :accounts
if "%PICK%"=="6" goto :remove
exit /b 0

:free_models
cls
echo  OpenCode se list aa rahi hai...
set "LIST=%APP%\temp\models.txt"
call :opencode models >"%LIST%"
echo.
echo  OPENCODE: account ya key ke baghair free
call :show "/B /C:opencode/"
echo.
echo  OPENROUTER: key jorne ke baad free
call :show "/C::free /C:openrouter/openrouter/free"
echo.
echo  Model badalne ke liye OpenCode mein likhein: /models
echo.
pause
goto :menu

:new_project
echo.
set /p "NAME= Project ka naam: "
goto :work

:bad_name
echo  Naam mein sirf harf, number aur - likhein.
set "NAME=my-project"
pause
goto :menu

rem ---------------- ACCOUNTS (optional) ----------------
:accounts
cls
echo ==================================================
echo   ACCOUNTS (zaroori nahi)
echo ==================================================
echo.
echo  Der tak chalne wale, limit roz nayi:
echo   1. Google Gemini   Gmail se, taqreeban 500 requests roz
echo   2. Z.ai            GLM-4.7-Flash free
echo.
echo  Baqi:
echo   3. OpenRouter      bohat se free models, 50 requests roz
echo   4. BuildItOmi      10 lakh tokens, sirf EK DAFA  *
echo   5. One AI API Key  PAID: API 5 dollar mahana  *
echo   6. Wapas
echo.
echo   * invite link: bhejne wale ko faida ho sakta hai
echo.
echo  Apna card kahin na lagayen. Apni key kisi ko na dein.
echo.
"%CHOICE%" /C 123456 /N /M " Number dabayen: "
set "PICK=%ERRORLEVEL%"
set "ID="
if "%PICK%"=="1" set "ID=google"
if "%PICK%"=="1" set "URL=https://aistudio.google.com/apikey"
if "%PICK%"=="1" set "MODEL=Gemini 3.5 Flash Lite"
if "%PICK%"=="2" set "ID=zai"
if "%PICK%"=="2" set "URL=https://z.ai/manage-apikey/apikey-list"
if "%PICK%"=="2" set "MODEL=GLM-4.7-Flash"
if "%PICK%"=="3" set "ID=openrouter"
if "%PICK%"=="3" set "URL=https://openrouter.ai/keys"
if "%PICK%"=="3" set "MODEL=sirf woh jis ke naam mein (free) likha ho"
if "%PICK%"=="4" set "ID=builditomi"
if "%PICK%"=="4" set "URL=https://auth.builditomi.com/signup?ref=RS4HHMXH"
if "%PICK%"=="4" set "MODEL=Arka 1.2 Max"
if "%PICK%"=="5" start "" "https://oneaiapikey.com/console/sign-up?aff=oCdr"
if "%PICK%"=="5" goto :accounts
if not defined ID goto :menu
start "" "%URL%"
echo.
echo  1. Browser mein account aur API key banayen.
if "%PICK%"=="4" echo     Key yahan: https://arka.builditomi.com/keys
echo  2. Key yahan paste karein (Ctrl+V ya right click), phir
echo     Enter. Key nazar nahi ayegi. Esc = chhor dein.
echo  3. OpenCode mein /models likhein aur yeh model chunein:
echo     %MODEL%
echo.
call :opencode auth login %ID%
echo.
pause
goto :accounts

rem ---------------- HATANA ----------------
:remove
echo.
echo  Tools, saved keys aur AI ki chats delete hongi.
echo  Aap ke projects delete NAHI honge.
echo  Pehle OpenCode ki baqi windows band karein.
echo.
"%CHOICE%" /C YN /N /M " Pakka hatana hai? [Y/N]: "
if not "%ERRORLEVEL%"=="1" goto :menu
cd /d "%BOX%"
if not exist "%APP%\ok-opencode*" goto :menu
if exist "%BOX%\app-old\" rmdir /s /q "%BOX%\app-old"
ren "%APP%" app-old
if exist "%APP%\" goto :still_open
rmdir /s /q "%BOX%\app-old"
echo  Hat gaya. Projects yahan hain:
echo    "%BOX%\projects"
pause
exit /b 0

:still_open
echo  OpenCode abhi khula hai, is liye kuch delete nahi hua.
pause
goto :menu

rem ---------------- MADADGAR ----------------
:is_ready
for %%T in (opencode-%OCVER% node git) do (
  if not exist "%APP%\ok-%%T" exit /b 1
)
exit /b 0

:show
rem models.txt se chuni hui lines aur un ki ginti
set "N=0"
for /f "delims=" %%M in ('findstr %~1 "%LIST%"') do (
  set /a N+=1
  echo    %%M
)
echo    Kul: %N%
exit /b 0

:get
rem 1 = naam, 2 = address, 3 = strip, 4 = SHA256, 5 = -version
if exist "%APP%\ok-%1%5" exit /b 0
echo  %1 ...
set "F=%APP%\temp\%1.zip"
"%SYS%\curl.exe" -fL --retry 5 --retry-delay 3 -# -o "%F%" "%~2"
if not "%ERRORLEVEL%"=="0" goto :get_fail
"%SYS%\certutil.exe" -hashfile "%F%" SHA256 >"%F%.txt"
"%SYS%\findstr.exe" /I "%4" "%F%.txt" >nul
if not "%ERRORLEVEL%"=="0" goto :bad_sum
if exist "%APP%\ok-%1*" del "%APP%\ok-%1*"
if not exist "%APP%\%1" mkdir "%APP%\%1"
"%SYS%\tar.exe" -xf "%F%" -C "%APP%\%1" --strip-components %3
if not "%ERRORLEVEL%"=="0" goto :get_fail
del "%F%"
if "%1"=="node" del "%APP%\node\*.ps1" 2>nul
if not "%1"=="opencode" goto :get_ok
call :opencode --version >nul 2>&1
if not "%ERRORLEVEL%"=="0" goto :get_fail
:get_ok
echo ok>"%APP%\ok-%1%5"
echo  %1 OK
exit /b 0
:bad_sum
del "%F%"
echo  %1: checksum galat hai, file istemal nahi hui.
:get_fail
echo  %1 FAIL
exit /b 1

:opencode
rem OpenCode ko box ke andar chalao: uska ghar, settings aur temp yahin
setlocal
set "HOME=%APP%\home"
set "USERPROFILE=%HOME%"
set "APPDATA=%HOME%\AppData\Roaming"
set "LOCALAPPDATA=%HOME%\AppData\Local"
set "TEMP=%APP%\temp"
set "TMP=%APP%\temp"
for %%X in (CONFIG DATA STATE CACHE) do set "XDG_%%X_HOME="
rem OpenCode khud update na ho, warna upar wala version badal jaye
set "OPENCODE_DISABLE_AUTOUPDATE=1"
set "PATH=%SYS%;%SystemRoot%;%SYS%\WindowsPowerShell\v1.0"
set "PATH=%APP%\opencode;%APP%\node;%APP%\git\cmd;%PATH%"
if not exist "%APPDATA%" mkdir "%APPDATA%"
if not exist "%LOCALAPPDATA%" mkdir "%LOCALAPPDATA%"
set "CFG=%HOME%\.config\opencode"
if not exist "%CFG%" mkdir "%CFG%"
rem AI command chalane ya project se bahar jane se pehle poochega
if exist "%CFG%\opencode.jsonc" goto :run_opencode
(
  echo {
  echo   "$schema": "https://opencode.ai/config.json",
  echo   "update": "disable",
  echo   "permissions": [
  echo     {"action": "external_directory", "resource": "*", "effect": "ask"},
  echo     {"action": "shell", "resource": "*", "effect": "ask"}
  echo   ],
  echo   "providers": {
  echo     "builditomi": {
  echo       "name": "BuildItOmi",
  echo       "package": "@opencode/ai/providers/openai-compatible",
  echo       "settings": {"baseURL": "https://api.builditomi.com/v1"},
  echo       "models": {"arka-1.2-max": {"name": "Arka 1.2 Max"}}
  echo     }
  echo   }
  echo }
) >"%CFG%\opencode.jsonc"
if errorlevel 1 exit /b 1
:run_opencode
"%APP%\opencode\opencode.exe" %* --standalone
exit /b %ERRORLEVEL%
