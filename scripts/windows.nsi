Unicode true
!include "MUI2.nsh"
!include "FileFunc.nsh"
!include "x64.nsh"
!include "LogicLib.nsh"

Name "SpeechToText"
OutFile "${OUTPUT}"
InstallDir "$LOCALAPPDATA\Programs\SpeechToText"
RequestExecutionLevel user
SetCompressor /SOLID zlib
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "SpeechToText"
VIAddVersionKey "FileDescription" "SpeechToText Setup"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "SpeechToText contributors"
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\SpeechToText"
!define MUI_ICON "${ROOT}\app.ico"
!define MUI_UNICON "${ROOT}\app.ico"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\SpeechToText.exe"
!define MUI_FINISHPAGE_RUN_PARAMETERS "--configure"
!define MUI_FINISHPAGE_RUN_TEXT "$(Configure)"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "Spanish"

LangString Configure ${LANG_ENGLISH} "Open SpeechToText settings"
LangString Configure ${LANG_SPANISH} "Abrir los ajustes de SpeechToText"
LangString InUse ${LANG_ENGLISH} "Quit SpeechToText from the system tray and try again."
LangString InUse ${LANG_SPANISH} "Sal de SpeechToText desde la bandeja y vuelve a intentarlo."
Var ExtractOnly

Function .onInit
  ${IfNot} ${RunningX64}
    Abort
  ${EndIf}
  ${GetParameters} $0
  ClearErrors
  ${GetOptions} $0 "/EXTRACT" $1
  ${IfNot} ${Errors}
    StrCpy $ExtractOnly 1
    StrCpy $INSTDIR "$EXEDIR\SpeechToText"
    SetSilent silent
  ${Else}
    StrCpy $INSTDIR "$LOCALAPPDATA\Programs\SpeechToText"
  ${EndIf}
FunctionEnd

!macro CheckClosed
  IfFileExists "$INSTDIR\SpeechToText.exe" 0 ready
  ClearErrors
  Rename "$INSTDIR\SpeechToText.exe" "$INSTDIR\SpeechToText.exe.check"
  IfErrors locked
  Rename "$INSTDIR\SpeechToText.exe.check" "$INSTDIR\SpeechToText.exe"
  IfErrors locked ready
  locked:
    MessageBox MB_OK|MB_ICONSTOP "$(InUse)" /SD IDOK
    Abort
  ready:
!macroend

Section
  !insertmacro CheckClosed
  SetOutPath "$INSTDIR"
  File /r "${ROOT}\payload\*"
  ${If} $ExtractOnly != 1
    WriteUninstaller "$INSTDIR\Uninstall.exe"
    CreateShortcut "$SMPROGRAMS\SpeechToText.lnk" "$INSTDIR\SpeechToText.exe"
    WriteRegStr HKCU "${KEY}" "DisplayName" "SpeechToText"
    WriteRegStr HKCU "${KEY}" "DisplayVersion" "${VERSION}"
    WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\SpeechToText.exe"
    WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
    WriteRegDWORD HKCU "${KEY}" "NoModify" 1
    WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
  ${EndIf}
SectionEnd

Section "Uninstall"
  !insertmacro CheckClosed
  Delete "$SMPROGRAMS\SpeechToText.lnk"
  DeleteRegKey HKCU "${KEY}"
  !include "${ROOT}\remove.nsh"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd
