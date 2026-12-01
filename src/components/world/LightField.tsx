import { useEffect, useRef } from "react";

const JOINTS = [0.25, 0.5, 0.75, 1];
const ORIGIN = { x: 0, y: 0 };

function buildStrands(width: number, height: number) {
  const count = width < 550 ? 220 : 432;
  const spread = Math.min(width * 0.46, height * 1.58);

  return Array.from({ length: count }, (_, index) => {
    const seed = ((index * 137) % 457) / 457;
    const jitter = ((index * 109) % 211) / 211 - 0.5;
    const angle = Math.PI * (0.012 + 0.976 * index / (count - 1) + jitter * 0.016);
    const layer = index % 9;
    const foreground = layer === 0;
    const reach = foreground ? 0.58 + seed * 0.48 : 0.11 + seed * 0.89;
    const lift = Math.sin(angle);
    const x = Math.cos(angle) * reach * spread;
    const y = -lift * reach * height * 0.89 * (0.88 + 0.12 * Math.cos(index * 2.4));
    const length = Math.hypot(x, y);
    const hue = 252 + 81 * lift ** 1.35 + 14 * jitter;

    return {
      x, y, length, layer,
      forward: foreground ? 0.11 + seed * 0.25 : 0,
      normalX: -y / length,
      normalY: x / length,
      sway: (foreground ? 8 : 3) + 5 * seed,
      phase: index * 0.54,
      stiffness: 149 + seed * 100,
      damping: 11 + seed * 4,
      weight: 0.4 + seed * 0.63 + (foreground ? 0.5 : 0),
      radius: 0.46 + seed * 1.55 + (foreground ? 1.1 : 0),
      stroke: `hsla(${hue}, 83%, ${55 + seed * 16}%, ${0.16 + seed * 0.39})`,
      litStroke: `hsla(${hue}, 96%, 78%, 0.9)`,
      dot: `hsla(${hue}, 90%, ${68 + seed * 15}%, ${0.44 + seed * 0.47})`,
      bloom: `hsla(${hue}, 92%, 76%, 0.25)`,
      joints: JOINTS.map(along => ({ along, displacement: 0, velocity: 0, x: 0, y: 0 })),
    };
  }).sort((a, b) => Number(Boolean(a.forward)) - Number(Boolean(b.forward)));
}

function paintCurve(
  ctx: CanvasRenderingContext2D,
  joints: ReturnType<typeof buildStrands>[number]["joints"],
) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (let i = 0; i < joints.length; i++) {
    const before = joints[i - 2] ?? ORIGIN;
    const from = joints[i - 1] ?? ORIGIN;
    const to = joints[i];
    const after = joints[i + 1] ?? to;
    ctx.bezierCurveTo(
      from.x + (to.x - before.x) / 6,
      from.y + (to.y - before.y) / 6,
      to.x - (after.x - from.x) / 6,
      to.y - (after.y - from.y) / 6,
      to.x, to.y,
    );
  }
  ctx.stroke();
}

