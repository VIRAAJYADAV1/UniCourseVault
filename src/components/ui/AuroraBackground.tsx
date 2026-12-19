"use client";

import { useEffect, useRef } from "react";

const VERTEX_SHADER = `
  attribute vec2 aPosition;
  void main() {
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;

  uniform vec2 uResolution;
  uniform float uTime;
  uniform float uDark;
  uniform vec2 uPointer;
  uniform vec4 uRipples[6];

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float waterHeight(vec2 p, float t) {
    float h = 0.0;

    // Multi-directional natural water wave trains
    h += sin(dot(p, vec2(0.82, 0.57)) * 7.5 + t * 1.15) * 0.28;
    h += sin(dot(p, vec2(-0.64, 0.77)) * 9.8 - t * 0.95) * 0.22;
    h += sin(dot(p, vec2(0.32, -0.94)) * 13.5 + t * 1.35) * 0.14;
    h += cos(dot(p, vec2(-0.91, -0.41)) * 17.2 - t * 1.55) * 0.09;

    // Fine organic surface micro-ripples
    vec2 warp = vec2(
      noise(p * 3.2 + vec2(t * 0.22, -t * 0.18)),
      noise(p * 3.2 + vec2(-t * 0.19, t * 0.24) + 5.2)
    );
    h += (noise(p * 5.8 + warp * 1.1 + t * 0.28) - 0.5) * 0.34;
    h += (noise(p * 11.4 - warp * 0.8 - t * 0.36) - 0.5) * 0.16;

    // Gentle pointer wake distortion
    float pDist = length(p - uPointer);
    h += sin(pDist * 20.0 - t * 2.6) * exp(-pDist * 6.5) * 0.08;

    // Real expanding drop ripples from mouse clicks
    for (int i = 0; i < 6; i++) {
      if (uRipples[i].w > 0.5) {
        float age = t - uRipples[i].z;
        if (age >= 0.0 && age < 3.6) {
          float dist = length(p - uRipples[i].xy);
          float waveFront = age * 0.58;
          float envelope = exp(-abs(dist - waveFront) * 11.5) * exp(-age * 1.15);
          h += sin((dist - waveFront) * 42.0) * envelope * 0.42;
        }
      }
    }

    return h;
  }

  float causticPattern(vec2 p, float t) {
    vec2 uv = p * 3.6;
    float c = 0.0;
    for (int i = 0; i < 3; i++) {
      float fi = float(i) + 1.0;
      vec2 q = uv * (0.85 + fi * 0.32);
      q.x += sin(q.y * 1.4 + t * (0.45 + fi * 0.12)) * 0.55;
      q.y += cos(q.x * 1.3 - t * (0.38 + fi * 0.14)) * 0.55;
      float v = abs(sin(q.x + sin(q.y + t * 0.35)) + cos(q.y + cos(q.x - t * 0.3)));
      c += pow(clamp(1.0 - v * 0.58, 0.0, 1.0), 4.5);
    }
    return clamp(c * 0.48, 0.0, 1.0);
  }

  void main() {
    float minDim = min(uResolution.x, uResolution.y);
    vec2 p = (gl_FragCoord.xy - 0.5 * uResolution.xy) / minDim;
    vec2 screenUv = gl_FragCoord.xy / uResolution.xy;

    float eps = 0.0045;
    float hL = waterHeight(p - vec2(eps, 0.0), uTime);
    float hR = waterHeight(p + vec2(eps, 0.0), uTime);
    float hD = waterHeight(p - vec2(0.0, eps), uTime);
    float hU = waterHeight(p + vec2(0.0, eps), uTime);

    vec3 normal = normalize(vec3((hL - hR) * 1.45, (hD - hU) * 1.45, 0.16));

    // Refracted caustic light net on the shallow clear bed
    vec2 refractedP = p + normal.xy * 0.14;
    float caustics = causticPattern(refractedP, uTime);

    // Specular sunlight / moonlight glints on crests
    vec3 lightDir = normalize(vec3(0.32, 0.55, 0.85));
    vec3 viewDir = vec3(0.0, 0.0, 1.0);
    vec3 halfVec = normalize(lightDir + viewDir);
    float spec = pow(max(dot(normal, halfVec), 0.0), 48.0);
    float softSheen = pow(max(dot(normal, normalize(vec3(-0.35, 0.4, 0.85))), 0.0), 10.0);

    // Subtle fresnel / depth tint from top to bottom
    float depthMix = clamp(1.0 - screenUv.y * 0.85, 0.0, 1.0);
    float diffuse = clamp(dot(normal, lightDir), 0.0, 1.0);
    float waveContrast = clamp(0.5 + (hR - hL) * 4.5 + (hU - hD) * 4.5, 0.0, 1.0);

    // Light mode: crisp daylight azure-aqua water with visible cerulean wave troughs & bright caustics
    vec3 lightTrough = vec3(0.58, 0.80, 0.96);
    vec3 lightMid = vec3(0.76, 0.90, 0.99);
    vec3 lightCrest = vec3(0.95, 0.99, 1.00);
    vec3 lightBase = mix(lightTrough, lightMid, diffuse * 0.72 + depthMix * 0.28);
    lightBase = mix(lightBase, lightCrest, smoothstep(0.52, 0.95, waveContrast) * 0.55);
    vec3 lightColor = lightBase
      + vec3(0.20, 0.24, 0.26) * pow(caustics, 1.35) * 0.65
      - vec3(0.18, 0.10, 0.02) * (1.0 - caustics) * (1.0 - diffuse) * 0.42
      + vec3(1.0, 0.99, 0.94) * spec * 0.85;
    lightColor = clamp(lightColor, 0.0, 1.0);

    // Dark mode: deep clear sapphire water with cyan-gold reflections
    vec3 darkShallow = vec3(0.03, 0.09, 0.19);
    vec3 darkDeep = vec3(0.05, 0.17, 0.34);
    vec3 darkBase = mix(darkShallow, darkDeep, depthMix * 0.78 + softSheen * 0.22);
    vec3 darkColor = darkBase
      + vec3(0.10, 0.48, 0.76) * caustics * 0.42
      + vec3(0.82, 0.76, 0.52) * spec * 0.65;

    vec3 finalColor = mix(lightColor, darkColor, uDark);
    float alpha = mix(0.84, 0.86, uDark);

    gl_FragColor = vec4(finalColor, alpha);
  }
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * Full-viewport real-time WebGL water surface with refractive caustics,
 * normal-mapped wave glints, gentle pointer wake, and click-drop ripples.
 */
export function AuroraBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: false,
      powerPreference: "low-power",
    });

    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPos = gl.getAttribLocation(program, "aPosition");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uResolution = gl.getUniformLocation(program, "uResolution");
    const uTime = gl.getUniformLocation(program, "uTime");
    const uDark = gl.getUniformLocation(program, "uDark");
    const uPointer = gl.getUniformLocation(program, "uPointer");
    const uRipples = gl.getUniformLocation(program, "uRipples");

    let width = window.innerWidth;
    let height = window.innerHeight;
    // Render at ~0.65 resolution so pixel waves look ultra-silky and stay fast on all GPUs
    const scale = 0.65;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const rw = Math.max(1, Math.floor(width * scale));
      const rh = Math.max(1, Math.floor(height * scale));
      canvas.width = rw;
      canvas.height = rh;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      gl.viewport(0, 0, rw, rh);
    };
    resize();

    const toAspectCoord = (clientX: number, clientY: number): [number, number] => {
      const minDim = Math.min(width, height) || 1;
      const x = (clientX - 0.5 * width) / minDim;
      const y = (height - clientY - 0.5 * height) / minDim;
      return [x, y];
    };

    let targetPointer: [number, number] = [10, 10];
    const currentPointer: [number, number] = [10, 10];

    const rippleData = new Float32Array(6 * 4);
    let rippleIndex = 0;

    const startTime = performance.now();

    const onPointerMove = (e: PointerEvent) => {
      targetPointer = toAspectCoord(e.clientX, e.clientY);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      const [rx, ry] = toAspectCoord(e.clientX, e.clientY);
      const t = (performance.now() - startTime) * 0.001;
      const base = rippleIndex * 4;
      rippleData[base] = rx;
      rippleData[base + 1] = ry;
      rippleData[base + 2] = t;
      rippleData[base + 3] = 1.0;
      rippleIndex = (rippleIndex + 1) % 6;
    };

    let darkFactor = document.documentElement.classList.contains("dark") ? 1 : 0;
    let rafId = 0;

    const render = (now: number) => {
      const t = reducedMotion ? 0 : (now - startTime) * 0.001;
      const targetDark = document.documentElement.classList.contains("dark") ? 1 : 0;
      darkFactor += (targetDark - darkFactor) * 0.1;

      currentPointer[0] += (targetPointer[0] - currentPointer[0]) * 0.08;
      currentPointer[1] += (targetPointer[1] - currentPointer[1]) * 0.08;

      gl.uniform2f(uResolution, canvas.width, canvas.height);
      gl.uniform1f(uTime, t);
      gl.uniform1f(uDark, darkFactor);
      gl.uniform2f(uPointer, currentPointer[0], currentPointer[1]);
      gl.uniform4fv(uRipples, rippleData);

      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
