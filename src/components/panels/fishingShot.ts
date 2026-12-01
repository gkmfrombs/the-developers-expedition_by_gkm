const DURATION = 5.3;
const BOY = { x: 44, y: 99, width: 490 };
const BOY_SOURCE = { width: 990, height: 1024 };
const FISH_SOURCE = { x: 1184, y: 158, width: 220, height: 630 };
const unit = BOY.width / BOY_SOURCE.width;

type Point = { x: number; y: number };

function blend(start: number, end: number, amount: number) {
  return start + (end - start) * amount;
}

function ease(start: number, end: number, time: number) {
  const amount = Math.min(1, Math.max(0, (time - start) / (end - start)));
  return amount * amount * (3 - 2 * amount);
}

function pose(time: number) {
  const pull = ease(0.48, 1.35, time) - 0.84 * ease(2.08, 3.65, time);
  const recoil = Math.sin((time - 1.37) * 12) * Math.exp(-2.2 * Math.max(0, time - 1.37))
    * ease(1.35, 1.49, time);
  const haul = ease(2.14, 3.46, time);
  const brace = -0.17 * ease(0.02, 0.39, time) * (1 - ease(0.39, 0.66, time));
  const tug = 0.22 * ease(1.78, 2.05, time) * (1 - ease(2.05, 2.49, time));
  const pitch = brace + pull + tug - recoil * 0.16 + haul * 0.24;
  return { pitch, haul, recoil, breath: Math.sin(time * 2.7) };
}

type Pose = ReturnType<typeof pose>;

function upperBody(sourceY: number, frame: Pose) {
  const lift = 1 - ease(210, 650, sourceY);
  return {
    x: lift * (-65 * frame.pitch + 4 * frame.breath),
    y: lift * (-40 * frame.pitch + 4 * frame.breath),
  };
}

function handPosition(frame: Pose): Point {
  const shift = upperBody(209, frame);
  return { x: BOY.x + (604 + shift.x) * unit, y: BOY.y + (209 + shift.y) * unit };
}

function paintBoy(ctx: CanvasRenderingContext2D, sprites: HTMLImageElement, frame: Pose, time: number) {
  const width = BOY_SOURCE.width;
  const height = BOY_SOURCE.height;
  const blink = Math.max(0, 1 - Math.abs(time - 1.07) / 0.105, 1 - Math.abs(time - 3.81) / 0.11);
  const grin = ease(2.2, 3.48, time);
  const eyeRow = 111;
  const mouthRow = 157;

  // Resample short bands of the original photo. The dock and legs stay planted
  // while the shoulders pull back and the face responds to the catch.
  for (let y = 0; y < height; y += 5) {
    const next = Math.min(y + 5, height);
    const point = (row: number) => {
      const body = upperBody(row, frame);
      const eyeMotion = 5 * blink * Math.exp(-Math.pow((row - eyeRow + 5) / 10, 2));
      const smileMotion = 3 * grin * Math.exp(-Math.pow((row - mouthRow) / 15, 2));
      return { x: body.x, y: body.y + eyeMotion + smileMotion };
    };
    const top = point(y);
    const bottom = point(next);
    ctx.drawImage(sprites, 0, y, width, next - y, BOY.x + top.x * unit,
      BOY.y + (y + top.y) * unit, BOY.width, (next - y + bottom.y - top.y) * unit + 0.2);
  }
}

