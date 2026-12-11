# Voxchar Studio — 복셀 캐릭터 스튜디오

게임과 무관하게 범용으로 쓸 수 있는 코드 기반 복셀 캐릭터 스튜디오입니다. 기본 상자 파츠와 보유 복셀 파츠를 조립하고, 절차형 애니메이션으로 포즈를 잡습니다. 만든 캐릭터는 외형 코드로 **다른 게임에서도 그대로 불러와 쓸 수 있습니다**.

- **스튜디오 (Pages)**: https://sigco3111.github.io/voxchar-studio/editor/
- **재사용 예제 (Pages)**: https://sigco3111.github.io/voxchar-studio/examples/arena-reuse/

> 이 저장소에 보유 복셀 모듈의 출처와 재사용 예제가 포함되어 있습니다.

## 보유 복셀 파츠 359종

머리 64 · 몸통 60 · 팔 33 · 다리 33 · 손 장비 93 · 방패 15 · 장식 61. 기존 옵션은 그대로입니다. 손 장비 93종에는 같은 모양의 재질 변형 12종이 포함됩니다. 치비 영웅 14인의 머리·몸통·팔·다리 세트와 치비 무기·모자·방패·장식도 포함합니다. 모든 파츠는 카테고리별 미리보기 선택기 하나에서 기본 파츠와 보유 복셀 파츠를 함께 고릅니다. 새 장식은 머리·등·허리·가슴에 하나씩 달 수 있습니다. 원본 색을 쓰는 파츠는 기존 팔레트 조절의 영향을 받지 않습니다. 각진 투구는 금속 색을 따라갑니다.

- [파츠별 출처·라이선스와 보류 사유](docs/voxel-module-sources.md) · [CC BY 귀속 및 변경 내역](assets/licenses/VOXEL-ASSET-CREDITS.txt)
- [복사해서 쓸 외형 코드 23개](docs/voxel-example-codes.txt)
- [스튜디오 걷기](docs/screenshots/voxel/studio-walk.png) · [같은 코드로 연습장 걷기](docs/screenshots/voxel/arena-walk.png) · [내려치기](docs/screenshots/voxel/arena-smash.png) · [뒷모습](docs/screenshots/voxel/arena-rear.png)

[신규 룬 경비병](docs/screenshots/expansion-4/guard-walk.png) · [어인](docs/screenshots/expansion-4/fish-walk.png) · [해골](docs/screenshots/expansion-4/skeleton-walk.png) · [바시티 탐험가](docs/screenshots/expansion-4/varsity-walk.png)

![보유 파츠를 입힌 폐광 경비대](docs/screenshots/voxel/studio-walk.png)

## 구조 — 생성 코드와 편집 화면 분리

```
lib/                 생성 코드 (게임이 가져가는 부분, UI 없음)
  voxchar.js           파츠 빌더 + buildCharacter(spec) + 모션 클립 (three.js)
  spec.js              스펙 스키마·프리셋·외형 코드 encode/decode (three.js 무의존)
  voxel-module-*.js    보유 파츠 정의 및 메시·팔레트 데이터
  voxel-modules.js     모델 데이터 로드·장착, 동기 실행/별도 다운로드 없음
editor/              편집 화면 (lib를 소비하는 하나의 클라이언트)
  index.html, editor.js, scene.js
examples/
  arena-reuse/         재사용 검증 예제: 스튜디오와 별개의 장면에서
                       외형 코드를 실제로 불러와 캐릭터 생성
vendor/              three.module.js, Galmuri 폰트 (OFL)
assets/audio/        UI 효과음 — Kenney UI Audio (CC0, 게임 에셋 라이브러리 수록분)
capture/             헤드리스 검증·스크린샷 하네스 (puppeteer-core)
docs/screenshots/    README용 실제 화면
```

게임에서는 `lib/` 전체와 three.js가 필요합니다. 에디터와 예제는 둘 다 그 위의 소비자입니다.

## 실행 (로컬)

```bash
python3 -m http.server 8000
# http://localhost:8000/editor/            스튜디오
# http://localhost:8000/examples/arena-reuse/  재사용 예제
```

