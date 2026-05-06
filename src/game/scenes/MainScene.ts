import Phaser from 'phaser';
import { ASSETS } from '../data/assets';
import {
  chooseUpgrade,
  createGameState,
  getOrbitPositions,
  startGame,
  togglePause,
  updateGame,
} from '../systems/simulation';
import type { GameEvent, GameState, InputState } from '../systems/types';
import { mountHud, type HudApi } from '../../ui/hud';
import { getGameConfig, setGameConfig } from '../config/gameConfigStore';

const ENEMY_FRAME_COLS = 4;
const ENEMY_FRAME_ROWS = 4;
const COFFEE_FRAME_SIZE = 512;
const PLAYER_FRAME_COLS = 4;
const PLAYER_FRAME_ROWS = 3;
const PLAYER_FRAME_CROP = 6;
const PLAYER_FRAMES = [
  'player_idle_1',
  'player_idle_2',
  'player_run_ne',
  'player_run_se',
  'player_run_left',
  'player_run_right',
  'player_attack_windup',
  'player_attack_release',
  'player_attack_spray',
  'player_hurt_light',
  'player_hurt_heavy',
  'player_dash',
];

export class MainScene extends Phaser.Scene {
  private state: GameState = createGameState();
  private hud?: HudApi;
  private player?: Phaser.GameObjects.Sprite;
  private enemySprites = new Map<number, Phaser.GameObjects.Sprite>();
  private projectileSprites = new Map<number, Phaser.GameObjects.Sprite>();
  private pickupSprites = new Map<number, Phaser.GameObjects.Sprite>();
  private orbitSprites: Phaser.GameObjects.Sprite[] = [];
  private backgroundLayers: Phaser.GameObjects.TileSprite[] = [];
  private playerVisual = { attack: 0, hurt: 0, dash: 0, face: 1, attackSeed: 0, hurtSeed: 0 };
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys: Partial<Record<'w' | 'a' | 's' | 'd' | 'p' | 'space' | 'enter' | 'one' | 'two' | 'three', Phaser.Input.Keyboard.Key>> =
    {};

  constructor() {
    super('MainScene');
  }

  preload() {
    this.load.image('player', ASSETS.player);
    this.load.image('playerMotion', ASSETS.playerMotion);
    this.load.image('arena', ASSETS.arena);
    this.load.image('arenaTerminal', ASSETS.arenaTerminal);
    this.load.image('arenaCoffee', ASSETS.arenaCoffee);
    this.load.image('arenaDeploy', ASSETS.arenaDeploy);
    this.load.image('enemies', ASSETS.enemies);
    this.load.image('coffee', ASSETS.coffee);
  }

  create() {
    this.createFrames();
    this.createWorld();
    this.createInput();
    this.mountHud();
    this.resetRun();
  }

  update(_time: number, deltaMs: number) {
    const dt = deltaMs / 1000;
    const input = this.readInput();

    if (this.state.status === 'ready' && Phaser.Input.Keyboard.JustDown(this.keys.enter!)) {
      startGame(this.state);
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.p!)) togglePause(this.state);
    if (this.state.status === 'levelup') this.handleUpgradeHotkeys();

