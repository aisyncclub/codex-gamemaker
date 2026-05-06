import Phaser from 'phaser';
import { MainScene } from './game/scenes/MainScene';
import './styles.css';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game-root',
  backgroundColor: '#0d1016',
  scale: {
    mode: Phaser.Scale.RESIZE,
    width: window.innerWidth,
    height: window.innerHeight,
  },
  physics: {
    default: 'arcade',
  },
  render: {
    antialias: true,
    pixelArt: false,
  },
  scene: [MainScene],
});

window.addEventListener('beforeunload', () => {
  game.destroy(true);
});