정적 서버면 충분합니다(file:// 는 ES 모듈 제한으로 안 열림).

## 스튜디오 기능

- 캐릭터 슬롯: 추가·삭제·이름 변경, 브라우저 로컬 저장소에 자동 저장
- 기본 파츠 + 보유 복셀 파츠. 미리보기 썸네일 선택기로 통일된 파츠 선택. 기본 장식은 복수 선택, 보유 장식은 머리·등·허리·가슴에 한 개씩 장착.
- 팔레트 11슬롯, 키(×0.7–1.6)·폭 슬라이더
- 공격 모션 지정(찌르기/내려치기/돌진/활 쏘기/마법 시전/베기/올려치기/투척/회전 베기/방패 강타/발차기 11종) + 전 모션 미리보기(대기/걷기/달리기/점프/찌르기/내려치기/돌진/활 쏘기/마법 시전/베기/올려치기/투척/회전 베기/방패 강타/발차기/방어/피격/쓰러지기/절하기/인사/응원/춤/비틀거리기/잠들기 24종)
- 전투 검증 시퀀스: 슬롯 1 vs 2가 걸어 들어와 공격→피격→돌진→피격 (결정적, 6.4초)
- **외형 코드**: base64url(JSON) 문자열로 발급·복사·붙여넣기. 이름·체형·공격 모션까지 포함
- 현재 화면 PNG 저장, UI 효과음(CC0) 온/오프

| 민병대원 프리셋 | 종탑 파수꾼 프리셋 | 전투 검증 |
| --- | --- | --- |
| ![민병대원](docs/screenshots/preset-militia.png) | ![종탑 파수꾼](docs/screenshots/preset-watcher.png) | ![전투](docs/screenshots/seq-attack.png) |

## 게임에서 재사용하기

이 저장소의 `lib/` 전체를 프로젝트에 복사하고 three.js를 준비하세요. 신규 ID를 포함한 코드는 이 모듈이 없는 기존 공개판에서 지원되지 않습니다. 기존 기본 파츠 코드 형식(v1)은 유지했습니다.

```js
import { buildCharacter, CLIPS } from './lib/voxchar.js';
import { decodeSpec, normalizeSpec } from './lib/spec.js';

const spec = normalizeSpec(decodeSpec(외형_코드));   // 스튜디오에서 발급
const rig = buildCharacter(spec);                     // three.js Group 포함
scene.add(rig.root);

// 매 프레임: 클립으로 포즈 (idle/walk/thrust/smash/charge/hit)
CLIPS.walk(rig, t);          // idle·walk는 시간 t(초) 기반 루프
CLIPS.thrust(rig, u);        // 공격·피격은 클립 진행도 u(0~1) 기반
```

실제 동작 예시는 `examples/arena-reuse/` (스튜디오와 별개의 연습장 장면에서 코드로 캐릭터를 불러옴)에 있습니다. URL에 `?code=...` 를 붙여 바로 확인할 수도 있습니다.

![재사용 예제](docs/screenshots/arena-reuse.png)

## 검증

```bash
npm install        # puppeteer-core (시스템 Chrome 사용)
npm run verify     # 기존 24개 동작 확인
npm run verify:voxel # 보유 파츠 및 별도 연습장 확인
```

헤드리스 Chrome으로 24개 항목을 검증합니다: 에디터 로드, 프리셋 슬롯, UI 파츠 변경, 슬롯 추가, 코드 발급, 로컬 저장소 유지, 프리셋·전투 스틸 캡처, **예제에서 에디터 발급 코드 불러오기(이름·파츠·팔레트 일치)**, 코드 왕복 변환 일치, 24개 모션 렌더. 마지막 실행: 24/24 통과.

보유 파츠 검증은 [결과 JSON](docs/voxel-verification.json)에 기록했습니다. 359종의 메시 장착과 24개 동작의 각 21개 지점(총 180,936포즈), 외형 코드 15종(기존 9종 포함)의 재인코딩 일치, 스튜디오와 연습장 간 23개 조합의 코드 일치, 신규 대표 조합 8종의 걷기·베기 동작 렌더를 확인했습니다. 모든 파츠 조합의 물리 충돌, 활 쏘기의 화살 발사 연출(동작만 구현), 실제 iPhone 입력은 검증 범위가 아닙니다.

검증 모드(캡처) URL: `editor/?capture=1&mode=preview&slot=0&motion=walk&solo=1`,
`?capture=1&mode=seq&t=2.95` 등. `window.__setTime/__setPreview/__setCam/__getCode/__loadCode` 훅 제공.

## 사용한 보유 에셋 (게임 에셋 라이브러리)

- **Galmuri 비트맵 한글 폰트** (Galmuri9·Galmuri11, OFL) — UI 폰트. `assets-ui-icons` 수록분
- **Kenney UI Audio** (CC0) — 버튼 효과음 3종. `assets-audio` 수록분, 라이선스: `assets/audio/KENNEY-LICENSE.txt`

기본 캐릭터·장면은 코드 생성입니다. 선택 파츠 359종은 [별도 출처 표](docs/voxel-module-sources.md)에서 확인할 수 있습니다.

## 모션 효과 (VFX)

- 편집기: 베기·피격·착지에 PixelFX를 자동으로 표시합니다. "PixelFX 전체 효과"를 펼치면 21개 분류에서 244종을 골라 현재 캐릭터로 재생할 수 있습니다. 픽셀 효과를 켠 상태의 PNG에는 보이는 효과가 포함됩니다.
- 기본 연습장: "3D 효과"를 켜면 Effekseer가 로드됩니다. 베기/피격의 스파크와 막기의 보호막은 그대로이며, 목록에서 33종을 개별 재생할 수 있습니다. WebGL2 필요.
- [원소 마법 연습장](examples/arena-elements/): 같은 외형 코드를 붙여넣거나 주소의 `?code=…`로 불러오고 전체 목록에서 화염구·낙뢰·빙결창을 포함한 주문 39종을 골라 시전할 수 있습니다. 별도 Three.js 0.186.1과 WebGL2/`EXT_color_buffer_float`가 필요합니다. 첫 시전 전에 해당 주문을 준비합니다. 처음 방문하면 준비 진행률을 표시합니다. `픽셀 효과 (244종)`을 펼치면 별도 목록이 불러와집니다. 표적형 효과는 수정에서, 근접·버프형 효과는 시전자 쪽에서 재생됩니다.

외형 코드 v1과 캐릭터 생성 라이브러리는 변경하지 않습니다. [전체 효과 목록과 주문 설명](docs/effect-inventory.md) · [이펙트 출처 및 라이선스](assets/vfx/CREDITS.md)

## 라이선스

코드: MIT ([LICENSE](LICENSE)). three.js: [MIT](vendor/THREE-LICENSE.txt). Galmuri 폰트: [OFL 1.1](vendor/Galmuri-OFL.md). Kenney UI Audio와 대부분의 보유 복셀 파츠: CC0. John B. Marine의 Voxel Character Starter Pack 파츠는 [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)이며, 정적 VOX 모델을 분리·재배치했습니다. The Lost Storm에서 가져온 투구 6종은 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)입니다. [에셋 크레디트](assets/licenses/VOXEL-ASSET-CREDITS.txt).
