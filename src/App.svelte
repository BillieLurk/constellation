<script lang="ts">
    import P5 from "./lib/P5.svelte";
    import type p5 from "p5";
    import { Particle, createParticlesFromSVG } from "./lib/Particle";

    let particles: Particle[] = [];
    const PARTICLE_SPACING = 50; // higher = fewer particles, more spaced out
    const CONNECTION_DISTANCE = 50; // max distance to draw a line between particles
    const FLEE_RADIUS = 150; // how close the mouse needs to be to push particles
    const FLEE_STRENGTH = 50; // how hard particles flee (inversely scaled by distance)
    const RETURN_STRENGTH = 0.02; // how strongly particles seek their origin
    const FRICTION = 0.9; // velocity damping (0-1, lower = more damping)

    const BASE_SIZE = 800;
    let canvasSize = BASE_SIZE;
    let scale = 1;
    let pointerX = -9999;
    let pointerY = -9999;

    function initParticles() {
        createParticlesFromSVG("/spice.svg", PARTICLE_SPACING, BASE_SIZE, BASE_SIZE).then(
            (p) => {
                particles = p;
            },
        );
    }
    initParticles();

    const sketch = (p: p5) => {
        p.setup = () => {
            canvasSize = Math.min(p.windowWidth, p.windowHeight, BASE_SIZE);
            scale = canvasSize / BASE_SIZE;
            p.createCanvas(canvasSize, canvasSize);

            const canvas = document.querySelector('canvas')!;
            const handleTouch = (e: TouchEvent) => {
                e.preventDefault();
                const rect = canvas.getBoundingClientRect();
                const touch = e.touches[0];
                pointerX = (touch.clientX - rect.left) / scale;
                pointerY = (touch.clientY - rect.top) / scale;
            };
            canvas.addEventListener('touchstart', handleTouch, { passive: false });
            canvas.addEventListener('touchmove', handleTouch, { passive: false });
            canvas.addEventListener('touchend', () => {
                pointerX = -9999;
                pointerY = -9999;
            });
        };

        p.windowResized = () => {
            canvasSize = Math.min(p.windowWidth, p.windowHeight, BASE_SIZE);
            scale = canvasSize / BASE_SIZE;
            p.resizeCanvas(canvasSize, canvasSize);
        };

        p.draw = () => {
            p.background(30);
            p.scale(scale);

            // Update pointer from mouse when not touching
            if (p.touches.length === 0) {
                pointerX = p.mouseX / scale;
                pointerY = p.mouseY / scale;
            }

            // Draw connections between nearby particles
            p.stroke(255, 100);
            p.strokeWeight(1);
            for (let i = 0; i < particles.length; i++) {
                for (let j = i + 1; j < particles.length; j++) {
                    const a = particles[i];
                    const b = particles[j];
                    const d = p.dist(a.x, a.y, b.x, b.y);
                    if (d < CONNECTION_DISTANCE) {
                        const alpha = p.map(d, 0, CONNECTION_DISTANCE, 200, 0);
                        p.stroke(255, 0, 0, alpha);
                        p.line(a.x, a.y, b.x, b.y);
                    }
                }
            }

            for (const particle of particles) {
                particle.update(
                    pointerX,
                    pointerY,
                    FLEE_RADIUS,
                    FLEE_STRENGTH,
                    RETURN_STRENGTH,
                    FRICTION,
                );
                // particle.draw(p);
            }
        };
    };
</script>

<main
    class="min-h-screen bg-neutral-900 flex flex-col items-center justify-center gap-6"
>
    <P5 {sketch} />
</main>
