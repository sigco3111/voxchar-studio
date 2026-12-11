# 효과 출처와 라이선스 / VFX credits

| 적용 위치 | 출처 및 사용분 | 라이선스 |
| --- | --- | --- |
| 스튜디오 | [Patch PixelFX / 한글 포크](https://github.com/sigco3111/pixelfx-ko), commit `12631e3`: 244종 전체. 기본 모션 자동 효과 3종은 투명 PNG 및 타임라인 JSON, 카탈로그는 PixelFX 렌더러를 사용. | [MIT](pixelfx/LICENSE); [추가 NOTICE](pixelfx/NOTICE.md) |
| 기본 연습장 | [Effekseer 한글 포크](https://github.com/sigco3111/effekseer-ko), commit `1c22381`: 공식 샘플 전체 33종과 필요한 리소스. [샘플별 원작자와 출처](effekseer/LICENCE-NOTES.md). | [공식 샘플 CC0](effekseer/SAMPLES-LICENCE-readme.txt); [런타임 1.80.8 MIT](effekseer/LICENSE), [Patch 래퍼 MIT](effekseer/LICENSE-PATCH) |
| 원소 마법 연습장 | [Elements 한글 포크](https://github.com/sigco3111/elements-ko), commit `7bdb23e`: Ultra Elements (Humpalumps) 및 게임 래퍼 (Patch); 정적 ES 모듈로 로딩하는 전체 주문 39종. | [Patch MIT](../../examples/arena-elements/vendor/elements/LICENSE); [Ultra Elements MIT](../../examples/arena-elements/vendor/elements/lib/ultra-elements/LICENSE), [서드파티 고지](../../examples/arena-elements/vendor/elements/lib/ultra-elements/THIRD_PARTY_NOTICES.md); [Three.js 0.186.1 MIT](../../examples/arena-elements/vendor/three186/LICENSE) |

Galmuri 글꼴은 기존 [OFL](../../vendor/Galmuri-OFL.md) 고지를 따릅니다. 위 데모들의 배경 에셋이나 별도 글꼴은 가져오지 않았습니다.

PixelFX 시트 원본 재생성: 포크에서 `node tools/render.mjs melee/sword-slash impacts/hit-spark --no-actor --sheet`, `node tools/render.mjs impacts/ground-slam --no-actor --sheet --fps 12`.
