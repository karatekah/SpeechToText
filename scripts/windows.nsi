Unicode true
!include "MUI2.nsh"
!include "FileFunc.nsh"
!include "x64.nsh"
!include "LogicLib.nsh"

Name "TapBeak"
OutFile "${OUTPUT}"
InstallDir "$LOCALAPPDATA\Programs\TapBeak"
RequestExecutionLevel user
SetCompressor /SOLID zlib
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "TapBeak"
VIAddVersionKey "FileDescription" "TapBeak Setup"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "Copyright (c) 2026 karatekah"
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\TapBeak"
!define MUI_ICON "${ROOT}\app.ico"
!define MUI_UNICON "${ROOT}\app.ico"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\TapBeak.exe"
!define MUI_FINISHPAGE_RUN_PARAMETERS "--configure"
!define MUI_FINISHPAGE_RUN_TEXT "$(Configure)"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "Spanish"

LangString Configure ${LANG_ENGLISH} "Open TapBeak settings"
LangString Configure ${LANG_SPANISH} "Abrir los ajustes de TapBeak"
LangString InUse ${LANG_ENGLISH} "Quit TapBeak from the system tray and try again."
LangString InUse ${LANG_SPANISH} "Sal de TapBeak desde la bandeja y vuelve a intentarlo."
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
    StrCpy $INSTDIR "$EXEDIR\TapBeak"
    SetSilent silent
  ${Else}
    StrCpy $INSTDIR "$LOCALAPPDATA\Programs\TapBeak"
  ${EndIf}
FunctionEnd

!macro CheckClosed
  IfFileExists "$INSTDIR\TapBeak.exe" 0 ready
  ClearErrors
  Rename "$INSTDIR\TapBeak.exe" "$INSTDIR\TapBeak.exe.check"
  IfErrors locked
  Rename "$INSTDIR\TapBeak.exe.check" "$INSTDIR\TapBeak.exe"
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
    CreateShortcut "$SMPROGRAMS\TapBeak.lnk" "$INSTDIR\TapBeak.exe"
    WriteRegStr HKCU "${KEY}" "DisplayName" "TapBeak"
    WriteRegStr HKCU "${KEY}" "DisplayVersion" "${VERSION}"
    WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\TapBeak.exe"
    WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
    WriteRegDWORD HKCU "${KEY}" "NoModify" 1
    WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
  ${EndIf}
SectionEnd

Section "Uninstall"
  !insertmacro CheckClosed
  Delete "$SMPROGRAMS\TapBeak.lnk"
  DeleteRegKey HKCU "${KEY}"
  !include "${ROOT}\remove.nsh"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd
