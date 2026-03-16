import Phaser from 'phaser';

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameOverScene' });
  }

  create(data: { score: number; best: number }) {
    const { width, height } = this.cameras.main;
    const score = data.score ?? 0;
    const best = data.best ?? 0;

    this.input.keyboard!.addCapture([
      Phaser.Input.Keyboard.KeyCodes.UP,
      Phaser.Input.Keyboard.KeyCodes.SPACE,
    ]);

    this.add
      .text(width / 2, height * 0.25, 'GAME OVER', {
        fontSize: '48px',
        fontFamily: 'Arial, sans-serif',
        color: '#ff4444',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height * 0.40, String(score), {
        fontSize: '64px',
        fontFamily: 'Arial, sans-serif',
        color: '#ffffff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height * 0.50, `BEST  ${best}`, {
        fontSize: '24px',
        fontFamily: 'Arial, sans-serif',
        color: '#4ecca3',
      })
      .setOrigin(0.5);

    const btn = this.add
      .text(width / 2, height * 0.67, '다시 시작', {
        fontSize: '28px',
        fontFamily: 'Arial, sans-serif',
        color: '#ffffff',
        backgroundColor: '#4488ff',
        padding: { left: 30, right: 30, top: 12, bottom: 12 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    btn.on('pointerover', () => btn.setStyle({ backgroundColor: '#5599ff' }));
    btn.on('pointerout', () => btn.setStyle({ backgroundColor: '#4488ff' }));
    btn.on('pointerdown', () => this.scene.start('GameScene'));

    this.input.keyboard!.once('keydown-SPACE', () =>
      this.scene.start('GameScene'),
    );
    this.input.keyboard!.once('keydown-UP', () =>
      this.scene.start('GameScene'),
    );
  }
}
