"use client";

import { useEffect, useRef } from "react";

const VERTEX_SHADER = `
  attribute vec2 aPosition;
  void main() {
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`;

/**
 * Fast analytical-derivative WebGL water shader (10x lighter on mobile GPUs).
 */
const FRAGMENT_SHADER = `
  precision mediump float;

  uniform vec2 uResolution;
  uniform float uTime;
  uniform vec2 uPointer;
  uniform vec4 uRipples[6];

  void main() {
    float minDim = min(uResolution.x, uResolution.y);
    vec2 p = (gl_FragCoord.xy - 0.5 * uResolution.xy) / minDim;
    vec2 screenUv = gl_FragCoord.xy / uResolution.xy;

    // Analytical wave slopes (single pass, no 4x finite-difference sampling)
    vec2 grad = vec2(0.0);

    vec2 d1 = vec2(0.82, 0.57);
    float c1 = cos(dot(p, d1) * 7.5 + uTime * 1.65) * 0.28 * 7.5;
    grad += d1 * c1;

    vec2 d2 = vec2(-0.64, 0.77);
    float c2 = cos(dot(p, d2) * 9.8 - uTime * 1.35) * 0.22 * 9.8;
    grad += d2 * c2;

    vec2 d3 = vec2(0.32, -0.94);
    float c3 = cos(dot(p, d3) * 13.5 + uTime * 1.95) * 0.14 * 13.5;
    grad += d3 * c3;

    vec2 d4 = vec2(-0.91, -0.41);
    float c4 = cos(dot(p, d4) * 17.0 - uTime * 2.15) * 0.09 * 17.0;
    grad += d4 * c4;

    // Fast pointer wake
    vec2 pDelta = p - uPointer;
    float pDist = length(pDelta) + 0.0001;
    if (pDist < 0.45) {
      float pEnv = exp(-pDist * 7.5);
      float pSlope = cos(pDist * 22.0 - uTime * 3.8) * pEnv * 1.8;
      grad += (pDelta / pDist) * pSlope;
    }

    // Fast, snappy expanding drop ripples on tap / click
    for (int i = 0; i < 6; i++) {
      if (uRipples[i].w > 0.5) {
        float age = uTime - uRipples[i].z;
        if (age >= 0.0 && age < 2.2) {
          vec2 rDelta = p - uRipples[i].xy;
          float dist = length(rDelta) + 0.0001;
          float waveFront = age * 0.92;
          float env = exp(-abs(dist - waveFront) * 13.0) * exp(-age * 1.55);
          float rSlope = cos((dist - waveFront) * 44.0) * env * 12.0;
          grad += (rDelta / dist) * rSlope;
        }
      }
    }

    vec3 normal = normalize(vec3(-grad.x * 0.11, -grad.y * 0.11, 1.0));

    // Fast 2-octave refracted caustic light net
    vec2 uv = (p + normal.xy * 0.14) * 3.6;
    vec2 q1 = uv + vec2(sin(uv.y * 1.4 + uTime * 0.65), cos(uv.x * 1.3 - uTime * 0.55)) * 0.55;
    float v1 = abs(sin(q1.x + sin(q1.y + uTime * 0.45)) + cos(q1.y + cos(q1.x - uTime * 0.4)));
    vec2 q2 = uv * 1.38 + vec2(sin(uv.y * 1.6 - uTime * 0.52), cos(uv.x * 1.5 + uTime * 0.62)) * 0.5;
    float v2 = abs(sin(q2.x + cos(q2.y - uTime * 0.5)) + cos(q2.y + sin(q2.x + uTime * 0.42)));
    float caustics = clamp((pow(clamp(1.0 - v1 * 0.58, 0.0, 1.0), 4.0) + pow(clamp(1.0 - v2 * 0.58, 0.0, 1.0), 4.0)) * 0.48, 0.0, 1.0);

    vec3 lightDir = normalize(vec3(0.32, 0.55, 0.85));
    vec3 halfVec = normalize(lightDir + vec3(0.0, 0.0, 1.0));
    float spec = pow(max(dot(normal, halfVec), 0.0), 44.0);
    float softSheen = pow(max(dot(normal, normalize(vec3(-0.35, 0.4, 0.85))), 0.0), 8.0);

    float depthMix = clamp(1.0 - screenUv.y * 0.85, 0.0, 1.0);
    vec3 darkShallow = vec3(0.02, 0.06, 0.15);
    vec3 darkDeep = vec3(0.04, 0.13, 0.27);
    vec3 darkBase = mix(darkShallow, darkDeep, depthMix * 0.78 + softSheen * 0.22);
    vec3 darkColor = darkBase
      + vec3(0.10, 0.45, 0.72) * caustics * 0.36
      + vec3(0.84, 0.78, 0.54) * spec * 0.62;

    gl_FragColor = vec4(darkColor, 0.90);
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
 * Full-viewport real-time WebGL water surface optimized for 60fps desktop & lag-free mobile.
 */
export function AuroraBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobile =
      window.innerWidth < 768 || window.matchMedia("(pointer: coarse)").matches;

    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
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
    const uPointer = gl.getUniformLocation(program, "uPointer");
    const uRipples = gl.getUniformLocation(program, "uRipples");

    let width = window.innerWidth;
    let height = window.innerHeight;
    const scale = isMobile ? 0.28 : 0.48;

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
      if (e.pointerType === "touch") return;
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

    let rafId = 0;
    let lastDraw = 0;
    const minFrameMs = isMobile ? 32 : 16;

    const render = (now: number) => {
      if (document.hidden) {
        rafId = window.requestAnimationFrame(render);
        return;
      }
      if (!reducedMotion && now - lastDraw < minFrameMs) {
        rafId = window.requestAnimationFrame(render);
        return;
      }
      lastDraw = now;

      const t = reducedMotion ? 0 : (now - startTime) * 0.001;

      currentPointer[0] += (targetPointer[0] - currentPointer[0]) * 0.14;
      currentPointer[1] += (targetPointer[1] - currentPointer[1]) * 0.14;

      gl.uniform2f(uResolution, canvas.width, canvas.height);
      gl.uniform1f(uTime, t);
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
