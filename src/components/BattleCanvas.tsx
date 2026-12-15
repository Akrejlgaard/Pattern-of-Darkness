import { useEffect, useRef } from 'react';
import { ARMORS, WEAPONS } from '../game/gameData';
import type { ActiveEnemy, HeroState } from '../game/combatEngine';
import {
  CHEST_SPRITE,
  drawPixelSprite,
  ENEMY_SPRITES,
  getHeroSprite,
} from '../game/pixelSprites';

export interface CombatVisualEvent {
  seq: number;
  kind:
    | 'hero_attack'
    | 'hero_power'
    | 'hero_heal'
    | 'hero_defend'
    | 'enemy_attack'
    | 'enemy_charge'
    | 'enemy_defeat'
    | 'level_up';
  value?: number;
  isCrit?: boolean;
  label?: string;
}

interface BattleCanvasProps {
  mode: 'title' | 'battle';
  hero: HeroState;
  enemy: ActiveEnemy;
  visualEvent: CombatVisualEvent | null;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
}

interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  text: string;
  color: string;
  scale: number;
}

const PARTICLE_POOL_SIZE = 96;
const FLOAT_TEXT_POOL_SIZE = 16;

export default function BattleCanvas({
  mode,
  hero,
  enemy,
  visualEvent,
}: BattleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ mode, hero, enemy });
  propsRef.current = { mode, hero, enemy };

  const animStateRef = useRef({
    lastEventSeq: -1,
    hitstop: 0,
    trauma: 0,
    heroLunge: 0,
    enemyLunge: 0,
    heroFlash: 0,
    enemyFlash: 0,
    slashTimer: 0,
    slashPower: false,
    enemyKoTimer: 0,
    levelUpFlash: 0,
    time: 0,
  });

  // Pre-allocated zero-GC pools
  const particlesRef = useRef<Particle[]>(
    Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.5,
      size: 4,
      color: '#ffffff',
      gravity: 220,
    }))
  );
  const particleCursorRef = useRef(0);

  const floatTextsRef = useRef<FloatingText[]>(
    Array.from({ length: FLOAT_TEXT_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vy: -55,
      life: 0,
      maxLife: 1,
      text: '',
      color: '#ffffff',
      scale: 1,
    }))
  );
  const floatCursorRef = useRef(0);

  const spawnBurst = (
    x: number,
    y: number,
    count: number,
    colors: string[],
    speed: number = 140,
    gravity: number = 260
  ) => {
    const pool = particlesRef.current;
    for (let i = 0; i < count; i++) {
      const idx = particleCursorRef.current;
      particleCursorRef.current = (idx + 1) % PARTICLE_POOL_SIZE;
      const p = pool[idx];
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const mag = speed * (0.45 + Math.random() * 0.75);
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 18;
      p.y = y + (Math.random() - 0.5) * 18;
      p.vx = Math.cos(angle) * mag;
      p.vy = Math.sin(angle) * mag - 40;
      p.maxLife = 0.35 + Math.random() * 0.38;
      p.life = p.maxLife;
      p.size = Math.random() > 0.45 ? 6 : 4;
      p.color = colors[i % colors.length];
      p.gravity = gravity;
    }
  };

  const spawnFloatingText = (
    x: number,
    y: number,
    text: string,
    color: string,
    scale: number = 1
  ) => {
    const pool = floatTextsRef.current;
    const idx = floatCursorRef.current;
    floatCursorRef.current = (idx + 1) % FLOAT_TEXT_POOL_SIZE;
    const ft = pool[idx];
    ft.active = true;
    ft.x = x;
    ft.y = y;
    ft.vy = -52;
    ft.maxLife = 0.95;
    ft.life = ft.maxLife;
    ft.text = text;
    ft.color = color;
    ft.scale = scale;
  };

  // React to discrete combat visual triggers without tearing down RAF loop
  useEffect(() => {
    if (!visualEvent) return;
    const st = animStateRef.current;
    if (visualEvent.seq === st.lastEventSeq) return;
    st.lastEventSeq = visualEvent.seq;

    const canvas = canvasRef.current;
    const w = canvas ? canvas.clientWidth : 960;
    const h = canvas ? canvas.clientHeight : 540;
    const heroX = w * 0.28;
    const enemyX = w * 0.72;
    const floorY = h * 0.73;

    switch (visualEvent.kind) {
      case 'hero_attack':
      case 'hero_power': {
        const heavy = visualEvent.kind === 'hero_power' || Boolean(visualEvent.isCrit);
        st.heroLunge = 1;
        st.enemyFlash = heavy ? 0.16 : 0.1;
        st.slashTimer = 0.22;
        st.slashPower = heavy;
        st.hitstop = heavy ? 0.055 : 0.028;
        st.trauma = Math.min(1, st.trauma + (heavy ? 0.55 : 0.25));
        spawnBurst(
          enemyX,
          floorY - 68,
          heavy ? 20 : 11,
          heavy ? ['#fde047', '#f97316', '#ffffff'] : ['#f8fafc', '#fbbf24', '#94a3b8'],
          heavy ? 180 : 125
        );
        if (visualEvent.value !== undefined) {
          spawnFloatingText(
            enemyX,
            floorY - 120,
            visualEvent.isCrit ? `CRIT -${visualEvent.value}!` : `-${visualEvent.value}`,
            visualEvent.isCrit ? '#fde047' : '#ffffff',
            visualEvent.isCrit ? 1.25 : 1
          );
        }
        break;
      }
      case 'hero_heal': {
        spawnBurst(heroX, floorY - 58, 16, ['#34d399', '#a7f3d0', '#ffffff'], 95, -90);
        if (visualEvent.value !== undefined) {
          spawnFloatingText(heroX, floorY - 115, `+${visualEvent.value} HP`, '#34d399', 1.05);
        }
        break;
      }
      case 'hero_defend': {
        spawnBurst(heroX + 18, floorY - 58, 10, ['#38bdf8', '#bae6fd', '#ffffff'], 80, 40);
        spawnFloatingText(heroX, floorY - 115, 'SKJOLD OPPE', '#38bdf8', 0.95);
        break;
      }
      case 'enemy_attack': {
        st.enemyLunge = 1;
        st.heroFlash = 0.14;
        st.hitstop = 0.04;
        st.trauma = Math.min(1, st.trauma + 0.45);
        spawnBurst(heroX, floorY - 64, 14, ['#ef4444', '#fca5a5', '#f59e0b'], 140);
        if (visualEvent.value !== undefined) {
          spawnFloatingText(heroX, floorY - 115, `-${visualEvent.value}`, '#f87171', 1.1);
        }
        break;
      }
      case 'enemy_charge': {
        spawnBurst(enemyX, floorY - 76, 14, ['#f59e0b', '#ef4444', '#fde047'], 110, -70);
        spawnFloatingText(enemyX, floorY - 130, 'LADER OP!', '#fbbf24', 1.05);
        break;
      }
      case 'enemy_defeat': {
        st.enemyKoTimer = 0.42;
        st.hitstop = 0.07;
        st.trauma = 0.7;
        spawnBurst(enemyX, floorY - 62, 28, ['#fbbf24', '#fde047', '#ffffff', '#f97316'], 200);
        if (visualEvent.label) {
          spawnFloatingText(enemyX, floorY - 125, visualEvent.label, '#fde047', 1.15);
        }
        break;
      }
      case 'level_up': {
        st.levelUpFlash = 0.7;
        spawnBurst(heroX, floorY - 70, 26, ['#fde047', '#f59e0b', '#38bdf8', '#ffffff'], 190, -110);
        spawnFloatingText(
          heroX,
          floorY - 135,
          visualEvent.label ?? 'LEVEL OP!',
          '#fde047',
          1.3
        );
        break;
      }
    }
  }, [visualEvent]);

  // Mount single RAF loop once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 960;
    let height = 540;
    const bgCanvas = document.createElement('canvas');
    const bgCtx = bgCanvas.getContext('2d');
    let cachedBgMode: 'title' | 'battle' | null = null;

    const renderStaticBackdrop = (isTitle: boolean) => {
      if (!bgCtx) return;
      bgCanvas.width = width;
      bgCanvas.height = height;
      bgCtx.imageSmoothingEnabled = false;

      const bgGrad = bgCtx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, '#0c0a14');
      bgGrad.addColorStop(0.58, '#171226');
      bgGrad.addColorStop(1, '#120e1b');
      bgCtx.fillStyle = bgGrad;
      bgCtx.fillRect(0, 0, width, height);

      const isMobile = width < 640;
      const floorY = Math.round(
        height * (isTitle ? (isMobile ? 0.74 : 0.78) : isMobile ? 0.61 : 0.73)
      );
      const brickW = 64;
      const brickH = 32;
      const wallStartY = isTitle ? Math.round(height * 0.38) : Math.round(height * 0.16);

      bgCtx.fillStyle = '#1e1830';
      for (let row = 0; row * brickH + wallStartY < floorY; row++) {
        const y = wallStartY + row * brickH;
        const offset = (row % 2) * (brickW / 2);
        for (let x = -brickW; x < width + brickW; x += brickW) {
          bgCtx.fillRect(Math.round(x + offset + 2), y + 2, brickW - 4, brickH - 4);
        }
      }

      // Stone arch columns framing arena
      const pillarW = Math.max(36, Math.round(width * 0.055));
      bgCtx.fillStyle = '#251e3a';
      bgCtx.fillRect(Math.round(width * 0.08), wallStartY, pillarW, floorY - wallStartY);
      bgCtx.fillRect(Math.round(width * 0.92 - pillarW), wallStartY, pillarW, floorY - wallStartY);
      bgCtx.fillStyle = '#33294f';
      bgCtx.fillRect(Math.round(width * 0.08), wallStartY, 6, floorY - wallStartY);
      bgCtx.fillRect(Math.round(width * 0.92 - pillarW), wallStartY, 6, floorY - wallStartY);

      // Dungeon stone floor tiles
      bgCtx.fillStyle = '#262038';
      bgCtx.fillRect(0, floorY, width, height - floorY);
      bgCtx.fillStyle = '#3d3357';
      bgCtx.fillRect(0, floorY, width, 4);

      const tileW = 48;
      bgCtx.fillStyle = '#1c172b';
      for (let x = 0; x < width; x += tileW) {
        bgCtx.fillRect(x, floorY + 12, tileW - 4, 22);
        bgCtx.fillRect(x + 24, floorY + 42, tileW - 4, 24);
      }
      cachedBgMode = isTitle ? 'title' : 'battle';
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(320, Math.floor(rect.width));
      height = Math.max(240, Math.floor(rect.height));
      canvas.width = width;
      canvas.height = height;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      renderStaticBackdrop(propsRef.current.mode === 'title');
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let rafId = 0;
    let lastTime = performance.now();

    const drawTorch = (x: number, y: number, t: number) => {
      const flicker = Math.sin(t * 11 + x) * 2 + Math.cos(t * 17 + y) * 1.5;
      // Retro stepped pixel warm light halo (zero gradient allocations per frame)
      const rOuter = Math.round(52 + flicker * 2);
      const rInner = Math.round(28 + flicker);
      ctx.fillStyle = 'rgba(234, 88, 12, 0.12)';
      ctx.fillRect(Math.round(x - rOuter), Math.round(y - rOuter - 8), rOuter * 2, rOuter * 2);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
      ctx.fillRect(Math.round(x - rInner), Math.round(y - rInner - 8), rInner * 2, rInner * 2);

      // Pixel torch bracket
      ctx.fillStyle = '#5c4028';
      ctx.fillRect(Math.round(x - 3), Math.round(y), 6, 16);
      ctx.fillStyle = '#3b2d47';
      ctx.fillRect(Math.round(x - 6), Math.round(y + 4), 12, 4);

      // Pixel flame
      const fh = Math.round(12 + flicker);
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(Math.round(x - 5), Math.round(y - fh), 10, fh);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(Math.round(x - 3), Math.round(y - fh + 3), 6, Math.max(4, fh - 4));
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(Math.round(x - 1), Math.round(y - 5), 2, 4);
    };

    const drawDungeonBackdrop = (t: number, isTitle: boolean) => {
      const targetMode = isTitle ? 'title' : 'battle';
      if (cachedBgMode !== targetMode) {
        renderStaticBackdrop(isTitle);
      }
      ctx.drawImage(bgCanvas, 0, 0);

      const isMobile = width < 640;
      const floorY = Math.round(
        height * (isTitle ? (isMobile ? 0.74 : 0.78) : isMobile ? 0.61 : 0.73)
      );

      // Flickering wall torches
      drawTorch(width * 0.17, floorY - 120, t);
      drawTorch(width * 0.83, floorY - 120, t + 1.4);

      // Gentle drifting embers in background
      ctx.fillStyle = 'rgba(251, 191, 36, 0.45)';
      for (let i = 0; i < 12; i++) {
        const ex = ((i * 137 + t * (12 + (i % 4) * 5)) % (width + 40)) - 20;
        const ey = floorY - 20 - ((i * 73 + t * (16 + (i % 3) * 7)) % (floorY * 0.75));
        ctx.fillRect(Math.round(ex), Math.round(ey), 3, 3);
      }

      return floorY;
    };

    const tick = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);

      const st = animStateRef.current;
      st.time += dt;

      // Hitstop freezes motion slightly while shake/flash still tick
      const simDt = st.hitstop > 0 ? 0 : dt;
      if (st.hitstop > 0) st.hitstop = Math.max(0, st.hitstop - dt);

      st.trauma = Math.max(0, st.trauma - dt * 1.9);
      st.heroLunge = Math.max(0, st.heroLunge - simDt * 4.5);
      st.enemyLunge = Math.max(0, st.enemyLunge - simDt * 4.5);
      st.heroFlash = Math.max(0, st.heroFlash - dt);
      st.enemyFlash = Math.max(0, st.enemyFlash - dt);
      st.slashTimer = Math.max(0, st.slashTimer - dt);
      st.enemyKoTimer = Math.max(0, st.enemyKoTimer - dt);
      st.levelUpFlash = Math.max(0, st.levelUpFlash - dt);

      // Update pooled particles
      const pool = particlesRef.current;
      for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
        const p = pool[i];
        if (!p.active) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.active = false;
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += p.gravity * dt;
      }

      // Update pooled floating combat numbers
      const floats = floatTextsRef.current;
      for (let i = 0; i < FLOAT_TEXT_POOL_SIZE; i++) {
        const ft = floats[i];
        if (!ft.active) continue;
        ft.life -= dt;
        if (ft.life <= 0) {
          ft.active = false;
          continue;
        }
        ft.y += ft.vy * dt;
        ft.vy *= 0.96;
      }

      // Screen shake from trauma^2
      const shakeMag = st.trauma * st.trauma * 10;
      const shakeX = shakeMag > 0.1 ? (Math.random() - 0.5) * 2 * shakeMag : 0;
      const shakeY = shakeMag > 0.1 ? (Math.random() - 0.5) * 2 * shakeMag : 0;

      ctx.save();
      ctx.translate(Math.round(shakeX), Math.round(shakeY));

      const { mode: currentMode, hero: currentHero, enemy: currentEnemy } = propsRef.current;
      const floorY = drawDungeonBackdrop(st.time, currentMode === 'title');

      const weapon = WEAPONS.find((w) => w.id === currentHero.weaponId) ?? WEAPONS[0];
      const armor = ARMORS.find((a) => a.id === currentHero.armorId) ?? ARMORS[0];
      const heroSprite = getHeroSprite(
        weapon.bladeColor,
        weapon.hiltColor,
        armor.armorColor,
        armor.trimColor
      );

      const basePixel = Math.max(4, Math.min(7, Math.floor(width / 155)));

      if (currentMode === 'title') {
        // Title scene: Hero standing guard on left, gleaming Gold Chest & lurking Dragon on right
        const bob = Math.round(Math.sin(st.time * 3.2) * 3);
        const heroX = width * 0.2;
        const chestX = width * 0.77;
        const dragonX = width * 0.84;

        // Ground shadows
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.fillRect(Math.round(heroX - 36), floorY + 2, 72, 10);
        ctx.fillRect(Math.round(chestX - 36), floorY + 4, 72, 10);

        // Stepped retro pixel golden glow behind treasure trap
        ctx.fillStyle = 'rgba(250, 204, 21, 0.11)';
        ctx.fillRect(Math.round(chestX - 68), Math.round(floorY - 96), 136, 98);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.18)';
        ctx.fillRect(Math.round(chestX - 44), Math.round(floorY - 72), 88, 72);

        drawPixelSprite(ctx, ENEMY_SPRITES.boss_dragon, dragonX, floorY - 34 + Math.round(Math.cos(st.time * 2.2) * 4), basePixel, {
          alpha: 0.35,
        });
        drawPixelSprite(ctx, CHEST_SPRITE, chestX, floorY + 2, basePixel);
        drawPixelSprite(ctx, heroSprite, heroX, floorY + 2 + bob, basePixel + 1);
      } else {
        // Active Turn-Based Battle Scene
        const heroBaseX = width * 0.28;
        const enemyBaseX = width * 0.72;
        const lungeOffset = Math.sin(st.heroLunge * Math.PI) * Math.min(120, width * 0.14);
        const enemyLungeOffset = Math.sin(st.enemyLunge * Math.PI) * Math.min(120, width * 0.14);

        const heroX = heroBaseX + lungeOffset;
        const enemyX = enemyBaseX - enemyLungeOffset;
        const heroBob = Math.round(Math.sin(st.time * 3.6) * 2.5);
        const enemyBob = Math.round(Math.sin(st.time * 3.1 + 1.1) * 3);

        // Ground shadows
        ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
        ctx.fillRect(Math.round(heroX - 42), floorY + 2, 84, 12);
        const enemyShadowW = currentEnemy.isBoss ? 124 : 88;
        ctx.fillRect(Math.round(enemyX - enemyShadowW / 2), floorY + 2, enemyShadowW, 12);

        // Level-up golden aura pillar
        if (st.levelUpFlash > 0) {
          ctx.fillStyle = `rgba(253, 224, 71, ${st.levelUpFlash * 0.45})`;
          ctx.fillRect(Math.round(heroX - 54), floorY - 220, 108, 226);
        }

        // Defending shield barrier aura
        if (currentHero.defending) {
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 4;
          ctx.strokeRect(
            Math.round(heroX - 48),
            Math.round(floorY - basePixel * 17 - 12),
            96,
            basePixel * 17 + 16
          );
          ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
          ctx.fillRect(
            Math.round(heroX - 48),
            Math.round(floorY - basePixel * 17 - 12),
            96,
            basePixel * 17 + 16
          );
        }

        // Draw Hero
        drawPixelSprite(ctx, heroSprite, heroX, floorY + 2 + heroBob, basePixel + 1, {
          hitFlash: st.heroFlash > 0,
        });

        // Charging enemy danger aura (stepped retro pixel glow)
        if (currentEnemy.intent.type === 'heavy' || currentEnemy.intent.type === 'charging') {
          const pulse = 0.18 + Math.sin(st.time * 10) * 0.08;
          const auraR = currentEnemy.isBoss ? 78 : 58;
          ctx.fillStyle =
            currentEnemy.intent.type === 'heavy'
              ? `rgba(239, 68, 68, ${pulse + 0.12})`
              : `rgba(245, 158, 11, ${pulse})`;
          ctx.fillRect(
            Math.round(enemyX - auraR),
            Math.round(floorY - auraR * 2),
            auraR * 2,
            auraR * 2
          );
        }

        // Draw Enemy (with KO dissolve if defeated)
        const enemySprite = ENEMY_SPRITES[currentEnemy.spriteId] ?? ENEMY_SPRITES.slime;
        const enemyScale = currentEnemy.isBoss ? basePixel + 2 : basePixel + 1;
        const koAlpha = st.enemyKoTimer > 0 ? Math.max(0.15, st.enemyKoTimer / 0.42) : 1;
        const koDrop = st.enemyKoTimer > 0 ? Math.round((1 - koAlpha) * 24) : 0;

        drawPixelSprite(
          ctx,
          enemySprite,
          enemyX,
          floorY + 2 + enemyBob + koDrop,
          enemyScale,
          {
            hitFlash: st.enemyFlash > 0,
            alpha: koAlpha,
          }
        );

        // Pixel slash arc effect on hit
        if (st.slashTimer > 0) {
          const progress = 1 - st.slashTimer / 0.22;
          ctx.save();
          ctx.strokeStyle = st.slashPower ? '#fde047' : '#ffffff';
          ctx.lineWidth = st.slashPower ? 8 : 5;
          ctx.beginPath();
          ctx.moveTo(enemyX - 42, floorY - 105 + progress * 15);
          ctx.lineTo(enemyX + 42, floorY - 35 + progress * 15);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Draw pooled particles
      for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
        const p = pool[i];
        if (!p.active) continue;
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
      ctx.globalAlpha = 1;

      // Draw pooled floating combat numbers
      ctx.textAlign = 'center';
      for (let i = 0; i < FLOAT_TEXT_POOL_SIZE; i++) {
        const ft = floats[i];
        if (!ft.active) continue;
        ctx.globalAlpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
        const fontSize = Math.round(20 * ft.scale);
        ctx.font = `700 ${fontSize}px "JetBrains Mono", monospace`;
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#0c0a14';
        ctx.strokeText(ft.text, Math.round(ft.x), Math.round(ft.y));
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
      }
      ctx.globalAlpha = 1;

      ctx.restore();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="battle-canvas"
      className="pixel-canvas block h-full w-full"
      aria-label="Guldfælden pixel-art kamparena"
    />
  );
}
