import { LOGICAL_W, LOGICAL_H, STEP, BS, COLORS } from "./config.js";
import { LEVELS } from "./levels.js";
import { parseLevel } from "./world.js";
import { Player } from "./player.js";
import * as UI from "./ui.js";

const STATE = {
  LOADING: "LOADING",
  TITLE: "TITLE",
  LEVEL_SELECT: "LEVEL_SELECT",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  LEVEL_COMPLETE: "LEVEL_COMPLETE",
  GAME_COMPLETE: "GAME_COMPLETE",
};

const PUNS = ["a-maize-ing!", "egg-cellent!", "spec-taco-lar!"];

// Button rects in logical coords (mirroring the original placement).
const BTN = {
  pause: { x: LOGICAL_W - 75, y: 25, w: 50, h: 50 },
  play: { x: (LOGICAL_W - BS) / 2, y: 300, w: 50, h: 50 },
  restart: { x: ((LOGICAL_W - BS) / 4) * 3, y: 300, w: 50, h: 50 },
  home: { x: (LOGICAL_W - BS) / 4, y: 300, w: 50, h: 50 },
  mute: { x: 25, y: 25, w: 50, h: 50 },
};

export class Game {
  constructor({ ctx, images, input, audio, storage }) {
    this.ctx = ctx;
    this.images = images;
    this.input = input;
    this.audio = audio;
    this.storage = storage;
    this.state = STATE.TITLE;
    this.levelIndex = 0;
    this.player = new Player();
    this.world = null;
    this.elapsed = 0;
    this.lastBeat = false;
    this.fade = 0; // 0..1 overlay alpha for transitions
    this.acc = 0;
    this.lastTs = null;
    this.parallax = 0;
  }

  img(key) { return this.images.get(key); }

  start() {
    this.lastTs = null;
    requestAnimationFrame((t) => this._frame(t));
  }

  loadLevel(index) {
    this.levelIndex = index;
    const parsed = parseLevel(LEVELS[index]);
    this.world = { ...parsed, level: LEVELS[index] };
    this.player.reset();
    this.elapsed = 0;
    this.lastBeat = false;
  }

  _frame(ts) {
    if (this.lastTs == null) this.lastTs = ts;
    let dt = (ts - this.lastTs) / 1000;
    this.lastTs = ts;
    if (dt > 0.25) dt = 0.25; // avoid spiral after tab switch

    this.acc += dt;
    while (this.acc >= STEP) {
      this._fixedUpdate();
      this.acc -= STEP;
    }
    this._render();
    requestAnimationFrame((t) => this._frame(t));
  }

  _fixedUpdate() {
    this.parallax += 0.2;
    if (this.fade > 0) this.fade = Math.max(0, this.fade - 0.05);

    const tap = this.input.consumeTap();
    const confirm = this.input.consumeConfirm();

    switch (this.state) {
      case STATE.TITLE:
        if (confirm || tap) { this.audio.resume(); this._go(STATE.LEVEL_SELECT); }
        break;

      case STATE.LEVEL_SELECT:
        if (tap) this._handleLevelSelectTap(tap);
        break;

      case STATE.PLAYING:
        this._updatePlaying(tap, confirm);
        break;

      case STATE.PAUSED:
        this._updatePaused(tap);
        break;

      case STATE.LEVEL_COMPLETE:
        if (confirm || tap) {
          if (this.levelIndex + 1 >= LEVELS.length) this._go(STATE.GAME_COMPLETE);
          else this._go(STATE.LEVEL_SELECT);
        }
        break;

      case STATE.GAME_COMPLETE:
        if (confirm || tap) this._go(STATE.TITLE);
        break;
      default: break;
    }
  }

  _go(state) {
    this.state = state;
    this.fade = 1; // fade-in overlay that decays in _fixedUpdate
    if (state === STATE.PLAYING) this.audio.startMusic();
    else this.audio.stopMusic();
  }

  _handleLevelSelectTap(tap) {
    if (UI.pointInRect(tap, BTN.mute)) { this.audio.toggleMuted(); return; }
    // Three level tiles laid out horizontally.
    for (let i = 0; i < LEVELS.length; i++) {
      const tile = { x: 80 + i * 160, y: 250, w: 120, h: 120 };
      if (UI.pointInRect(tap, tile) && this.storage.isUnlocked(i)) {
        this.loadLevel(i);
        this._go(STATE.PLAYING);
        return;
      }
    }
  }

  _updatePlaying(tap, confirm) {
    if (confirm || (tap && UI.pointInRect(tap, BTN.pause))) {
      this._go(STATE.PAUSED);
      return;
    }
    if (tap && UI.pointInRect(tap, BTN.mute)) { this.audio.toggleMuted(); return; }

    for (const c of this.world.clouds) c.update();
    this.elapsed += STEP;

    const res = this.player.update(
      { left: this.input.left, right: this.input.right, jump: this.input.jump },
      this.world.blocks
    );
    if (res.jumped) this.audio.jump();
    if (res.died) this.audio.die();
    if (res.reachedFood) {
      this.audio.collect();
      this.storage.unlock(this.levelIndex + 1);
      this.lastBeat = this.storage.recordTime(this.levelIndex, this.elapsed);
      this._go(STATE.LEVEL_COMPLETE);
    }
  }

  _updatePaused(tap) {
    if (!tap) return;
    if (UI.pointInRect(tap, BTN.play)) { this._go(STATE.PLAYING); return; }
    if (UI.pointInRect(tap, BTN.restart)) { this.loadLevel(this.levelIndex); this._go(STATE.PLAYING); return; }
    if (UI.pointInRect(tap, BTN.home)) { this._go(STATE.LEVEL_SELECT); return; }
  }

  // ---------- rendering ----------