function paintRod(ctx: CanvasRenderingContext2D, hand: Point, frame: Pose, fish: Point, lineAlpha: number) {
  const tip = {
    x: 861 - 260 * frame.pitch - 198 * frame.haul + 18 * frame.recoil,
    y: 299 - 202 * frame.pitch - 108 * frame.haul + 24 * frame.recoil,
  };
  const control = { x: hand.x + 48 + 39 * frame.pitch, y: hand.y - 95 - 100 * frame.pitch };

  ctx.beginPath();
  ctx.moveTo(hand.x - 22, hand.y + 39);
  ctx.lineTo(hand.x - 4, hand.y + 8);
  ctx.lineWidth = 8;
  ctx.lineCap = "round";
  ctx.strokeStyle = "#3d281b";
  ctx.stroke();

  const wood = ctx.createLinearGradient(hand.x, hand.y, tip.x, tip.y);
  wood.addColorStop(0, "#e8a974");
  wood.addColorStop(0.36, "#986c4d");
  wood.addColorStop(1, "#e6cfad");
  ctx.strokeStyle = wood;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(hand.x + 7, hand.y - 14);
  ctx.bezierCurveTo(control.x, control.y, tip.x - 80, tip.y - (48 + 36 * frame.pitch), tip.x, tip.y);
  ctx.stroke();

  ctx.globalAlpha = lineAlpha * 0.78;
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = "#fff3cf";
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(blend(tip.x, fish.x, 0.45) + (25 - 15 * frame.pitch), blend(tip.y, fish.y, 0.45), fish.x, fish.y);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function paintFish(ctx: CanvasRenderingContext2D, sprites: HTMLImageElement, fish: Point, time: number, alpha: number) {
  if (alpha <= 0) return;
  const { x, y, width, height } = FISH_SOURCE;
  const clearWater = ease(0.64, 1.38, time);
  const thrash = clearWater * (1 - 0.7 * ease(2.7, 4.21, time));
  const scale = 0.19 + 0.045 * ease(1.7, 3.14, time);

  ctx.save();
  ctx.translate(fish.x, fish.y);
  ctx.rotate(-0.5 * clearWater + 0.78 * ease(1.6, 2.9, time) + Math.sin(time * 13) * 0.46 * thrash);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;
  for (let row = 0; row < height; row += 11) {
    const depth = row / height;
    const twist = Math.sin(time * 23 - depth * 6.4);
    const shift = 68 * depth * depth * twist * thrash;
    const foreshorten = 1 - 0.26 * Math.abs(twist) * thrash;
    const band = Math.min(11, height - row);
    ctx.drawImage(sprites, x, y + row, width, band, -width * foreshorten * 0.66 + shift,
      row, width * foreshorten, band + 0.3);
  }
  ctx.restore();
}

function paintDockReflection(ctx: CanvasRenderingContext2D, sprites: HTMLImageElement, time: number) {
  const waterline = BOY.y + 1004 * unit;
  // Reflect the last section of the pilings in short strips with a little
  // horizontal refraction, then soften the point that meets the water.
  for (let row = 0; row < 146; row += 4) {
    const shift = 2.8 * Math.sin(row * 0.13 - time * 4.5) + Math.sin(row * 0.41 + time * 2.6);
    ctx.globalAlpha = 0.27 * (1 - row / 146) ** 2;
    ctx.drawImage(sprites, 0, 1004 - row, 532, 4,
      BOY.x + shift, waterline + row * unit * 0.64, 532 * unit, 2.2);
  }
  ctx.globalAlpha = 1;
}

function paintSplash(ctx: CanvasRenderingContext2D, time: number, origin: Point) {
  for (let i = 0; i < 52; i++) {
    const random = ((i * 79) % 53) / 53;
    const lifetime = 0.58 + random * 0.5;
    const t = time - 0.83 - (i % 7) * 0.035;
    if (t < 0 || t > lifetime) continue;
    const x = origin.x + t * (135 - random * 270);
    const y = origin.y + t * (-225 - (i % 11) * 18) + 300 * t * t;
    ctx.globalAlpha = (1 - t / lifetime) * (0.25 + random * 0.56);
    ctx.fillStyle = i % 3 ? "#e4faf3" : "#ffdfb1";
    ctx.beginPath();
    ctx.ellipse(x, y, 0.6 + random * 1.45, 1.1 + random * 2.65, random - 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function paintWater(ctx: CanvasRenderingContext2D, time: number, origin: Point) {
  for (let i = 0; i < 4; i++) {
    const age = time - 0.72 - i * 0.19;
    if (age < 0 || age > 2.3) continue;
    ctx.globalAlpha = 0.46 * (1 - age / 2.3);
    ctx.strokeStyle = "#f3efc7";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(origin.x, origin.y, 10 + age * 72, 2.5 + age * 10, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function paintSurface(ctx: CanvasRenderingContext2D, time: number, width: number, origin: Point) {
  ctx.lineCap = "round";
  for (let i = 0; i < 34; i++) {
    const seed = ((i * 37) % 53) / 53;
    const depth = ((i * 17) % 31) / 31;
    const x = seed * width + 22 * Math.sin(time * (0.56 + depth * 0.34) + i * 0.7);
    const y = origin.y - 125 + 260 * depth;
    const length = 11 + depth * 31 + seed * 38;
    const glint = ctx.createLinearGradient(x - length, y, x + length, y);
    glint.addColorStop(0, "#fff2bf00");
    glint.addColorStop(0.5, i % 3 ? "#d6fff8" : "#ffdc99");
    glint.addColorStop(1, "#fff2bf00");
    ctx.globalAlpha = (0.035 + depth * 0.1) * (0.15 + 0.85 * Math.sin(time * 1.2 + i * 0.91) ** 4);
    ctx.strokeStyle = glint;
    ctx.lineWidth = 0.65 + depth;
    ctx.beginPath();
    ctx.moveTo(x - length, y);
    ctx.quadraticCurveTo(x, y + 1.4 + depth * 2, x + length, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function paintWaterSpray(ctx: CanvasRenderingContext2D, fish: Point, time: number) {
  for (let i = 0; i < 22; i++) {
    const seed = ((i * 31) % 47) / 47;
    const age = time - 1.16 - 1.42 * seed;
    if (age < 0 || age > 0.43) continue;
    const x = fish.x + age * (70 + 130 * seed) + Math.sin(i) * 31;
    const y = fish.y + 26 + age * (26 + 146 * seed) + age * age * 410;
    ctx.globalAlpha = (1 - age / 0.43) * (0.24 + 0.62 * seed);
    ctx.strokeStyle = i % 3 ? "#eafff9" : "#ffe7c4";
    ctx.lineWidth = 0.65 + seed;
    ctx.beginPath();
    ctx.moveTo(x - 1, y - 3 - age * 9);
    ctx.lineTo(x, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function paintAir(ctx: CanvasRenderingContext2D, time: number, width: number) {
  for (let i = 0; i < 24; i++) {
    const x = (((i * 167) % 719) / 719) * width + 13 * Math.sin(time * 0.8 + i);
    const y = 96 + i * 16 - time * (3 + i % 4);
    ctx.globalAlpha = 0.1 + 0.15 * Math.sin(i + time * 0.55) ** 2;
    ctx.fillStyle = "#ffe3a8";
    ctx.beginPath();
    ctx.arc(x, y, 0.65 + (i % 3) * 0.52, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function playFishingShot(canvas: HTMLCanvasElement, onComplete: () => void) {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    onComplete();
    return () => {};
  }

  const sprites = new Image();
  sprites.src = "/assets/fisherman/cinematic-sprites.webp";
  let disposed = false;
  let raf = 0;
  let width = 0;
  let height = 0;
  let ratio = 1;
  let time = 0;
  let previous = 0;
  const splash = { x: 814, y: 545 };

  function draw() {
    if (!ctx || !width || !height || !sprites.naturalWidth) return;
    const strike = ease(0.71, 1.12, time) * (1 - ease(1.12, 1.9, time));
    const zoom = 1 + 0.06 * ease(0, 1.33, time) + strike * 0.035 - 0.035 * ease(2.2, DURATION, time);
    const mobile = width / height < 1.05;
    const virtualWidth = mobile ? 900 : 1050;
    const scale = Math.min(width / virtualWidth, height / 698) * zoom;
    const offsetX = (width - virtualWidth * scale) * 0.5 - strike * width * 0.012;
    const offsetY = (height - 610 * scale) * (mobile ? 0.54 : 0.64) + strike * height * 0.009;
    const frame = pose(time);
    const rise = ease(0.72, 1.62, time);
    const land = ease(1.52, 3.71, time);
    const appear = ease(0.77, 1.18, time);
    const fade = 1 - ease(4.13, 4.85, time);
    const fish = {
      x: splash.x + 36 * Math.sin(rise * Math.PI) - 320 * land + Math.sin(time * 12) * 11 * rise * (1 - land),
      y: splash.y - 335 * rise + 71 * land + Math.sin(rise * Math.PI) * -47,
    };

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);
    paintAir(ctx, time, virtualWidth);
    paintSurface(ctx, time, virtualWidth, splash);
    paintWater(ctx, time, splash);
    paintDockReflection(ctx, sprites, time);
    paintBoy(ctx, sprites, frame, time);
    paintRod(ctx, handPosition(frame), frame, fish, 1 - ease(4.2, 4.94, time));
    paintFish(ctx, sprites, fish, time, appear * fade);
    paintSplash(ctx, time, splash);
    paintWaterSpray(ctx, fish, time);
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    ratio = Math.min(devicePixelRatio || 1, 1.75);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    draw();
  }

  function tick(now: number) {
    time = Math.min(DURATION, time + Math.min(0.06, (now - previous) / 1000));
    previous = now;
    draw();
    if (time === DURATION) {
      onComplete();
    } else {
      raf = requestAnimationFrame(tick);
    }
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  sprites.decode().then(() => {
    if (disposed) return;
    resize();
    previous = performance.now();
    raf = requestAnimationFrame(tick);
  }).catch(() => {
    if (!disposed) onComplete();
  });

  return () => {
    disposed = true;
    observer.disconnect();
    cancelAnimationFrame(raf);
  };
}
