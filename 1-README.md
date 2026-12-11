# voxchar-studio — 복셀 캐릭터 제작기

각진 복셀 판타지 게임 「스물여덟 번째 밤」의 캐릭터를 만들고, **다른 게임에서도 그대로 불러와 쓸 수 있는** 코드 기반 복셀 캐릭터 툴입니다. 외부 모델 에셋 없이 상자(box) 코드만으로 캐릭터를 조립하고, 절차형 애니메이션 클립으로 포즈를 잡습니다.

- **제작기 (Pages)**: https://sigco3111.github.io/voxchar-studio/editor/
- **재사용 예제 (Pages)**: https://sigco3111.github.io/voxchar-studio/examples/arena-reuse/

![제작기 화면](docs/screenshots/editor-ui.png)

## 구조 — 생성 코드와 편집 화면 분리

```
lib/                 생성 코드 (게임이 가져가는 부분, UI 없음)
  voxchar.js           파츠 빌더 + buildCharacter(spec) + 모션 클립 (three.js)
  spec.js              스펙 스키마·프리셋·외형 코드 encode/decode (three.js 무의존)
editor/              편집 화면 (lib를 소비하는 하나의 클라이언트)
  index.html, editor.js, scene.js
examples/
  arena-reuse/         재사용 검증 예제: 제작기와 별개의 장면에서
                       외형 코드를 실제로 불러와 캐릭터 생성
vendor/              three.module.js, Galmuri 폰트 (OFL)
assets/audio/        UI 효과음 — Kenney UI Audio (CC0, 게임 에셋 라이브러리 수록분)
capture/             헤드리스 검증·스크린샷 하네스 (puppeteer-core)
docs/screenshots/    README용 실제 화면
```

게임이 필요로 하는 것은 `lib/` 두 파일뿐입니다. 에디터와 예제는 둘 다 그 위의 소비자입니다.

## 실행 (로컬)

```bash
python3 -m http.server 8000
# http://localhost:8000/editor/            제작기
# http://localhost:8000/examples/arena-reuse/  재사용 예제
```

정적 서버면 충분합니다(file:// 는 ES 모듈 제한으로 안 열림).

## 제작기 기능

- 캐릭터 슬롯: 추가·삭제·이름 변경, 브라우저 로컬 저장소에 자동 저장
- 파츠: 머리 5 · 몸통 4 · 다리 2 · 팔 3 · 무기 3 · 방패 3 · 장식 4(복수 선택)
- 팔레트 11슬롯, 키(×0.7–1.6)·폭 슬라이더
- 공격 모션 지정(찌르기/내려치기/돌진) + 전 모션 미리보기(대기/걷기/찌르기/내려치기/돌진/피격)
- 전투 검증 시퀀스: 슬롯 1 vs 2가 걸어 들어와 공격→피격→돌진→피격 (결정적, 6.4초)
- **외형 코드**: base64url(JSON) 문자열로 발급·복사·붙여넣기. 이름·체형·공격 모션까지 포함
- 현재 화면 PNG 저장, UI 효과음(CC0) 온/오프

| 민병대원 프리셋 | 종탑 파수꾼 프리셋 | 전투 검증 |
| --- | --- | --- |
| ![민병대원](docs/screenshots/preset-militia.png) | ![종탑 파수꾼](docs/screenshots/preset-watcher.png) | ![전투](docs/screenshots/seq-attack.png) |

## 게임에서 재사용하기

외형 코드 하나면 됩니다. `lib/` 두 파일을 프로젝트에 복사하고:

```js
import { buildCharacter, CLIPS } from './lib/voxchar.js';
import { decodeSpec, normalizeSpec } from './lib/spec.js';

const spec = normalizeSpec(decodeSpec(외형_코드));   // 제작기에서 발급
const rig = buildCharacter(spec);                     // three.js Group 포함
scene.add(rig.root);

// 매 프레임: 클립으로 포즈 (idle/walk/thrust/smash/charge/hit)
CLIPS.walk(rig, t);          // idle·walk는 시간 t(초) 기반 루프
CLIPS.thrust(rig, u);        // 공격·피격은 클립 진행도 u(0~1) 기반
```

실제 동작 예시는 `examples/arena-reuse/` (제작기와 별개의 연습장 장면에서 코드로 캐릭터를 불러옴)에 있습니다. URL에 `?code=...` 를 붙여 바로 확인할 수도 있습니다.

![재사용 예제](docs/screenshots/arena-reuse.png)

## 검증

```bash
npm install        # puppeteer-core (시스템 Chrome 사용)
npm run verify     # node capture/capture.js
```

헤드리스 Chrome으로 15개 항목을 검증합니다: 에디터 로드, 프리셋 슬롯, UI 파츠 변경, 슬롯 추가, 코드 발급, 로컬 저장소 유지, 프리셋·전투 스틸 캡처, **예제에서 에디터 발급 코드 불러오기(이름·파츠·팔레트 일치)**, 코드 왕복 변환 일치, 6개 모션 렌더. 마지막 실행: 15/15 통과.

검증 모드(캡처) URL: `editor/?capture=1&mode=preview&slot=0&motion=walk&solo=1`,
`?capture=1&mode=seq&t=2.95` 등. `window.__setTime/__setPreview/__setCam/__getCode/__loadCode` 훅 제공.

## 사용한 보유 에셋 (게임 에셋 라이브러리)

- **Galmuri 비트맵 한글 폰트** (Galmuri9·Galmuri11, OFL) — UI 폰트. `assets-ui-icons` 수록분
- **Kenney UI Audio** (CC0) — 버튼 효과음 3종. `assets-audio` 수록분, 라이선스: `assets/audio/KENNEY-LICENSE.txt`

캐릭터·장면은 코드 생성이라 모델 에셋을 쓰지 않습니다.

## 라이선스

코드: MIT (LICENSE). Galmuri 폰트: OFL 1.1. Kenney UI Audio: CC0.