  _render() {
    const ctx = this.ctx;
    UI.clear(ctx);
    switch (this.state) {
      case STATE.TITLE: this._renderTitle(); break;
      case STATE.LEVEL_SELECT: this._renderLevelSelect(); break;
      case STATE.PLAYING: this._renderWorld(); this._renderHUD(); break;
      case STATE.PAUSED: this._renderWorld(); this._renderPaused(); break;
      case STATE.LEVEL_COMPLETE: this._renderLevelComplete(); break;
      case STATE.GAME_COMPLETE: this._renderGameComplete(); break;
      default: break;
    }
    if (this.fade > 0) UI.overlay(ctx, COLORS.white, this.fade);
  }

  _renderTitle() {
    const ctx = this.ctx;
    UI.drawBackground(ctx, this.img("yellowbg"));
    UI.text(ctx, "chiki", 110, 180, 100, COLORS.grey);
    UI.text(ctx, "chase", 75, 270, 100, COLORS.grey);
    UI.drawImage(ctx, this.img("bigchicken"), 300, 100);
    const label = "press 'enter' or tap";
    ctx.font = `50px "Winkle", sans-serif`;
    const w = ctx.measureText(label).width;
    ctx.fillStyle = COLORS.white; // readable strip behind the prompt
    ctx.fillRect((LOGICAL_W - w) / 2 - 15, 435, w + 30, 80);
    UI.centerText(ctx, label, 450, 50, COLORS.grey);
  }

  _renderLevelSelect() {
    const ctx = this.ctx;
    UI.drawBackground(ctx, this.img("orangebg"));
    UI.centerText(ctx, "select level", 120, 75, COLORS.grey);
    for (let i = 0; i < LEVELS.length; i++) {
      const tile = { x: 80 + i * 160, y: 250, w: 120, h: 120 };
      const unlocked = this.storage.isUnlocked(i);
      ctx.fillStyle = unlocked ? COLORS.white : "#b0b0b0";
      ctx.fillRect(tile.x, tile.y, tile.w, tile.h);
      const food = LEVELS[i].food;
      UI.drawImage(ctx, this.img(food), tile.x + 35, tile.y + 25, 50, 50);
      const best = this.storage.getBest(i);
      const label = !unlocked ? "locked" : best != null ? `${best.toFixed(1)}s` : LEVELS[i].name;
      UI.text(ctx, label, tile.x + 10, tile.y + 90, 24, COLORS.grey);
    }
    UI.drawImage(ctx, this.img(this.audio.muted ? "play" : "pause"), BTN.mute.x, BTN.mute.y);
  }

  _renderWorld() {
    const ctx = this.ctx;
    // Subtle parallax drift on the background (oversized so no edges show).
    const drift = Math.sin(this.parallax * 0.05) * 6;
    UI.drawImage(ctx, this.img(this.world.level.background), -10 + drift, -10, 620, 620);
    for (const b of this.world.blocks) {
      // Solid tiles get a 1px draw bleed so adjacent platforms never show a
      // hairline seam after fractional canvas scaling. Collision keeps b.w/b.h.
      const bleed = b.kind === "solid" ? 1 : 0;
      UI.drawImage(ctx, this.img(b.asset), b.x, b.y, b.w + bleed, b.h + bleed);
    }
    UI.drawImage(ctx, this.img(this.player.spriteKey()), this.player.x, this.player.y, this.player.w, this.player.h);
  }

  _renderHUD() {
    const ctx = this.ctx;
    UI.drawImage(ctx, this.img("pause"), BTN.pause.x, BTN.pause.y);
    UI.text(ctx, `${this.elapsed.toFixed(1)}s`, 25, 25, 30, COLORS.black);
  }

  _renderPaused() {
    const ctx = this.ctx;
    UI.overlay(ctx, COLORS.white, 0.78);
    UI.centerText(ctx, "paused", 200, 100, COLORS.black);
    UI.drawImage(ctx, this.img("play"), BTN.play.x, BTN.play.y);
    UI.drawImage(ctx, this.img("restart"), BTN.restart.x, BTN.restart.y);
    UI.drawImage(ctx, this.img("home"), BTN.home.x, BTN.home.y);
  }

  _renderLevelComplete() {
    const ctx = this.ctx;
    UI.drawBackground(ctx, this.img("greenbg"));
    const pun = PUNS[this.levelIndex];
    UI.centerText(ctx, pun, LOGICAL_H / 2 - 30, 75, COLORS.black);
    const t = `time ${this.elapsed.toFixed(1)}s`;
    UI.centerText(ctx, t, LOGICAL_H / 2 + 60, 30, COLORS.grey);
    if (this.lastBeat) UI.centerText(ctx, "new best!", LOGICAL_H / 2 + 100, 30, COLORS.black);
    UI.centerText(ctx, "press 'enter' or tap to continue", 475, 30, COLORS.grey);
    // Decorative food around the pun (mirrors original).
    const food = this.img(LEVELS[this.levelIndex].food);
    const cx = (LOGICAL_W - BS) / 2;
    const top = LOGICAL_H / 2 - 30 - BS - 15;
    for (const dx of [-BS * 2, 0, BS * 2]) UI.drawImage(ctx, food, cx + dx, top, BS, BS);
  }

  _renderGameComplete() {
    const ctx = this.ctx;
    UI.drawBackground(ctx, this.img("redbg"));
    UI.centerText(ctx, "you win!", LOGICAL_H / 2 - 60, 75, COLORS.black);
    UI.centerText(ctx, "all foods collected", LOGICAL_H / 2 + 30, 30, COLORS.grey);
    UI.centerText(ctx, "press 'enter' or tap", LOGICAL_H / 2 + 80, 30, COLORS.grey);
  }
}

export { STATE };
