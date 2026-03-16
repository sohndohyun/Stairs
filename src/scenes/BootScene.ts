import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  create() {
    const { width, height } = this.cameras.main;

    this.input.keyboard!.addCapture([
      Phaser.Input.Keyboard.KeyCodes.UP,
      Phaser.Input.Keyboard.KeyCodes.SPACE,
    ]);

    this.add
      .text(width / 2, height * 0.28, '무한의 계단', {
        fontSize: '48px',
        fontFamily: 'Arial, sans-serif',
        color: '#ffffff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height * 0.43, '↑  직진\nSPACE  방향전환', {
        fontSize: '22px',
        fontFamily: 'Arial, sans-serif',
        color: '#aaaaaa',
        align: 'center',
        lineSpacing: 10,
      })
      .setOrigin(0.5);

    const startText = this.add
      .text(width / 2, height * 0.62, 'PRESS SPACE TO START', {
        fontSize: '22px',
        fontFamily: 'Arial, sans-serif',
        color: '#4ecca3',
      })
      .setOrigin(0.5);

    this.tweens.add({
      targets: startText,
      alpha: 0.2,
      duration: 800,
      yoyo: true,
      repeat: -1,
    });

    this.add
      .text(width / 2, height * 0.74, '모바일: 오른쪽 터치 = 직진 | 왼쪽 터치 = 전환', {
        fontSize: '13px',
        fontFamily: 'Arial, sans-serif',
        color: '#555555',
        align: 'center',
      })
      .setOrigin(0.5);

    this.input.keyboard!.once('keydown-SPACE', () => this.scene.start('GameScene'));
    this.input.keyboard!.once('keydown-UP', () => this.scene.start('GameScene'));
    this.input.once('pointerdown', () => this.scene.start('GameScene'));
  }
}
