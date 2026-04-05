<script lang="ts">
  import P5 from './lib/P5.svelte';
  import type p5 from 'p5';

  const sketch = (p: p5) => {
    p.setup = () => {
      p.createCanvas(400, 400);
    };

    p.draw = () => {
      p.background(30);
      p.fill(255);
      p.noStroke();
      p.ellipse(p.mouseX, p.mouseY, 50);
    };
  };
</script>

<main class="min-h-screen bg-neutral-900 flex flex-col items-center justify-center gap-6">
  <h1 class="text-3xl font-bold text-white">p5.js + Svelte + Tailwind</h1>
  <P5 {sketch} />
  <p class="text-neutral-400">Move your mouse over the canvas</p>
</main>