    const events = updateGame(this.state, input, dt);
    this.updatePlayerVisual(events, input, dt);
    this.syncSprites();
    this.hud?.update(this.state);
  }

  private resetRun(autoStart = false) {
    this.state = createGameState(getGameConfig());
    if (autoStart) startGame(this.state);
    this.playerVisual = { attack: 0, hurt: 0, dash: 0, face: 1, attackSeed: 0, hurtSeed: 0 };
    this.enemySprites.forEach((sprite) => sprite.destroy());
    this.projectileSprites.forEach((sprite) => sprite.destroy());
    this.pickupSprites.forEach((sprite) => sprite.destroy());
    this.orbitSprites.forEach((sprite) => sprite.destroy());
    this.enemySprites.clear();
    this.projectileSprites.clear();
    this.pickupSprites.clear();
    this.orbitSprites = [];

    this.player?.destroy();
    this.player = this.add
      .sprite(this.state.player.x, this.state.player.y, 'playerMotion', 'player_idle_1')
      .setDepth(20)
      .setDisplaySize(96, 96);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.hud?.update(this.state);
  }

  private createFrames() {
    const enemies = this.textures.get('enemies');
    const coffee = this.textures.get('coffee');
    const player = this.textures.get('playerMotion');
    const playerSource = player.getSourceImage() as { width: number; height: number };
    const playerFrameWidth = Math.floor(playerSource.width / PLAYER_FRAME_COLS);
    const playerFrameHeight = Math.floor(playerSource.height / PLAYER_FRAME_ROWS);
    for (let row = 0; row < PLAYER_FRAME_ROWS; row += 1) {
      for (let col = 0; col < PLAYER_FRAME_COLS; col += 1) {
        const index = row * PLAYER_FRAME_COLS + col;
        if (!player.has(PLAYER_FRAMES[index])) {
          player.add(
            PLAYER_FRAMES[index],
            0,
            col * playerFrameWidth + PLAYER_FRAME_CROP,
            row * playerFrameHeight + PLAYER_FRAME_CROP,
            playerFrameWidth - PLAYER_FRAME_CROP * 2,
            playerFrameHeight - PLAYER_FRAME_CROP * 2,
          );
        }
      }
    }
    const enemySource = enemies.getSourceImage() as { width: number; height: number };
    const enemyFrameWidth = Math.floor(enemySource.width / ENEMY_FRAME_COLS);
    const enemyFrameHeight = Math.floor(enemySource.height / ENEMY_FRAME_ROWS);
    for (let row = 0; row < ENEMY_FRAME_ROWS; row += 1) {
      for (let col = 0; col < ENEMY_FRAME_COLS; col += 1) {
        const index = row * ENEMY_FRAME_COLS + col;
        if (!enemies.has(`enemy_${index}`)) {
          enemies.add(
            `enemy_${index}`,
            0,
            col * enemyFrameWidth + 5,
            row * enemyFrameHeight + 5,
            enemyFrameWidth - 10,
            enemyFrameHeight - 10,
          );
        }
      }
    }
    for (let row = 0; row < 2; row += 1) {
      for (let col = 0; col < 3; col += 1) {
        const index = row * 3 + col;
        if (!coffee.has(`coffee_${index}`)) {
          coffee.add(
            `coffee_${index}`,
            0,
            col * COFFEE_FRAME_SIZE,
            row * COFFEE_FRAME_SIZE,
            COFFEE_FRAME_SIZE,
            COFFEE_FRAME_SIZE,
          );
        }
      }
    }
  }

  private createWorld() {
    this.cameras.main.setBounds(0, 0, this.state.world.width, this.state.world.height);
    const base = this.add
      .tileSprite(
        this.state.world.width / 2,
        this.state.world.height / 2,
        this.state.world.width,
        this.state.world.height,
        'arena',
      )
      .setDepth(-10)
      .setAlpha(0.76);
    const terminal = this.add
      .tileSprite(
        this.state.world.width / 2,
        this.state.world.height / 2,
        this.state.world.width,
        this.state.world.height,
        'arenaTerminal',
      )
      .setDepth(-8)
      .setAlpha(0.18);
    const coffee = this.add
      .tileSprite(
        this.state.world.width / 2,
        this.state.world.height / 2,
        this.state.world.width,
        this.state.world.height,
        'arenaCoffee',
      )
      .setDepth(-8)
      .setAlpha(0.16);
    const deploy = this.add
      .tileSprite(
        this.state.world.width / 2,
        this.state.world.height / 2,
        this.state.world.width,
        this.state.world.height,
        'arenaDeploy',
      )
      .setDepth(-8)
      .setAlpha(0.14);
    this.backgroundLayers = [base, terminal, coffee, deploy];

    const vignette = this.add
      .rectangle(
        this.state.world.width / 2,
        this.state.world.height / 2,
        this.state.world.width,
        this.state.world.height,
        0x05070b,
        0.18,
      )
      .setDepth(-9);
    vignette.setBlendMode(Phaser.BlendModes.MULTIPLY);

    this.scale.on('resize', (size: Phaser.Structs.Size) => {
      this.cameras.main.setSize(size.width, size.height);
    });
  }

  private createInput() {
    this.cursors = this.input.keyboard?.createCursorKeys();
    this.keys = {
      w: this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      a: this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      s: this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      d: this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      p: this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.P),
      space: this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      enter: this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER),
      one: this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.ONE),
      two: this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.TWO),
      three: this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.THREE),
    };
  }

  private mountHud() {
    const hudRoot = document.getElementById('hud-root');
    if (!hudRoot) return;
    this.hud = mountHud(hudRoot, {
      onApplyConfig: (config) => {
        setGameConfig(config);
        this.state.config = config;
      },
      onStart: () => startGame(this.state),
      onPause: () => togglePause(this.state),
      onRestart: () => this.resetRun(true),
      onUpgrade: (id) => chooseUpgrade(this.state, id),
    });
  }

  private readInput(): InputState {
    const left = Number(Boolean(this.cursors?.left?.isDown || this.keys.a?.isDown));
    const right = Number(Boolean(this.cursors?.right?.isDown || this.keys.d?.isDown));
    const up = Number(Boolean(this.cursors?.up?.isDown || this.keys.w?.isDown));
    const down = Number(Boolean(this.cursors?.down?.isDown || this.keys.s?.isDown));
    const pointer = this.input.activePointer;
    const aim = pointer
      ? this.cameras.main.getWorldPoint(pointer.x, pointer.y)
      : undefined;

    return {
      moveX: right - left,
      moveY: down - up,
      aimX: aim?.x,
      aimY: aim?.y,
      burst: Boolean(this.keys.space && Phaser.Input.Keyboard.JustDown(this.keys.space)),
    };
  }

  private handleUpgradeHotkeys() {
    const choice =
      (this.keys.one && Phaser.Input.Keyboard.JustDown(this.keys.one) && this.state.upgradeChoices[0]) ||
      (this.keys.two && Phaser.Input.Keyboard.JustDown(this.keys.two) && this.state.upgradeChoices[1]) ||
      (this.keys.three && Phaser.Input.Keyboard.JustDown(this.keys.three) && this.state.upgradeChoices[2]);
    if (choice) chooseUpgrade(this.state, choice.id);
  }

  private syncSprites() {
    if (!this.player) return;
    this.player.setPosition(this.state.player.x, this.state.player.y);
    this.syncPlayerSprite();

    this.syncEnemies();
    this.syncProjectiles();
    this.syncPickups();
    this.syncOrbiters();
    this.syncBackground();
    this.cullSprites();
  }

  private updatePlayerVisual(events: GameEvent[], input: InputState, dt: number) {
    this.playerVisual.attack = Math.max(0, this.playerVisual.attack - dt);
    this.playerVisual.hurt = Math.max(0, this.playerVisual.hurt - dt);
    this.playerVisual.dash = Math.max(0, this.playerVisual.dash - dt);
    if (Math.abs(input.moveX) > 0.1) this.playerVisual.face = Math.sign(input.moveX);

    for (const event of events) {
      if (event.type === 'shot') this.playerVisual.attack = 0.16;
      if (event.type === 'shot') this.playerVisual.attackSeed += 1;
      if (event.type === 'burst') {
        this.playerVisual.attack = 0.24;
        this.playerVisual.dash = 0.24;
        this.playerVisual.attackSeed += 1;
      }
      if (event.type === 'hurt') {
        this.playerVisual.hurt = 0.34;
        this.playerVisual.hurtSeed += 1;
      }
    }
  }

  private syncPlayerSprite() {
    if (!this.player) return;
    const moving = this.state.status === 'running' && this.isMoving();
    const walkFrame = this.getWalkFrame();
    const attackFrame = this.getAttackFrame();
    const hurtFrame =
      this.playerVisual.hurtSeed % 2 === 0 ? 'player_hurt_light' : 'player_hurt_heavy';
    const frame =
      this.playerVisual.hurt > 0
        ? hurtFrame
        : this.playerVisual.dash > 0
          ? 'player_dash'
          : this.playerVisual.attack > 0
            ? attackFrame
            : moving
              ? walkFrame
              : Math.floor(this.time.now * 0.003) % 2 === 0
                ? 'player_idle_1'
                : 'player_idle_2';
    this.player.setFrame(frame);
    this.player.setFlipX(this.playerVisual.face < 0);
    this.player.setAlpha(this.state.player.invuln > 0 ? 0.74 : 1);
    const bob = moving ? Math.sin(this.state.elapsed * 18) * 3 : Math.sin(this.time.now * 0.004) * 1.2;
    this.player.setY(this.state.player.y + bob);
    this.player.setAngle(
      this.playerVisual.hurt > 0
        ? Math.sin(this.time.now * 0.08) * 4
        : moving
          ? Math.sin(this.state.elapsed * 12) * 3
          : Math.sin(this.time.now * 0.002) * 1.5,
    );
    const scale = this.playerVisual.hurt > 0 ? 0.4 : this.playerVisual.attack > 0 ? 0.45 : 0.42;
    this.player.setScale(scale, scale * (moving ? 0.98 : 1));
  }

  private getWalkFrame() {
    const cycle = Math.floor(this.state.elapsed * 12) % 4;
    const vertical = Number(Boolean(this.cursors?.down?.isDown || this.keys.s?.isDown)) -
      Number(Boolean(this.cursors?.up?.isDown || this.keys.w?.isDown));
    if (vertical < 0) return cycle % 2 === 0 ? 'player_run_ne' : 'player_run_right';
    if (vertical > 0) return cycle % 2 === 0 ? 'player_run_se' : 'player_run_left';
    return cycle % 2 === 0 ? 'player_run_left' : 'player_run_right';
  }

  private getAttackFrame() {
    const phase = Math.floor((0.24 - this.playerVisual.attack) * 18 + this.playerVisual.attackSeed) % 3;
    if (phase === 0) return 'player_attack_windup';
    if (phase === 1) return 'player_attack_release';
    return 'player_attack_spray';
  }

  private isMoving() {
    return Boolean(
      this.cursors?.left?.isDown ||
        this.cursors?.right?.isDown ||
        this.cursors?.up?.isDown ||
        this.cursors?.down?.isDown ||
        this.keys.a?.isDown ||
        this.keys.d?.isDown ||
        this.keys.w?.isDown ||
        this.keys.s?.isDown,
    );
  }

  private syncEnemies() {
    for (const enemy of this.state.enemies) {
      let sprite = this.enemySprites.get(enemy.id);
      if (!sprite) {
        sprite = this.add
          .sprite(enemy.x, enemy.y, 'enemies', enemy.frame)
          .setDepth(12)
          .setDisplaySize(enemy.radius * 4.2, enemy.radius * 4.2);
        this.enemySprites.set(enemy.id, sprite);
      }
      sprite.setPosition(enemy.x, enemy.y);
      sprite.setDisplaySize(enemy.radius * 4.2, enemy.radius * 4.2);
      sprite.setRotation(Math.sin(this.state.elapsed * 3 + enemy.id) * 0.08);
      const hpRatio = enemy.hp / enemy.maxHp;
      sprite.setTint(hpRatio < 0.35 ? 0xffb3b3 : 0xffffff);
    }
  }

  private syncProjectiles() {
    for (const projectile of this.state.projectiles) {
      let sprite = this.projectileSprites.get(projectile.id);
      if (!sprite) {
        sprite = this.add
          .sprite(projectile.x, projectile.y, 'coffee', 'coffee_0')
          .setDepth(16)
          .setDisplaySize(42, 42);
        this.projectileSprites.set(projectile.id, sprite);
      }
      sprite.setPosition(projectile.x, projectile.y);
      sprite.rotation += 0.18;
    }
  }

  private syncPickups() {
    for (const pickup of this.state.pickups) {
      let sprite = this.pickupSprites.get(pickup.id);
      if (!sprite) {
        sprite = this.add
          .sprite(pickup.x, pickup.y, 'coffee', 'coffee_2')
          .setDepth(9)
          .setDisplaySize(24, 24);
        this.pickupSprites.set(pickup.id, sprite);
      }
      sprite.setPosition(pickup.x, pickup.y);
      sprite.setScale(0.047 + Math.sin(this.state.elapsed * 8 + pickup.id) * 0.004);
    }
  }

  private syncOrbiters() {
    const positions = getOrbitPositions(this.state);
    while (this.orbitSprites.length < positions.length) {
      this.orbitSprites.push(
        this.add
          .sprite(this.state.player.x, this.state.player.y, 'coffee', 'coffee_3')
          .setDepth(15)
          .setDisplaySize(38, 38),
      );
    }
    while (this.orbitSprites.length > positions.length) {
      this.orbitSprites.pop()?.destroy();
    }
    positions.forEach((position, index) => {
      const sprite = this.orbitSprites[index];
      sprite.setPosition(position.x, position.y);
      sprite.rotation -= 0.12;
    });
  }

  private syncBackground() {
    const camera = this.cameras.main;
    this.backgroundLayers.forEach((layer, index) => {
      const depthFactor = 0.08 + index * 0.035;
      layer.tilePositionX = camera.scrollX * depthFactor;
      layer.tilePositionY = camera.scrollY * depthFactor;
    });
  }

  private cullSprites() {
    const enemyIds = new Set(this.state.enemies.map((enemy) => enemy.id));
    for (const [id, sprite] of this.enemySprites) {
      if (enemyIds.has(id)) continue;
      sprite.destroy();
      this.enemySprites.delete(id);
    }

    const projectileIds = new Set(this.state.projectiles.map((projectile) => projectile.id));
    for (const [id, sprite] of this.projectileSprites) {
      if (projectileIds.has(id)) continue;
      sprite.destroy();
      this.projectileSprites.delete(id);
    }

    const pickupIds = new Set(this.state.pickups.map((pickup) => pickup.id));
    for (const [id, sprite] of this.pickupSprites) {
      if (pickupIds.has(id)) continue;
      sprite.destroy();
      this.pickupSprites.delete(id);
    }
  }
}
