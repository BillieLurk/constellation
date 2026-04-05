import type p5 from "p5";

export class Particle {
    x: number;
    y: number;
    originX: number;
    originY: number;
    vx: number;
    vy: number;
    size: number;

    constructor(x: number, y: number, size: number = 4) {
        this.x = x;
        this.y = y;
        this.originX = x;
        this.originY = y;
        this.vx = 0;
        this.vy = 0;
        this.size = size;
    }

    update(pointerX: number, pointerY: number, fleeRadius: number, fleeStrength: number, returnStrength: number, friction: number) {
        // Flee from pointer
        const dx = this.x - pointerX;
        const dy = this.y - pointerY;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < fleeRadius && dist > 0) {
            const force = fleeStrength / dist;
            this.vx += (dx / dist) * force;
            this.vy += (dy / dist) * force;
        }

        // Seek original position
        const ox = this.originX - this.x;
        const oy = this.originY - this.y;
        this.vx += ox * returnStrength;
        this.vy += oy * returnStrength;

        // Apply friction
        this.vx *= friction;
        this.vy *= friction;

        this.x += this.vx;
        this.y += this.vy;
    }

    draw(p: p5) {
        p.fill(255);
        p.noStroke();
        p.ellipse(this.x, this.y, this.size);
    }
}

/**
 * Loads an SVG, samples points evenly along all path edges,
 * and returns Particle instances at those positions.
 */
export async function createParticlesFromSVG(
    svgUrl: string,
    spacing: number = 10,
    canvasWidth: number = 800,
    canvasHeight: number = 800
): Promise<Particle[]> {
    const response = await fetch(svgUrl);
    const svgText = await response.text();

    const parser = new DOMParser();
    const doc = parser.parseFromString(svgText, "image/svg+xml");
    const svgEl = doc.querySelector("svg")!;

    // Get the SVG's viewBox to compute scale
    const viewBox = svgEl.getAttribute("viewBox")!.split(" ").map(Number);
    const [vbX, vbY, vbW, vbH] = viewBox;

    const scaleX = canvasWidth / vbW;
    const scaleY = canvasHeight / vbH;

    // The SVG has a <g> with transform="translate(0,320) scale(0.1,-0.1)"
    // which flips Y and scales the path coords. We need to account for that.
    const gEl = doc.querySelector("g");
    let gTranslateX = 0,
        gTranslateY = 0,
        gScaleX = 1,
        gScaleY = 1;

    if (gEl) {
        const transform = gEl.getAttribute("transform") || "";
        const translateMatch = transform.match(
            /translate\(([-\d.]+)[,\s]+([-\d.]+)\)/
        );
        const scaleMatch = transform.match(
            /scale\(([-\d.]+)[,\s]+([-\d.]+)\)/
        );
        if (translateMatch) {
            gTranslateX = parseFloat(translateMatch[1]);
            gTranslateY = parseFloat(translateMatch[2]);
        }
        if (scaleMatch) {
            gScaleX = parseFloat(scaleMatch[1]);
            gScaleY = parseFloat(scaleMatch[2]);
        }
    }

    const paths = doc.querySelectorAll("path");
    const particles: Particle[] = [];

    // We need a temporary in-DOM SVG to use getPointAtLength
    const tempSvg = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "svg"
    );
    tempSvg.style.position = "absolute";
    tempSvg.style.visibility = "hidden";
    document.body.appendChild(tempSvg);

    paths.forEach((path) => {
        const tempPath = document.createElementNS(
            "http://www.w3.org/2000/svg",
            "path"
        );
        tempPath.setAttribute("d", path.getAttribute("d")!);
        tempSvg.appendChild(tempPath);

        const totalLength = tempPath.getTotalLength();
        const numPoints = Math.max(1, Math.floor(totalLength / spacing));

        for (let i = 0; i <= numPoints; i++) {
            const point = tempPath.getPointAtLength(
                (i / numPoints) * totalLength
            );

            // Apply the <g> transform: scale then translate
            let px = point.x * gScaleX + gTranslateX;
            let py = point.y * gScaleY + gTranslateY;

            // Map from viewBox coords to canvas coords
            px = (px - vbX) * scaleX;
            py = (py - vbY) * scaleY;

            particles.push(new Particle(px, py));
        }

        tempSvg.removeChild(tempPath);
    });

    document.body.removeChild(tempSvg);
    return particles;
}
