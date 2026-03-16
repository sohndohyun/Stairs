import Phaser from 'phaser';

type Direction = 'left' | 'right';

interface StairData {
  x: number;
  y: number;
  nextDir: Direction;
  top: Phaser.GameObjects.Rectangle;
  side: Phaser.GameObjects.Rectangle;
}

export class GameScene extends Phaser.Scene {
  private stairs: StairData[] = [];
  private playerContainer!: Phaser.GameObjects.Container;
  private playerGfx!: Phaser.GameObjects.Graphics;
  private facing: Direction = 'right';
  private currentIndex = 0;
  private score = 0;
  private isMoving = false;
  private isGameOver = false;
  private hasStarted = false;

  private timeLeft = 2000;
  private maxTime = 2000;

  private scoreText!: Phaser.GameObjects.Text;
  private timerBg!: Phaser.GameObjects.Rectangle;
  private timerBar!: Phaser.GameObjects.Rectangle;

  private readonly GW = 480;
  private readonly SW = 80;
  private readonly SH = 20;
  private readonly SIDE_H = 10;
  private readonly STEP_X = 65;
  private readonly STEP_Y = 50;
  private readonly PW = 26;
  private readonly PH = 32;
  private readonly BAR_W = 280;
  private readonly BAR_H = 12;
  private readonly INITIAL_COUNT = 20;
  private readonly AHEAD_COUNT = 12;

  private readonly BG_COLORS: number[] = [
    0x1a1a2e, 0x162032, 0x1a3038, 0x2a1a2e,
    0x1b2a1b, 0x2e1c1c, 0x1a2a2e, 0x2c2c1a,
  ];
  private bgIndex = 0;

  constructor() {
    super({ key: 'GameScene' });
  }

  create() {
    this.stairs = [];
    this.currentIndex = 0;
    this.score = 0;
    this.isMoving = false;
    this.isGameOver = false;
    this.hasStarted = false;
    this.facing = 'right';
    this.maxTime = 2000;
    this.timeLeft = this.maxTime;
    this.bgIndex = 0;
    this.cameras.main.setBackgroundColor(this.BG_COLORS[0]);

    this.input.keyboard!.addCapture([
      Phaser.Input.Keyboard.KeyCodes.UP,
      Phaser.Input.Keyboard.KeyCodes.SPACE,
    ]);

    this.buildStairs(this.INITIAL_COUNT);
    this.buildPlayer();
    this.buildUI();
    this.bindInput();

    this.cameras.main.startFollow(this.playerContainer, false, 0.1, 0.1);
    this.cameras.main.setFollowOffset(0, -150);
  }

  /* ───── stairs ───── */

  private buildStairs(n: number) {
    for (let i = 0; i < n; i++) {
      let x: number, y: number;

      if (this.stairs.length === 0) {
        x = this.GW / 2;
        y = 600;
      } else {
        const prev = this.stairs[this.stairs.length - 1];
        x = prev.x + (prev.nextDir === 'right' ? this.STEP_X : -this.STEP_X);
        y = prev.y - this.STEP_Y;
      }

      const nextDir: Direction =
        this.stairs.length === 0 ? 'right' : this.pickDir(x);

      const side = this.add.rectangle(x, y + this.SH / 2 + this.SIDE_H / 2, this.SW, this.SIDE_H, 0x2d8a6a);
      const top = this.add.rectangle(x, y, this.SW, this.SH, 0x4ecca3);

      this.stairs.push({ x, y, nextDir, top, side });
    }
  }

  private pickDir(cx: number): Direction {
    const margin = this.SW / 2 + 30;
    if (cx - this.STEP_X < margin) return 'right';
    if (cx + this.STEP_X > this.GW - margin) return 'left';
    return Math.random() < 0.5 ? 'left' : 'right';
  }

  private ensureStairs() {
    const ahead = this.stairs.length - 1 - this.currentIndex;
    if (ahead < this.AHEAD_COUNT) {
      this.buildStairs(this.AHEAD_COUNT - ahead);
    }
  }

  private cleanOld() {
    while (this.currentIndex > 10) {
      const s = this.stairs.shift()!;
      s.top.destroy();
      s.side.destroy();
      this.currentIndex--;
    }
  }

  /* ───── player ───── */

  private buildPlayer() {
    const s = this.stairs[0];
    this.playerGfx = this.add.graphics();
    this.playerContainer = this.add.container(s.x, s.y - this.SH / 2, [
      this.playerGfx,
    ]);
    this.playerContainer.setDepth(10);
    this.drawPlayer();
  }

  private drawPlayer() {
    const g = this.playerGfx;
    g.clear();

    const w = this.PW;
    const h = this.PH;
    const dir = this.facing === 'right' ? 1 : -1;

    g.fillStyle(0x4488ff);
    g.fillRoundedRect(-w / 2, -h, w, h, 4);
    g.lineStyle(1.5, 0x2255bb);
    g.strokeRoundedRect(-w / 2, -h, w, h, 4);

    const eyeShift = dir * 4;
    const eyeY = -h + 11;

    g.fillStyle(0xffffff);
    g.fillCircle(eyeShift - 4, eyeY, 3.5);
    g.fillCircle(eyeShift + 4, eyeY, 3.5);

    g.fillStyle(0x111111);
    g.fillCircle(eyeShift - 4 + dir * 1.5, eyeY, 1.8);
    g.fillCircle(eyeShift + 4 + dir * 1.5, eyeY, 1.8);
  }

