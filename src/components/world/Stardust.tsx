import { useEffect, useRef } from "react";

type Dust = {
  x: number; y: number; vx: number; vy: number;
  age: number; life: number; size: number; hue: number; phase: number;
};

export default function Stardust() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const panel = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !panel || !ctx) return;

    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const dust: Dust[] = [];
    let position: { x: number; y: number } | null = null;
    let lastEmission = 0;
    let frame = 0;
    let lastFrame = 0;
    let width = 0;
    let height = 0;

    function emit(x: number, y: number, count: number) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 32 + Math.random() * 151;
        const spread = 10 + Math.random() * 27;
        dust.push({
          x: x + Math.cos(angle) * spread,
          y: y + Math.sin(angle) * spread,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 18,
          age: 0,
          life: 0.62 + Math.random() * 0.88,
          size: 0.48 + Math.random() ** 2 * 1.85,
          hue: [39, 182, 263, 309][Math.floor(Math.random() * 4)],
          phase: Math.random() * Math.PI * 2,
        });
      }
      if (dust.length > 165) dust.splice(0, dust.length - 165);
    }

    function tick(now: number) {
      if (!ctx) return;
      const delta = lastFrame ? Math.min(0.05, (now - lastFrame) / 1000) : 0;
      lastFrame = now;
      ctx.clearRect(0, 0, width, height);

      if (position && now - lastEmission > 72) {
        emit(position.x, position.y, 5);
        lastEmission = now;
      }

      for (let i = dust.length - 1; i >= 0; i--) {
        const particle = dust[i];
        particle.age += delta;
        if (particle.age >= particle.life) {
          dust.splice(i, 1);
          continue;
        }
        const friction = Math.exp(-1.25 * delta);
        particle.vx *= friction;
        particle.vy = particle.vy * friction + 29 * delta;
        particle.x += particle.vx * delta;
        particle.y += particle.vy * delta;
        const fade = Math.min(1, particle.age * 16) * (1 - particle.age / particle.life);
        const twinkle = 0.42 + 0.58 * Math.sin(particle.phase + particle.age * 13) ** 2;
        const alpha = fade * twinkle;
        const radius = particle.size * (0.7 + twinkle * 0.48);
        ctx.fillStyle = `hsla(${particle.hue}, 96%, 73%, ${alpha * 0.28})`;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, radius * 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `hsla(${particle.hue}, 100%, 92%, ${alpha})`;
        ctx.beginPath();
        if (particle.size > 1.63) {
          const x = particle.x;
          const y = particle.y;
          ctx.moveTo(x, y - radius * 2.2);
          ctx.lineTo(x + radius * 0.46, y - radius * 0.42);
          ctx.lineTo(x + radius * 1.45, y);
          ctx.lineTo(x + radius * 0.46, y + radius * 0.42);
          ctx.lineTo(x, y + radius * 2.2);
          ctx.lineTo(x - radius * 0.46, y + radius * 0.42);
          ctx.lineTo(x - radius * 1.45, y);
          ctx.lineTo(x - radius * 0.46, y - radius * 0.42);
          ctx.closePath();
        } else {
          ctx.arc(particle.x, particle.y, radius, 0, Math.PI * 2);
        }
        ctx.fill();
      }

      frame = position || dust.length ? requestAnimationFrame(tick) : 0;
      if (!frame) lastFrame = 0;
    }

    function resize() {
      if (!canvas || !ctx) return;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const ratio = Math.min(devicePixelRatio || 1, 1.75);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    function move(event: PointerEvent) {
      if (!canvas || !panel || event.pointerType === "touch" || reduced.matches) return;
      const bounds = canvas.getBoundingClientRect();
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;
      panel.style.setProperty("--glitter-x", `${x}px`);
      panel.style.setProperty("--glitter-y", `${y}px`);
      const now = performance.now();
      if (!position || now - lastEmission > 20) {
        const distance = position ? Math.hypot(x - position.x, y - position.y) : 38;
        emit(x, y, Math.min(26, Math.round(7 + distance * 0.46)));
        lastEmission = now;
      }
      position = { x, y };
      if (!frame) frame = requestAnimationFrame(tick);
    }

    function leave() {
      position = null;
    }

    function stop() {
      leave();
      cancelAnimationFrame(frame);
      frame = 0;
      lastFrame = 0;
      dust.length = 0;
      ctx?.clearRect(0, 0, width, height);
    }

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    panel.addEventListener("pointermove", move);
    panel.addEventListener("pointerleave", leave);
    reduced.addEventListener("change", stop);
    window.addEventListener("blur", stop);

    return () => {
      stop();
      observer.disconnect();
      panel.removeEventListener("pointermove", move);
      panel.removeEventListener("pointerleave", leave);
      reduced.removeEventListener("change", stop);
      window.removeEventListener("blur", stop);
    };
  }, []);

  return <canvas ref={ref} className="section-stardust" aria-hidden="true" />;
}
