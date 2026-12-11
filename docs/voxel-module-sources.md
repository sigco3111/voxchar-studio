# 보유 복셀 파츠 출처와 라이선스

2026-12-11 기준. Voxchar Studio `836f73a`를 바탕으로 만든 복셀 파츠 확장판. 라이브러리 색인 `715e595`(2,766팩)에서 후보를 고르고 ZIP/GLB 실물을 확인했다. 새 모듈 전부 CC0 1.0. 원본 작성자·파일·변경 사항은 아래에 기록했다. **새 파츠는 1차 65종 + 2차 62종 + 3차 68종 = 등록 선택지 195종이며, 1차의 12종은 동일한 손 장비 모양의 재질 변형이다.** 2차·3차 확장(아래 별도 절)은 사용자 추가 요청으로 진행했다. 왼팔·오른팔 세트와 왼다리·오른다리 세트는 각각 한 종으로 셌다.

| 코드 | 출처·권리 확인 | 추가 |
| --- | --- | ---: |
| Q | [Quaternius · Cube World Kit (Aug 2023)](https://quaternius.com/packs/cubeworldkit.html) · [보유 ZIP](https://github.com/sigco3111/assets-3d-lowpoly/raw/main/cube-world-kit/cube-world-kit.zip). 원작 페이지 License의 CC0 링크를 확인. | 41 |
| F | [FuzzyManStudios · Medieval Theme Voxels](https://opengameart.org/content/medieval-theme-voxels-asset-pack) · [보유 ZIP](https://github.com/sigco3111/assets-3d-lowpoly-3/raw/main/medieval-theme-voxels/medieval-theme-voxels.zip). 원작 OpenGameArt 페이지의 CC0를 확인. | 15 |
| A | [ZaddyFi · Voxel Chibi Adventurers (무료판)](https://zaddyfi.itch.io/chibi-adventurers) · itch.io 무료 다운로드 `chibi-adventurers-free.zip`(upload 20330985). ZIP 동봉 `LICENSE.txt`가 CC0 1.0임을 확인. 유료 프리미엄 6종은 무료 ZIP에 없고 사용하지 않았다. | 48 |
| Z | [ZaddyFi · Voxel Dungeon Kit](https://zaddyfi.itch.io/dungeon-kit) · [보유 프로젝트의 Free Core 사본과 라이선스](https://github.com/sigco3111/od-defense/tree/35a499a3602e2676bbee74128e94d97d44ad5460/assets3d/dungeon). 원작 페이지에서 무료분 CC0 1.0 및 AI 보조 표시 확인. 사본과 [동봉 CC0 문서](../assets/licenses/ZaddyFi-CC0.txt) 대조. 라이브러리 색인의 ZIP 자체는 2바이트여서 사용하지 않았다. 유료분 제외. | 9 |

공통 라이선스: [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/). 원본 ZIP/전체 캐릭터·관절·애니메이션은 복제하지 않았다. 편집에 쓰는 실행 데이터는 방문 시 별도 모델 URL을 요청하지 않는다.

## 보류 / 제외

- **Kenney Voxel Pack**: [실제 2D 타일과 스프라이트](https://kenney.nl/assets/voxel-pack). 이번 3D 관절에 장착할 메시가 없다.
- **Voxel Low Poly Hybrid Cave Pack**: [원본](https://opengameart.org/content/voxel-low-poly-hybrid-cave-pack)은 동굴 환경 중심. 잘 맞는 착용물 없음.
- **Modular RPG Characters / Ultimate Modular Men · Women / LowPoly Medieval Weapons / KayKit 기사 투구 샘플**: 기존 복셀 실루엣과 우선순위가 다르다. 특히 몸/옷은 외부 뼈대·스킨 웨이트를 별도로 맞춰야 하고, 앞선 KayKit 투구는 턱 가리개·둥근 면이 도드라졌다. 이번 묶음에는 일부러 추가하지 않았다.
- **Cube World Kit**: 기존 인간 캐릭터의 메시에는 관절 경계를 가로지르는 트라이앵글이 있어 통째로 자르지 않았다. 동물·배경·건물·보석 광석 등은 착용 슬롯 용도 아님. 해골 기사 투구의 분리된 큰 깃털과 어깨 조각은 크기·접촉 때문에 보류. 3차에서 미사용분을 다시 확인: `Hedgehog`는 네발 동물이라 인간형 팔·다리 관절에 대응하지 않고, `Tools` 16종은 전부 등록됨. 신규 채택 없음.
- **Medieval Theme Voxels**: 363개 중 대부분은 지형·상점·가구·환경 장식이다. 중복 색만 다른 책/두루마리, 평면 표식과 벽걸이 광원, 장착하면 어색한 작업 소품은 늘리지 않았다. 활은 외형만 추가했고 화살·당기기/발사 모션은 제외했다. 3차에서 363종 이름을 다시 훑어 착용 가능 후보만 추림: 채택은 `Decoration - Table - Mug`(맥주 잔) 1종. `Goblin Idol`(14×14×40의 큰 토템 조각), `Resource - Ingot`(광물 덩어리), `Weapon - Arrow`(단독 장착 위치가 애매), `Potion - Container/Contents`(던전 킷 물약 4종과 용도 중복), 횃불 변형 2종(`Light - Short/Tall Torch`, 기존 횃불과 중복), `Decoration - Armor Stand`(진열대 포함 소품)는 제외.
- **Voxel Dungeon Kit**: 무료분으로 확인한 보유 사본에서 작은 부속물만 골랐다. 세트피스, 소품 무더기, 중복 보석/소품, 유료분은 제외했다. 3차에서 GLB 139종을 다시 훑어 `goblet`(성배)·`idol`(던전 우상) 2종을 추가. `armor_stand`(갑옷+거치대 일체형이라 관절 분리 불가), `torch_standing`/`candelabra`(세움 조명), `coin_pile`/`gold_bars`/`gem_pile`(바닥 소품), 가구·벽·바닥·함정 등 나머지는 착용물이 아니어서 제외.
- **Voxel Chibi Adventurers**: 1차에는 보유 색인에 없어 보류했으나, 2차에서 무료 CC0판 ZIP을 확보해 48종을 추가했다(아래 2차 확장 절 참고). 3차에서 같은 ZIP의 잔여 후보를 전수 재검토해 25종을 더 추가했다(아래 3차 확장 절 참고).

## 파츠별 원본 및 개조 기록


### 머리

| 이름 / 파츠 ID | 출처·라이선스 | 원본 | 변경 |
| --- | --- | --- | --- |
| 고블린 머리 `cwGoblinHead` | Q · CC0 1.0 | `Enemies/glTF/Goblin.gltf / Head` | 원본 관절 단위로 분리, 기존 애니메이션 피벗에 다시 장착 |
| 좀비 머리 `cwZombieHead` | Q · CC0 1.0 | `Enemies/glTF/Zombie.gltf / Head` | 원본 관절 단위로 분리, 기존 애니메이션 피벗에 다시 장착 |
| 악마 머리 `cwDemonHead` | Q · CC0 1.0 | `Enemies/glTF/Demon.gltf / Head` | 원본 관절 단위로 분리, 기존 애니메이션 피벗에 다시 장착 |
| 설인 머리 `cwYetiHead` | Q · CC0 1.0 | `Enemies/glTF/Yeti.gltf / Head` | 원본 관절 단위로 분리, 기존 애니메이션 피벗에 다시 장착 |
| 해골 머리 `cwSkeletonHead` | Q · CC0 1.0 | `Enemies/glTF/Skeleton.gltf / Head` | 원본 관절 단위로 분리, 기존 애니메이션 피벗에 다시 장착 |
| 마법사 머리 `cwWizardHead` | Q · CC0 1.0 | `Enemies/glTF/Wizard.gltf / Head` | 원본 관절 단위로 분리, 기존 애니메이션 피벗에 다시 장착 |
| 해골 기사의 각진 투구 `cwSkeletonArmor` | Q · CC0 1.0 | `Enemies/glTF/Skeleton_Armor.gltf / Armor > Head` | 투구 쉘에서 어깨와 깃털 제외, 기본 얼굴 위에 금속 팔레트 적용 |

### 몸통

| 이름 / 파츠 ID | 출처·라이선스 | 원본 | 변경 |
| --- | --- | --- | --- |
| 고블린 몸통 `cwGoblinBody` | Q · CC0 1.0 | `Enemies/glTF/Goblin.gltf / Body` | 원본 관절 단위로 분리, 기존 애니메이션 피벗에 다시 장착 |
| 좀비 몸통 `cwZombieBody` | Q · CC0 1.0 | `Enemies/glTF/Zombie.gltf / Body` | 원본 관절 단위로 분리, 기존 애니메이션 피벗에 다시 장착 |
| 악마 몸통 `cwDemonBody` | Q · CC0 1.0 | `Enemies/glTF/Demon.gltf / Body` | 원본 관절 단위로 분리, 기존 애니메이션 피벗에 다시 장착 |
| 설인 몸통 `cwYetiBody` | Q · CC0 1.0 | `Enemies/glTF/Yeti.gltf / Body` | 원본 관절 단위로 분리, 기존 애니메이션 피벗에 다시 장착 |
| 해골 몸통 `cwSkeletonBody` | Q · CC0 1.0 | `Enemies/glTF/Skeleton.gltf / Body` | 원본 관절 단위로 분리, 기존 애니메이션 피벗에 다시 장착 |
| 마법사 몸통 `cwWizardBody` | Q · CC0 1.0 | `Enemies/glTF/Wizard.gltf / Body` | 원본 관절 단위로 분리, 기존 애니메이션 피벗에 다시 장착 |
| 공방 흉갑 조각 `fmBreastplate` | F · CC0 1.0 | `Models.vox / Crafting - Table - Armor - Chest` | 가슴 앞판으로 개조, 기본 가죽 갑옷과 결합 |

### 팔

| 이름 / 파츠 ID | 출처·라이선스 | 원본 | 변경 |
| --- | --- | --- | --- |
| 고블린 팔 `cwGoblinArm` | Q · CC0 1.0 | `Enemies/glTF/Goblin.gltf / Arm.R + Arm.L` | 두 팔/다리 한 세트, 원래 자세를 풀어 Voxchar 관절에 장착 |
| 좀비 팔 `cwZombieArm` | Q · CC0 1.0 | `Enemies/glTF/Zombie.gltf / Arm.R + Arm.L` | 두 팔/다리 한 세트, 원래 자세를 풀어 Voxchar 관절에 장착 |
| 악마 팔 `cwDemonArm` | Q · CC0 1.0 | `Enemies/glTF/Demon.gltf / Arm.R + Arm.L` | 두 팔/다리 한 세트, 원래 자세를 풀어 Voxchar 관절에 장착 |
| 설인 팔 `cwYetiArm` | Q · CC0 1.0 | `Enemies/glTF/Yeti.gltf / Arm.R + Arm.L` | 두 팔/다리 한 세트, 원래 자세를 풀어 Voxchar 관절에 장착 |
| 해골 팔 `cwSkeletonArm` | Q · CC0 1.0 | `Enemies/glTF/Skeleton.gltf / Arm.R + Arm.L` | 두 팔/다리 한 세트, 원래 자세를 풀어 Voxchar 관절에 장착 |
| 마법사 팔 `cwWizardArm` | Q · CC0 1.0 | `Enemies/glTF/Wizard.gltf / Arm.R + Arm.L` | 두 팔/다리 한 세트, 원래 자세를 풀어 Voxchar 관절에 장착 |

### 다리

| 이름 / 파츠 ID | 출처·라이선스 | 원본 | 변경 |
| --- | --- | --- | --- |
| 고블린 다리 `cwGoblinLeg` | Q · CC0 1.0 | `Enemies/glTF/Goblin.gltf / Leg.R + Leg.L` | 두 팔/다리 한 세트, 원래 자세를 풀어 Voxchar 관절에 장착 |
| 좀비 다리 `cwZombieLeg` | Q · CC0 1.0 | `Enemies/glTF/Zombie.gltf / Leg.R + Leg.L` | 두 팔/다리 한 세트, 원래 자세를 풀어 Voxchar 관절에 장착 |
| 악마 다리 `cwDemonLeg` | Q · CC0 1.0 | `Enemies/glTF/Demon.gltf / Leg.R + Leg.L` | 두 팔/다리 한 세트, 원래 자세를 풀어 Voxchar 관절에 장착 |
| 설인 다리 `cwYetiLeg` | Q · CC0 1.0 | `Enemies/glTF/Yeti.gltf / Leg.R + Leg.L` | 두 팔/다리 한 세트, 원래 자세를 풀어 Voxchar 관절에 장착 |
| 해골 다리 `cwSkeletonLeg` | Q · CC0 1.0 | `Enemies/glTF/Skeleton.gltf / Leg.R + Leg.L` | 두 팔/다리 한 세트, 원래 자세를 풀어 Voxchar 관절에 장착 |
| 마법사 다리 `cwWizardLeg` | Q · CC0 1.0 | `Enemies/glTF/Wizard.gltf / Leg.R + Leg.L` | 두 팔/다리 한 세트, 원래 자세를 풀어 Voxchar 관절에 장착 |
| 공방 정강이 덧판 `fmGreaves` | F · CC0 1.0 | `Models.vox / Crafting - Table - Armor - Leggings` | 정강이 앞 덧판으로 개조, 기본 바지와 결합 |

### 손 장비

| 이름 / 파츠 ID | 출처·라이선스 | 원본 | 변경 |
| --- | --- | --- | --- |
| 나무 검 `cwSwordWood` | Q · CC0 1.0 | `Tools/glTF/Sword_Wood.gltf` | 원본 팔레트, 오른손 장착 |
| 돌 검 `cwSwordStone` | Q · CC0 1.0 | `Tools/glTF/Sword_Stone.gltf` | 원본 팔레트, 오른손 장착 |
| 금빛 검 `cwSwordGold` | Q · CC0 1.0 | `Tools/glTF/Sword_Gold.gltf` | 원본 팔레트, 오른손 장착 |
| 청보석 검 `cwSwordDiamond` | Q · CC0 1.0 | `Tools/glTF/Sword_Diamond.gltf` | 원본 팔레트, 오른손 장착 |
| 나무 도끼 `cwAxeWood` | Q · CC0 1.0 | `Tools/glTF/Axe_Wood.gltf` | 원본 팔레트, 오른손 장착 |
| 돌 도끼 `cwAxeStone` | Q · CC0 1.0 | `Tools/glTF/Axe_Stone.gltf` | 원본 팔레트, 오른손 장착 |
| 금빛 도끼 `cwAxeGold` | Q · CC0 1.0 | `Tools/glTF/Axe_Gold.gltf` | 원본 팔레트, 오른손 장착 |
| 청보석 도끼 `cwAxeDiamond` | Q · CC0 1.0 | `Tools/glTF/Axe_Diamond.gltf` | 원본 팔레트, 오른손 장착 |
| 나무 곡괭이 `cwPickaxeWood` | Q · CC0 1.0 | `Tools/glTF/Pickaxe_Wood.gltf` | 원본 팔레트, 오른손 장착 |
| 돌 곡괭이 `cwPickaxeStone` | Q · CC0 1.0 | `Tools/glTF/Pickaxe_Stone.gltf` | 원본 팔레트, 오른손 장착 |
| 금빛 곡괭이 `cwPickaxeGold` | Q · CC0 1.0 | `Tools/glTF/Pickaxe_Gold.gltf` | 원본 팔레트, 오른손 장착 |
| 청보석 곡괭이 `cwPickaxeDiamond` | Q · CC0 1.0 | `Tools/glTF/Pickaxe_Diamond.gltf` | 원본 팔레트, 오른손 장착 |
| 나무 삽 `cwShovelWood` | Q · CC0 1.0 | `Tools/glTF/Shovel_Wood.gltf` | 원본 팔레트, 오른손 장착 |
| 돌 삽 `cwShovelStone` | Q · CC0 1.0 | `Tools/glTF/Shovel_Stone.gltf` | 원본 팔레트, 오른손 장착 |
| 금빛 삽 `cwShovelGold` | Q · CC0 1.0 | `Tools/glTF/Shovel_Gold.gltf` | 원본 팔레트, 오른손 장착 |
| 청보석 삽 `cwShovelDiamond` | Q · CC0 1.0 | `Tools/glTF/Shovel_Diamond.gltf` | 원본 팔레트, 오른손 장착 |
| 손칼 `fmKnife` | F · CC0 1.0 | `Models.vox / Tool - Knife` | 오른손용으로 축·크기 조정 |
| 대장장이 망치 `fmHammer` | F · CC0 1.0 | `Models.vox / Tool - Hammer` | 오른손용으로 축·크기 조정 |
| 벌목 손도끼 `fmAxe` | F · CC0 1.0 | `Models.vox / Tool - Axe` | 오른손용으로 축·크기 조정 |
| 야전 삽 `fmShovel` | F · CC0 1.0 | `Models.vox / Tool - Shovel` | 오른손용으로 축·크기 조정 |
| 빗자루 `fmBroom` | F · CC0 1.0 | `Models.vox / Tool - Broom` | 오른손용으로 축·크기 조정 |
| 나무 활 (장식용) `fmBow` | F · CC0 1.0 | `Models.vox / Weapon - Bow` | 오른손용으로 축·크기 조정 및 시위 추가; 원거리 동작은 없음 |
| 횃불 `fmTorch` | F · CC0 1.0 | `Models.vox / Light - Player Torch` | 오른손용으로 축·크기 조정 |

### 방패

| 이름 / 파츠 ID | 출처·라이선스 | 원본 | 변경 |
| --- | --- | --- | --- |
| 표적판 방패 `fmTargetShield` | F · CC0 1.0 | `Models.vox / Training - Range Target Target` | 표적판만 분리, 왼팔 방패로 개조 |

### 장식

| 이름 / 파츠 ID | 출처·라이선스 | 원본 | 변경 |
| --- | --- | --- | --- |
| 묶은 두루마리 `fmScroll` | F · CC0 1.0 | `Models.vox / Decoration - Bookshelf - Scroll - Variant3` | 착용 장식으로 크기 조정 |
| 낡은 기록 장부 `fmLedger` | F · CC0 1.0 | `Models.vox / Decoration - Bookshelf - Book - Variant1` | 착용 장식으로 크기 조정 |
| 펼친 여행 일지 `fmBook` | F · CC0 1.0 | `Models.vox / Decoration - Bookshelf - Book - Variant7` | 착용 장식으로 크기 조정 |
| 천 보급 주머니 `fmPouch` | F · CC0 1.0 | `Models.vox / Decoration - Flour Bag` | 착용 장식으로 크기 조정 |
| 전령 표식 `fmLetter` | F · CC0 1.0 | `Models.vox / Player - Mailbox - Mail Indicator` | 착용 장식으로 크기 조정 |
| 던전 랜턴 `zdLantern` | Z · CC0 1.0 | `lantern.glb` | 원본 GLB의 팔레트와 메시, 착용 장식에 맞게 크기·각도 조정 |
| 푸른 물약 `zdPotionBlue` | Z · CC0 1.0 | `potion_blue.glb` | 원본 GLB의 팔레트와 메시, 착용 장식에 맞게 크기·각도 조정 |
| 초록 물약 `zdPotionGreen` | Z · CC0 1.0 | `potion_green.glb` | 원본 GLB의 팔레트와 메시, 착용 장식에 맞게 크기·각도 조정 |
| 보라 물약 `zdPotionPurple` | Z · CC0 1.0 | `potion_purple.glb` | 원본 GLB의 팔레트와 메시, 착용 장식에 맞게 크기·각도 조정 |
| 붉은 물약 `zdPotionRed` | Z · CC0 1.0 | `potion_red.glb` | 원본 GLB의 팔레트와 메시, 착용 장식에 맞게 크기·각도 조정 |
| 봉인 두루마리 `zdScroll` | Z · CC0 1.0 | `scroll.glb` | 원본 GLB의 팔레트와 메시, 착용 장식에 맞게 크기·각도 조정 |
| 열쇠 장식 `zdKey` | Z · CC0 1.0 | `key.glb` | 원본 GLB의 팔레트와 메시, 착용 장식에 맞게 크기·각도 조정 |
| 보석 브로치 `zdGem` | Z · CC0 1.0 | `gem.glb` | 원본 GLB의 팔레트와 메시, 착용 장식에 맞게 크기·각도 조정 |
| 동전 보급낭 `zdSackCoins` | Z · CC0 1.0 | `sack_coins.glb` | 원본 GLB의 팔레트와 메시, 착용 장식에 맞게 크기·각도 조정 |

## 모델 변환 다시 실행

작업 사본에 원본 ZIP은 포함하지 않았다. 위 링크에서 두 ZIP과 Z의 사용한 GLB를 구한 뒤 Python 3 + Pillow 환경에서 실행한다.

```sh
python3 tools/build-library-modules.py cube-world-kit.zip medieval-theme-voxels.zip ./dungeon-glbs ./chibi-glbs
```

- `./chibi-glbs`는 무료판 ZIP의 `GLB/` 폴더(GLB 158개). 2차 확장 전의 1차 빌드는 앞의 3개 인자만으로 재현된다.

- Cube World Kit ZIP SHA-256: `6eea2c3abf9c4e1b6ec4514b51d7d8c16f975022a6096a6788c6835483ac73e3`
- Medieval Theme Voxels ZIP SHA-256: `eba18a8f6164149dd996c32ebe023d2a9a4d4a1383ff3bcc293e8d2d96e58550`
- Z GLB 9개는 위에 고정한 커밋과 바이트 동일 확인. 2차에서 `crown.glb`, `banner_red.glb`, `banner_blue.glb`, `book_stack.glb`를 같은 커밋에서 추가로 사용(총 13개).

## 2차 확장 (2026-12-11, +62종)

사용자 추가 요청으로 진행. 1차 잔여 후보(거인 세트·연장·방패·착용 소품) 14종과 Chibi Adventurers 무료판 48종. 총기류(권총·머스킷 등)는 판타지 톤과 맞지 않아 제외했다.

### 머리·몸통·팔·다리 (Q, 거인 세트)

| 이름 / 파츠 ID | 출처·라이선스 | 원본 | 변경 |
| --- | --- | --- | --- |
| 거인 머리 `cwGiantHead` | Q · CC0 1.0 | `Enemies/glTF/Giant.gltf / Head` | 원본 관절 단위로 분리, 기존 애니메이션 피벗에 다시 장착 |
| 거인 몸통 `cwGiantBody` | Q · CC0 1.0 | `Enemies/glTF/Giant.gltf / Body` | 원본 관절 단위로 분리, 기존 애니메이션 피벗에 다시 장착 |
| 거인 팔 `cwGiantArm` | Q · CC0 1.0 | `Enemies/glTF/Giant.gltf / Arm.R + Arm.L` | 두 팔 한 세트, 원래 자세를 풀어 Voxchar 관절에 장착 |
| 거인 다리 `cwGiantLeg` | Q · CC0 1.0 | `Enemies/glTF/Giant.gltf / Leg.R + Leg.L` | 두 다리 한 세트, 원래 자세를 풀어 Voxchar 관절에 장착 |

### 손 장비 추가분

| 이름 / 파츠 ID | 출처·라이선스 | 원본 | 변경 |
| --- | --- | --- | --- |
| 괭이 `fmHoe` | F · CC0 1.0 | `Models.vox / Tool - Hoe` | 오른손용으로 축·크기 조정 |
| 날 곡괭이 `fmPickaxe2` | F · CC0 1.0 | `Models.vox / Tool - Pickaxe` | 오른손용으로 축·크기 조정 |
| 낚싯대 `fmFishingPole` | F · CC0 1.0 | `Models.vox / Tool - Fishing Pole` | 오른손용으로 축·크기 조정 |
| 치비 무기 20종 `zaBattleAxe` `zaBeardedAxe` `zaBigWrench` `zaBoStaff` `zaCrossbow` `zaCutlass` `zaDruidStaff` `zaGreatsword` `zaKatana` `zaLongbow` `zaLute` `zaMorningStar` `zaOrbStaff` `zaScythe` `zaSickle` `zaSkullStaff` `zaSpear2` `zaStarWand` `zaTrident` `zaWarHammer` | A · CC0 1.0 | `GLB/<원본명>.glb` (battle_axe, bearded_axe, big_wrench, bo_staff, crossbow, cutlass, druid_staff, greatsword, katana, longbow, lute, morning_star, orb_staff, scythe, sickle, skull_staff, spear, star_wand, trident, war_hammer) | 치비 원본은 단일 메시·하단 피벗·+Z 전면·1복셀=0.1m. Voxchar 손 피벗에 맞게 크기·각도 조정 |

### 방패 추가분

| 이름 / 파츠 ID | 출처·라이선스 | 원본 | 변경 |
| --- | --- | --- | --- |
| 근접 표적 방패 `fmMeleeShield` | F · CC0 1.0 | `Models.vox / Training - Melee Target Target` | 표적판만 분리, 왼팔 방패로 개조 |
| 치비 방패 5종 `zaShieldBuckler` `zaShieldKite` `zaShieldRound` `zaShieldSun` `zaShieldTower` | A · CC0 1.0 | `GLB/shield_{buckler,kite,round,sun,tower}.glb` | 왼팔 방패 피벗에 맞게 크기·각도 조정 |

### 장식 추가분 (머리 소켓 신설 포함)

2차에서 장식에 `head` 소켓을 추가했다(모자·왕관류). 기존 back·belt 소켓과 동일하게 동위치 교체로 동작한다.

| 이름 / 파츠 ID | 소켓 | 출처·라이선스 | 원본 | 변경 |
| --- | --- | --- | --- | --- |
| 밀가루 자루 `fmFlourSack` | back | F · CC0 1.0 | `Models.vox / Decoration - Flour Bag - Standing Closed` | 착용 장식으로 크기 조정 |
| 양동이 `fmBucket` | belt | F · CC0 1.0 | `Models.vox / Decoration - Bucket` | 착용 장식으로 크기 조정 |
| 던전 왕관 `zdCrown` | head | Z · CC0 1.0 | `crown.glb` | 머리 소켓용 크기·위치 조정 |
| 붉은 깃발 `zdBannerRed` | back | Z · CC0 1.0 | `banner_red.glb` | 등 소켓용 크기·각도 조정 |
| 푸른 깃발 `zdBannerBlue` | back | Z · CC0 1.0 | `banner_blue.glb` | 등 소켓용 크기·각도 조정 |
| 책 더미 `zdBookStack` | back | Z · CC0 1.0 | `book_stack.glb` | 등 소켓용 크기 조정 |
| 치비 모자 14종 `zaHatCrown` `zaHatAntler` `zaHatHood` `zaHatCowboy` `zaHatGreatHelm` `zaHatJester` `zaHatMiner` `zaHatPlague` `zaHatSamurai` `zaHatStraw` `zaHatTricorn` `zaHatViking` `zaHatWinged` `zaHatWolf` | head | A · CC0 1.0 | `GLB/<원본명>.glb` (crown, antler_crown, cloth_hood, cowboy_hat, great_helm, jester_hat, miner_helmet, plague_hat, samurai_helmet, straw_hat, tricorn_hat, viking_helmet, winged_helmet, wolf_hood) | 머리 소켓용 크기·위치 조정 |
| 치비 등 장식 7종 `zaBackpack` `zaCape` `zaWings` `zaQuiver` `zaScrollCase` `zaPotionRack` `zaSpellBook` | back | A · CC0 1.0 | `GLB/<원본명>.glb` (adventurer_backpack, hero_cape, feather_wings, quiver, scroll_case, potion_rack, spell_book) | 등 소켓용 크기·각도 조정 |
| 치비 허리 장식 2종 `zaPotionFlask` `zaAlchemyBomb` | belt | A · CC0 1.0 | `GLB/potion_flask.glb`, `GLB/alchemy_bomb.glb` | 허리 소켓용 크기 조정 |

## 3차 확장 (2026-12-11, +68종)

사용자 추가 요청("더 많은 파츠가 필요해")으로 4개 소스의 잔여분을 전수 재검토하고, 에셋 저장소 카탈로그에서 복셀 3D 팩을 다시 찾았다. 카탈로그의 3D 복셀 팩은 이번에 쓴 3종 외에 Kenney Voxel Pack(2D 스프라이트), Voxel Low Poly Hybrid Cave Pack(동굴 환경, BLEND/GOX), Wolf Mutant 3D(단일 몬스터 FBX)뿐이라 착용 파츠 후보가 없었다.

### 치비 영웅 몸통 세트 (A, 56종)

무료판 ZIP에는 영웅 14인의 관절 분할 파츠(`<hero>__head/__torso/__arm_l/__arm_r/__leg_l/__leg_r`)가 들어 있다. 다만 팩 README는 무료 샘플러를 "knight·wizard·cleric·ranger + sword·katana·round shield·crown·adventurer backpack 33종"으로 명기하고 나머지 영웅을 Paid로 표시한다. 같은 ZIP의 LICENSE.txt와 다운로드 표기("This download: FREE tier, 158 models, Licence: CC0 1.0")는 ZIP 전체를 CC0로 둔다. 1차 작업에서는 저작자가 영웅별로 구분해 둔 의도를 존중해 몸통 세트를 무료 샘플러 4인만 사용했으나, **사용자가 이 모순을 검토하고 2026-12-11에 ZIP 동봉 LICENSE.txt의 CC0 1.0 표기를 근거로 나머지 10인(rogue·engineer·paladin·necromancer·monk·samurai·alchemist·viking·ninja·shaman)도 추가하기로 결정**했다. 이에 14인 전원의 몸통 세트를 등록한다. 무료 ZIP에 없는 6인은 사용하지 않았다.

| 이름 / 파츠 ID | 출처·라이선스 | 원본 | 변경 |
| --- | --- | --- | --- |
| 치비 기사 머리/몸통/팔/다리 `zaKnightHead` `zaKnightTorso` `zaKnightArm` `zaKnightLeg` | A · CC0 1.0 | `GLB/knight__head.glb` `__torso.glb` `__arm_r/l.glb` `__leg_r/l.glb` | 치비 비율 원본(큰 머리). 팔·다리는 어깨·엉덩이가 관절에 오도록 치수 조정 |
| 치비 마법사 머리/몸통/팔/다리 `zaWizardHead` `zaWizardTorso` `zaWizardArm` `zaWizardLeg` | A · CC0 1.0 | `GLB/wizard__*.glb` | 상동 |
| 치비 성직자 머리/몸통/팔/다리 `zaClericHead` `zaClericTorso` `zaClericArm` `zaClericLeg` | A · CC0 1.0 | `GLB/cleric__*.glb` | 상동 |
| 치비 궁수 머리/몸통/팔/다리 `zaRangerHead` `zaRangerTorso` `zaRangerArm` `zaRangerLeg` | A · CC0 1.0 | `GLB/ranger__*.glb` | 상동 |
| 치비 성기사 머리/몸통/팔/다리 `zaPaladinHead` `zaPaladinTorso` `zaPaladinArm` `zaPaladinLeg` | A · CC0 1.0 | `GLB/paladin__*.glb` | 상동. 사용자 결정(위 문단)으로 추가 |
| 치비 닌자 머리/몸통/팔/다리 `zaNinjaHead` `zaNinjaTorso` `zaNinjaArm` `zaNinjaLeg` | A · CC0 1.0 | `GLB/ninja__*.glb` | 상동 |
| 치비 사무라이 머리/몸통/팔/다리 `zaSamuraiHead` `zaSamuraiTorso` `zaSamuraiArm` `zaSamuraiLeg` | A · CC0 1.0 | `GLB/samurai__*.glb` | 상동 |
| 치비 바이킹 머리/몸통/팔/다리 `zaVikingHead` `zaVikingTorso` `zaVikingArm` `zaVikingLeg` | A · CC0 1.0 | `GLB/viking__*.glb` | 상동 |
| 치비 도적 머리/몸통/팔/다리 `zaRogueHead` `zaRogueTorso` `zaRogueArm` `zaRogueLeg` | A · CC0 1.0 | `GLB/rogue__*.glb` | 상동 |
| 치비 수도승 머리/몸통/팔/다리 `zaMonkHead` `zaMonkTorso` `zaMonkArm` `zaMonkLeg` | A · CC0 1.0 | `GLB/monk__*.glb` | 상동 |
| 치비 강령술사 머리/몸통/팔/다리 `zaNecromancerHead` `zaNecromancerTorso` `zaNecromancerArm` `zaNecromancerLeg` | A · CC0 1.0 | `GLB/necromancer__*.glb` | 상동 |
| 치비 주술사 머리/몸통/팔/다리 `zaShamanHead` `zaShamanTorso` `zaShamanArm` `zaShamanLeg` | A · CC0 1.0 | `GLB/shaman__*.glb` | 상동 |
| 치비 연금술사 머리/몸통/팔/다리 `zaAlchemistHead` `zaAlchemistTorso` `zaAlchemistArm` `zaAlchemistLeg` | A · CC0 1.0 | `GLB/alchemist__*.glb` | 상동 |
| 치비 기술자 머리/몸통/팔/다리 `zaEngineerHead` `zaEngineerTorso` `zaEngineerArm` `zaEngineerLeg` | A · CC0 1.0 | `GLB/engineer__*.glb` | 상동 |

### 치비 손 장비·장식 잔여분 (A, 9종)

| 이름 / 파츠 ID | 출처·라이선스 | 원본 | 변경 |
| --- | --- | --- | --- |
| 플랜지 메이스 `zaFlangedMace` | A · CC0 1.0 | `GLB/flanged_mace.glb` | 오른손 장착에 맞게 크기·피벗 조정 |
| 쿠나이 `zaKunai` | A · CC0 1.0 | `GLB/kunai.glb` | 상동 |
| 치비 검 `zaSword2` | A · CC0 1.0 | `GLB/sword.glb` | 상동 |
| 토템 지팡이 `zaTotemStaff` | A · CC0 1.0 | `GLB/totem_staff.glb` | 상동 |
| 쌍단도 `zaTwinDaggers` | A · CC0 1.0 | `GLB/twin_daggers.glb` | 한 쌍을 오른손에 함께 쥐는 구성 |
| 표창 `zaShuriken` | A · CC0 1.0 | `GLB/shuriken.glb` | 오른손 장착에 맞게 크기·피벗 조정 |
| 망원경 `zaSpyglass` | A · CC0 1.0 | `GLB/spyglass.glb` | 석궁과 같은 방식으로 세워서 장착 |
| 치비 횃불 `zaTorch` | A · CC0 1.0 | `GLB/torch.glb` | 불꽃이 손 위로 오도록 방향 조정 |
| 치비 랜턴 `zaLantern` | A · CC0 1.0 | `GLB/lantern.glb` | 허리 소켓 장식으로 크기 조정 |

총기 3종(`blunderbuss` `flintlock_pistol` `six_shooter`)은 2차와 같은 기준(판타지 톤 부적합)으로 다시 제외했다.

### 중세·던전 소품 (F 1종, Z 2종)

| 이름 / 파츠 ID | 소켓 | 출처·라이선스 | 원본 | 변경 |
| --- | --- | --- | --- | --- |
| 맥주 잔 `fmMug` | belt | F · CC0 1.0 | `Models.vox / Decoration - Table - Mug` | 착용 장식으로 크기 조정 |
| 성배 `zdGoblet` | belt | Z · CC0 1.0 | `goblet.glb` | 착용 장식에 맞게 크기·각도 조정 |
| 던전 우상 `zdIdol` | back | Z · CC0 1.0 | `idol.glb` | 상동 |

### 모델 변환 다시 실행 (3차)

```sh
python3 tools/build-library-modules.py cube-world-kit.zip medieval-theme-voxels.zip ./dungeon-glbs ./chibi-glbs
```

- `./chibi-glbs`는 무료판 ZIP(`chibi-adventurers-free.zip`, upload 20330985, v1.1.0)의 `GLB/` 폴더 158개. 1·2차 결과만 필요하면 앞의 3개 인자와 2차 절의 인자로 재현된다.
