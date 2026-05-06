# 작업 기록

## 2026-05-05

- DOM HUD/menu UX 범위에서 시작 전 인트로 오버레이와 한국어 매뉴얼 패널을 추가했다.
- `src/game/systems`에 `ready` 상태와 `startGame()`을 추가해 시작 전에는 시간, 스폰, 공격이 진행되지 않도록 정리했다.
- `src/ui/hud.ts`에서 `시작하기` 버튼 또는 `Enter` 키로 실제 gameplay를 시작하도록 연결했다.
- `src/styles.css`에 시작 화면, 매뉴얼 카드, 키보드 힌트, 모바일 대응 스타일을 추가했다.
- `image_gen`으로 테디의 6프레임 모션 시트를 만들고 `public/assets/processed/player-motion.png`로 저장했다.
- `src/game/scenes/MainScene.ts`에서 idle, walk 2프레임, coffee attack, hit/recoil, dash 프레임을 상태별로 표시하도록 연결했다.
- 검증: `npm run build` 통과, Playwright로 시작 전 시간 정지, Enter 시작, 이동/Space 입력 후 렌더링, 모바일 시작 화면 버튼 가시성을 확인했다.

## 2026-05-05 추가 고도화

- `image_gen`으로 12프레임 테디 모션 시트를 새로 만들고 `public/assets/source/player-motion-12-green.png`와 `public/assets/processed/player-motion.png`로 반영했다.
- `src/game/scenes/MainScene.ts`에서 실제 이미지 크기 기반 4x3 프레임 분할로 변경하고, idle 2종, 이동 4종, 공격 3종, 피격 2종, dash 1종을 상황별로 선택하도록 고도화했다.
- `src/game/systems/simulation.ts`에서 커피 공격 타겟 우선순위를 가장 가까운 몬스터 우선으로 바꿨다. 이제 마우스 위치가 화면에 있어도 몬스터가 있으면 자동 조준한다.
- 검증: `npm run build` 통과, Playwright로 시작 후 이동/Space 입력, 점수 증가, 캔버스 렌더링, 새 스프라이트 스케일을 확인했다.

## 2026-05-06 몬스터/배경 확장

- `image_gen`으로 16종 코딩 도구 몬스터 시트를 생성하고 `public/assets/source/enemies-16-green.png`, `public/assets/processed/enemies.png`로 반영했다.
- `src/game/data/content.ts`에 데이터베이스, 배포 구름, 패키지 박스, 깨진 링크, 프롬프트 말풍선, 코드 파일, 머지 충돌, 커맨드 커서 등 8종을 추가해 총 16종으로 확장했다.
- `src/game/scenes/MainScene.ts`에서 적 시트를 실제 이미지 크기 기반 4x4 분할로 바꾸고, 적 시각 크기를 주인공과 비슷하게 키웠다. 충돌 반지름은 기존 데이터 기준을 유지했다.
- `image_gen`으로 터미널/커피 디버깅/배포 파이프라인 배경 3종을 만들고 `public/assets/arena-sector-terminal.png`, `public/assets/arena-sector-coffee.png`, `public/assets/arena-sector-deploy.png`로 저장했다.
- 배경은 단일 사각 섹터가 아니라 월드 전체 저알파 패럴랙스 레이어로 겹쳐 카메라 이동 시 더 자연스럽게 보이도록 조정했다.
- 검증: `npm run build` 통과, Playwright로 시작 후 이동/스폰/렌더링 확인, `playtest-monster-background-final.png` 캡처로 몬스터 크기와 배경 경계 문제를 확인했다.

## 2026-05-07 게임 제작 툴화

- 기존 게임 시작 화면을 `AI Game Maker Interview` 설문형 빌더로 확장했다.
- `src/game/config/gameConfig.ts`에 게임 제목, 대상, 테마, 주인공, 무기, 몬스터, 배경, 스토리, 차별성, 난이도 설정과 추천 선택지를 추가했다.
- `src/game/config/gameConfigStore.ts`를 추가해 설문 설정을 localStorage에 저장하도록 했다.
- `src/ui/hud.ts`에 초보자용 추천 칩, 설문 입력 폼, 스토리텔링/차별성 입력, `프롬프트 팩 복사`, `설정 적용하고 시작` 흐름을 구현했다.
- `src/game/systems/simulation.ts`에서 난이도 프로필이 스폰, 적 속도/체력/피해, 플레이어 체력/속도, 무기 피해에 반영되도록 했다.
- GitHub 업로드 준비를 위해 `README.md`와 `.gitignore`를 추가했다.
- 검증: `npm run build` 통과, Playwright로 설문 표시, 추천 선택지 클릭, 난이도 선택, 설정 적용 후 게임 시작을 확인했다.

## 2026-05-06 렌더링 검토

- 사용자 요청에 따라 코드/에셋 변경 없이 `MainScene`, 콘텐츠/에셋 정의, 스프라이트 크기, 배경 타일링 구조를 점검했다.
- 적 크기 조정, 새 몬스터 스프라이트시트 추가, 다중 배경/패럴랙스 전환의 코드 터치포인트와 리스크를 정리했다.
- 검증: `npm run build` 통과. Vite 대형 청크 경고는 기존 Phaser 번들 크기 이슈로 확인했다.