export default function LightField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    const surface = canvas?.parentElement;
    if (!canvas || !ctx || !surface) return;

    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let strands: ReturnType<typeof buildStrands> = [];
    let pointer: { x: number; y: number } | null = null;
    let width = 0;
    let height = 0;
    let ratio = 1;
    let previous = 0;
    let frame = 0;
    let visible = false;

    function draw(delta: number, time: number) {
      if (!ctx || !canvas || !width || !height) return;
      const originX = width * 0.5;
      const originY = height * 0.985;
      const radius = Math.min(164, Math.max(76, width * 0.115));
      const bounds = pointer && canvas.getBoundingClientRect();
      const mouseX = pointer && bounds ? pointer.x - bounds.left - originX : Infinity;
      const mouseY = pointer && bounds ? pointer.y - bounds.top - originY : Infinity;
      const hovering = mouseX > -originX && mouseX < width - originX
        && mouseY > -originY - 38 && mouseY < height - originY;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.translate(originX, originY);

      for (const strand of strands) {
        const wave = Math.sin(time * 0.76 + strand.phase);
        const depth = strand.forward * (0.76 + 0.24 * wave);
        const projection = 1 + depth;
        let proximity = 0;
        let along = 0;
        let force = 0;
        if (hovering) {
          const length = strand.length * projection;
          along = (mouseX * strand.x + mouseY * strand.y) / (length * strand.length);
          const signed = mouseX * strand.normalX + mouseY * strand.normalY;
          const pastEnd = (along - Math.min(1, Math.max(0, along))) * length;
          const range = radius * (1 + depth * 0.55);
          proximity = Math.max(0, 1 - Math.hypot(signed, pastEnd) / range);
          const side = Math.tanh(signed / 8 + (strand.layer - 4) * 0.13);
          force = -side * proximity ** 1.15 * radius * (0.91 + depth);
        }

        for (const joint of strand.joints) {
          if (motion.matches) {
            joint.displacement = 0;
            joint.velocity = 0;
          } else {
            const contact = Math.max(0.18, Math.min(1, along));
            const distance = (joint.along - contact) * strand.length / radius;
            const transferred = Math.exp(-0.27 * distance * distance);
            const idle = Math.sin(time * 1.34 + strand.phase - joint.along * 2.9) * strand.sway;
            const target = (idle + force * (0.22 + 0.78 * transferred)) * joint.along ** 1.18;
            joint.velocity += (target - joint.displacement) * strand.stiffness * delta;
            joint.velocity *= Math.exp(-strand.damping * delta);
            joint.displacement += joint.velocity * delta;
          }
          const localDepth = 1 + depth * (joint.along * 0.7 + 0.3);
          joint.x = strand.x * joint.along * localDepth + strand.normalX * joint.displacement;
          joint.y = strand.y * joint.along * localDepth + strand.normalY * joint.displacement;
        }

        const tip = strand.joints[strand.joints.length - 1];
        ctx.strokeStyle = proximity > 0.65 ? strand.litStroke : strand.stroke;
        ctx.lineWidth = (strand.weight + proximity * 0.45) * (1 + depth * 1.9);
        paintCurve(ctx, strand.joints);

        const tipRadius = strand.radius * (1 + depth * 2.5) + proximity * 0.65;
        if (strand.forward) {
          ctx.fillStyle = strand.bloom;
          ctx.beginPath();
          ctx.arc(tip.x, tip.y, tipRadius * 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = proximity > 0.65 ? strand.litStroke : strand.dot;
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, tipRadius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function tick(now: number) {
      draw(previous ? Math.min(0.025, (now - previous) / 1000) : 0, now / 1000);
      previous = now;
      frame = requestAnimationFrame(tick);
    }

    function update() {
      cancelAnimationFrame(frame);
      previous = 0;
      if (visible && !document.hidden && !motion.matches) {
        frame = requestAnimationFrame(tick);
      } else {
        pointer = null;
        draw(0, 0);
      }
    }

    function resize() {
      if (!canvas) return;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      ratio = Math.min(devicePixelRatio || 1, 1.65);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      strands = width && height ? buildStrands(width, height) : [];
      draw(0, 0);
    }

    function onMove(event: PointerEvent) {
      if (!motion.matches && event.pointerType !== "touch") {
        pointer = { x: event.clientX, y: event.clientY };
      }
    }

    function onLeave() {
      pointer = null;
    }

    resize();
    const sizeObserver = new ResizeObserver(resize);
    sizeObserver.observe(canvas);
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    visibilityObserver.observe(canvas);
    surface.addEventListener("pointermove", onMove);
    surface.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", update);
    motion.addEventListener("change", update);

    return () => {
      cancelAnimationFrame(frame);
      sizeObserver.disconnect();
      visibilityObserver.disconnect();
      surface.removeEventListener("pointermove", onMove);
      surface.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", update);
      motion.removeEventListener("change", update);
    };
  }, []);

  return <canvas className="light-field" ref={ref} aria-hidden="true" />;
}
