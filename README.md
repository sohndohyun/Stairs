# 무한의 계단 (Infinite Stairs)

Phaser 3 기반의 "무한의 계단" 웹 게임. 외부 에셋 없이 Phaser Graphics API만으로 렌더링한다.

## 실행

```bash
# 개발 서버
npm install
npx vite
# → http://localhost:5173

# Docker
start.bat
# → http://localhost:8080
```

## 기술 스택

| 항목 | 선택 | 이유 |
|------|------|------|
| 게임 엔진 | Phaser 3 | Scene 관리, Tween, 카메라 추적, 입력 처리 내장 |
| 언어 | TypeScript | 타입 안전성, Phaser 자체 타입 정의 포함 |
| 빌드 | Vite | HMR 기반 빠른 개발 루프 |
| 배포 | Docker (nginx) | 멀티스테이지 빌드로 경량 정적 서빙 |

## 구현 상세

### Scene 구성

게임은 3개의 Phaser Scene으로 나뉜다.

```
BootScene → GameScene ⇄ GameOverScene
(타이틀)    (플레이)     (결과)
```

- **BootScene** — 타이틀, 조작법 안내. `keydown-SPACE`, `keydown-UP`, `pointerdown` 중 하나로 GameScene 전환.
- **GameScene** — 계단 생성, 플레이어 조작, 타이머, 카메라, 난이도 전부를 단일 Scene에서 처리.
- **GameOverScene** — 점수/최고점수 표시, 재시작. 데이터는 `scene.start`의 data 파라미터로 전달.

### 계단 시스템

계단은 `StairData` 배열로 관리한다.

```typescript
interface StairData {
  x: number; y: number;
  nextDir: 'left' | 'right';    // 다음 계단의 방향
  top: Phaser.GameObjects.Rectangle;
  side: Phaser.GameObjects.Rectangle;
}
```

- 각 계단은 이전 계단의 `nextDir`에 따라 좌/우로 `STEP_X(65px)` 오프셋, 위로 `STEP_Y(50px)` 오프셋되어 배치.
- `nextDir`은 랜덤이되, 계단이 화면 밖으로 벗어나지 않도록 `pickDir()`에서 경계 보정.
- 플레이어 위로 항상 12개 계단을 유지(`ensureStairs`), 아래로 10개 초과 시 오래된 계단을 제거(`cleanOld`).
- 제거 시 `shift()` + `currentIndex--`로 인덱스를 보정한다.

### 조작과 판정

좌/우 방향키가 아닌, **"직진 vs 방향전환"** 2버튼 방식:

```
┌──────────────────────────┐
│  캐릭터 facing: right →  │
│                          │
│  ↑ (직진)  → 오른쪽으로 이동  │
│  SPACE     → 왼쪽으로 전환 후 이동 │
└──────────────────────────┘
```

판정은 단순 비교:

```typescript
private tryMove(dir: Direction) {
  const cur = this.stairs[this.currentIndex];
  if (dir === cur.nextDir) this.succeed();
  else this.fail();
}
```

- `goStraight()` — `facing` 유지 후 `tryMove`
- `goTurn()` — `facing` 반전, `drawPlayer()` 호출 후 `tryMove`

모바일은 `pointerdown` 이벤트에서 터치 x좌표를 화면 중앙과 비교해 좌(전환)/우(직진)로 분기.

### 플레이어 렌더링

외부 스프라이트 없이 `Phaser.GameObjects.Graphics`로 매 프레임 그린다.

- 몸체: `fillRoundedRect` (26x32, 파란색)
- 눈: 흰 원 2개 + 검은 동공 2개
- `facing`에 따라 눈의 x좌표를 `dir * 4`만큼 시프트하여 바라보는 방향을 표현

`Container`로 감싸서 Tween 이동과 카메라 추적의 대상으로 사용.

### 카메라

```typescript
this.cameras.main.startFollow(this.playerContainer, false, 0.1, 0.1);
this.cameras.main.setFollowOffset(0, -150);
```

- `lerp 0.1`로 부드러운 추적
- `followOffset -150`으로 플레이어를 화면 하단 2/3 지점에 배치해 위쪽 계단이 잘 보이도록 함

### 타이머와 난이도

- `update()`에서 매 프레임 `delta`만큼 `timeLeft` 차감
- `hasStarted` 플래그로 첫 입력 전에는 타이머 대기
- 성공할 때마다 타이머 리셋, `maxTime` 재계산:

```typescript
this.maxTime = Math.max(400, 2000 - Math.floor(this.score / 10) * 150);
```

- 타이머 바: `Rectangle`의 `scaleX`를 `timeLeft / maxTime`으로 조절
- 잔량에 따라 색상 변경: 초록(>50%) → 노랑(>25%) → 빨강

### 배경 전환

20층마다 8가지 다크 톤 배경색을 순환. 더미 오브젝트 `{ t: 0 }`을 Tween 대상으로 사용해 RGB를 선형 보간:

```typescript
const progress = { t: 0 };
this.tweens.add({
  targets: progress, t: 1,
  duration: 1500, ease: 'Sine.easeInOut',
  onUpdate: () => {
    // from → to RGB 보간 후 camera.setBackgroundColor
  },
});
```

### 게임 오버

- 틀린 방향 입력 또는 타이머 만료 시 `fail()` 호출
- 캐릭터가 아래로 떨어지며 회전하는 Tween 재생 (500ms)
- 최고 점수를 `localStorage`의 `stair_best` 키에 저장
- `scene.start('GameOverScene', { score, best })`로 결과 전달

### Docker 빌드

```dockerfile
FROM node:22-alpine AS build    # TypeScript 컴파일 + Vite 빌드
FROM nginx:alpine               # dist/ 정적 파일 서빙
```

`start.bat`이 기존 컨테이너 제거 → 이미지 빌드 → 포트 8080으로 실행까지 자동 처리.

## 파일 구조

```
src/
├── main.ts                 # Game config (480x800, Scale.FIT)
└── scenes/
    ├── BootScene.ts        # 타이틀 + 조작법 안내
    ├── GameScene.ts        # 게임 로직 전체 (~370줄)
    └── GameOverScene.ts    # 결과 + 재시작
```