  /* ───── UI ───── */

  private buildUI() {
    const cx = this.GW / 2;

    this.scoreText = this.add
      .text(cx, 30, '0', {
        fontSize: '32px',
        fontFamily: 'Arial, sans-serif',
        color: '#ffffff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(100);

    const barX = (this.GW - this.BAR_W) / 2;
    this.timerBg = this.add
      .rectangle(barX, 58, this.BAR_W, this.BAR_H, 0x333333)
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(100);
    this.timerBar = this.add
      .rectangle(barX, 58, this.BAR_W, this.BAR_H, 0x44dd88)
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(100);

    const hint = this.add
      .text(cx, 770, '↑ 직진   SPACE 전환', {
        fontSize: '15px',
        fontFamily: 'Arial, sans-serif',
        color: '#666666',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(100);

    this.time.delayedCall(4000, () => {
      this.tweens.add({ targets: hint, alpha: 0, duration: 800 });
    });
  }

  /* ───── input ───── */

  private bindInput() {
    this.input.keyboard!.on('keydown-UP', this.goStraight, this);
    this.input.keyboard!.on('keydown-SPACE', this.goTurn, this);

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (p.x > this.GW / 2) {
        this.goStraight();
      } else {
        this.goTurn();
      }
    });
  }

  private goStraight() {
    if (this.isMoving || this.isGameOver) return;
    this.tryMove(this.facing);
  }

  private goTurn() {
    if (this.isMoving || this.isGameOver) return;
    this.facing = this.facing === 'right' ? 'left' : 'right';
    this.drawPlayer();
    this.tryMove(this.facing);
  }

  private tryMove(dir: Direction) {
    if (!this.hasStarted) this.hasStarted = true;
    const cur = this.stairs[this.currentIndex];
    if (dir === cur.nextDir) {
      this.succeed();
    } else {
      this.fail();
    }
  }

  /* ───── game logic ───── */

  private succeed() {
    this.isMoving = true;
    this.currentIndex++;
    this.score++;
    this.scoreText.setText(String(this.score));

    const target = this.stairs[this.currentIndex];

    this.tweens.add({
      targets: this.playerContainer,
      x: target.x,
      y: target.y - this.SH / 2,
      duration: 50,
      ease: 'Power2',
      onComplete: () => {
        this.isMoving = false;
        this.maxTime = Math.max(400, 2000 - Math.floor(this.score / 10) * 150);
        this.timeLeft = this.maxTime;
        this.ensureStairs();
        this.cleanOld();

        if (this.score > 0 && this.score % 10 === 0) {
          this.showSpeedUp();
        }
        if (this.score > 0 && this.score % 20 === 0) {
          this.transitionBg();
        }
      },
    });
  }

  private fail() {
    this.isGameOver = true;

    this.tweens.add({
      targets: this.playerContainer,
      y: this.playerContainer.y + 300,
      angle: this.facing === 'right' ? 120 : -120,
      duration: 500,
      ease: 'Quad.easeIn',
      onComplete: () => {
        const prev = Number(localStorage.getItem('stair_best') || '0');
        if (this.score > prev) {
          localStorage.setItem('stair_best', String(this.score));
        }
        this.scene.start('GameOverScene', {
          score: this.score,
          best: Math.max(this.score, prev),
        });
      },
    });
  }

  private transitionBg() {
    this.bgIndex = (this.bgIndex + 1) % this.BG_COLORS.length;
    const from = Phaser.Display.Color.IntegerToColor(
      this.cameras.main.backgroundColor.color,
    );
    const to = Phaser.Display.Color.IntegerToColor(this.BG_COLORS[this.bgIndex]);
    const progress = { t: 0 };

    this.tweens.add({
      targets: progress,
      t: 1,
      duration: 1500,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        const r = Math.round(from.red + (to.red - from.red) * progress.t);
        const g = Math.round(from.green + (to.green - from.green) * progress.t);
        const b = Math.round(from.blue + (to.blue - from.blue) * progress.t);
        this.cameras.main.setBackgroundColor(
          Phaser.Display.Color.GetColor(r, g, b),
        );
      },
    });
  }

  private showSpeedUp() {
    const txt = this.add
      .text(this.GW / 2, this.cameras.main.height / 2, 'SPEED UP!', {
        fontSize: '28px',
        fontFamily: 'Arial, sans-serif',
        color: '#ffcc00',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(200);

    this.tweens.add({
      targets: txt,
      alpha: 0,
      y: txt.y - 40,
      duration: 900,
      onComplete: () => txt.destroy(),
    });
  }

  /* ───── update ───── */

  update(_time: number, delta: number) {
    if (this.isGameOver || this.isMoving) return;

    if (this.hasStarted) {
      this.timeLeft -= delta;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.fail();
        return;
      }
    }

    const ratio = this.timeLeft / this.maxTime;
    this.timerBar.scaleX = ratio;

    if (ratio > 0.5) {
      this.timerBar.setFillStyle(0x44dd88);
    } else if (ratio > 0.25) {
      this.timerBar.setFillStyle(0xddcc44);
    } else {
      this.timerBar.setFillStyle(0xdd4444);
    }
  }
}
