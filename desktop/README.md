# NIEMI LOOP 데스크톱

웹 작업 화면을 Electron의 앱 전용 로컬 주소에서 실행하고, 별도 JUCE 프로세스에서 설치된 플러그인을 실행합니다. Mac에서는 VST3와 AUv2, Windows에서는 VST3를 대상으로 합니다.

## 빌드

이 저장소의 `dist/`까지 포함한 체크아웃에서 작업합니다. 대상 OS에서 Node.js, CMake 3.22 이상, Git을 설치하세요. Mac은 Xcode Command Line Tools, Windows는 Visual Studio 2022의 C++ 데스크톱 개발 도구와 Windows SDK가 필요합니다.

```sh
cd desktop
npm ci
npm run package:desktop
```

결과는 `desktop/dist/`에 생성됩니다. Mac은 DMG, Windows는 NSIS 설치 파일입니다. 실행한 Node.js와 같은 아키텍처로 빌드하므로 Apple Silicon과 Intel 빌드는 각각 해당 아키텍처의 Node.js를 사용하세요. 플러그인과 호스트 아키텍처도 일치해야 합니다.

개발 중 실행하려면 `npm run prepare:native` 후 `npx electron .`을 실행하세요.

## 서명 배포

- **Mac** · Developer ID Application 인증서가 있는 키체인이나 `CSC_LINK`와 `CSC_KEY_PASSWORD`를 준비합니다. Apple 공증용 `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`를 환경에 설정하고 `npm run package:signed`로 빌드합니다. 배포 전에 `codesign --verify --deep --strict <앱 경로>`, `xcrun stapler validate <앱 경로>`, `spctl --assess --type execute <앱 경로>`를 확인합니다. 공증에는 Apple 계정과 네트워크 접근이 필요합니다.
- **Windows** · Authenticode 코드 서명 인증서를 준비하고 `WIN_CSC_LINK`와 `WIN_CSC_KEY_PASSWORD`를 설정한 뒤 `npm run package:signed`를 실행합니다. 설치 파일의 서명은 PowerShell의 `Get-AuthenticodeSignature`로 확인합니다. SmartScreen은 인증서 서명 외에 배포 평판도 평가합니다.

인증서와 비밀번호는 저장소에 넣지 않습니다. JUCE 사용과 배포에는 해당 JUCE 라이선스 조건이 적용됩니다.

## 사용과 현재 지원 범위

1. 운영체제에 스테레오 VST3 또는 AUv2 이펙터를 설치합니다.
2. 데스크톱 앱의 **믹서 → 인서트 + → VST3 / AU 플러그인**에서 이펙터를 고릅니다.
3. 왼쪽 **INSERT SLOT**에서 이펙터 이름을 누른 뒤 **플러그인 설정 열기**를 눌러 네이티브 설정창을 엽니다.
4. 프로젝트를 저장하면 플러그인 식별자, 순서, 바이패스, Mix, 플러그인이 제공하는 상태 데이터를 함께 저장합니다.

개발 빌드는 스테레오 오디오 이펙터를 실시간으로 처리합니다. 플러그인 악기, AUv3, 플러그인 지연 보정, 네이티브 인서트가 켜진 상태의 오프라인 바운스 및 내보내기는 후속 범위입니다. 인서트당 2,048프레임의 전송 버퍼와 플러그인 자체 처리 지연이 생깁니다. 호스트에서 정해진 시간 안에 블록을 반환하지 못하면 해당 블록은 원본 신호로 재생됩니다. 활성 네이티브 인서트를 포함한 내보내기는 오류를 표시합니다.

Mac과 Windows 릴리스 전에는 각 OS에서 실제 이펙터 검색, 추가, 설정창, 저장 후 복원, 설치 및 서명 확인을 실행해야 합니다.

연결된 GitHub 저장소에서는 **Desktop installers** 워크플로가 Windows x64, Mac Apple Silicon, Mac Intel 설치 파일을 빌드하고 작업 결과에 첨부합니다. 서명 빌드는 기본값입니다. Mac은 `MAC_CSC_LINK`, `MAC_CSC_KEY_PASSWORD`와 위 Apple 공증 환경 이름을, Windows는 `WIN_CSC_LINK`, `WIN_CSC_KEY_PASSWORD`를 GitHub Actions 비밀값으로 연결합니다.
