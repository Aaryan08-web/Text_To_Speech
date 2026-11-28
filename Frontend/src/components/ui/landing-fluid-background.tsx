"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Renderer,
  Program,
  Mesh,
  Triangle,
  Vec3,
  type OGLRenderingContext,
} from "ogl";
import { cn } from "@/lib/utils";
import { Hero as StaticTailwindFallback } from "@/components/ui/tailwind-css-background-snippet";

export interface LandingFluidBackgroundProps {
  className?: string;
  hue?: number;
}

const VERT_SHADER = /* glsl */ `
  precision highp float;
  attribute vec2 position;
  attribute vec2 uv;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

// Autonomous floating fluid-wave shader built on the voice-powered-orb.tsx OGL/GLSL foundation
const FRAG_SHADER = /* glsl */ `
  precision highp float;

  uniform float iTime;
  uniform vec3 iResolution;
  uniform float hue;
  varying vec2 vUv;

  vec3 rgb2yiq(vec3 c) {
    float y = dot(c, vec3(0.299, 0.587, 0.114));
    float i = dot(c, vec3(0.596, -0.274, -0.322));
    float q = dot(c, vec3(0.211, -0.523, 0.312));
    return vec3(y, i, q);
  }

  vec3 yiq2rgb(vec3 c) {
    float r = c.x + 0.956 * c.y + 0.621 * c.z;
    float g = c.x - 0.272 * c.y - 0.647 * c.z;
    float b = c.x - 1.106 * c.y + 1.703 * c.z;
    return vec3(r, g, b);
  }

  vec3 adjustHue(vec3 color, float hueDeg) {
    float hueRad = hueDeg * 3.14159265 / 180.0;
    vec3 yiq = rgb2yiq(color);
    float cosA = cos(hueRad);
    float sinA = sin(hueRad);
    float i = yiq.y * cosA - yiq.z * sinA;
    float q = yiq.y * sinA + yiq.z * cosA;
    yiq.y = i;
    yiq.z = q;
    return yiq2rgb(yiq);
  }

  vec3 hash33(vec3 p3) {
    p3 = fract(p3 * vec3(0.1031, 0.11369, 0.13787));
    p3 += dot(p3, p3.yxz + 19.19);
    return -1.0 + 2.0 * fract(vec3(
      p3.x + p3.y,
      p3.x + p3.z,
      p3.y + p3.z
    ) * p3.zyx);
  }

  float snoise3(vec3 p) {
    const float K1 = 0.333333333;
    const float K2 = 0.166666667;
    vec3 i = floor(p + (p.x + p.y + p.z) * K1);
    vec3 d0 = p - (i - (i.x + i.y + i.z) * K2);
    vec3 e = step(vec3(0.0), d0 - d0.yzx);
    vec3 i1 = e * (1.0 - e.zxy);
    vec3 i2 = 1.0 - e.zxy * (1.0 - e);
    vec3 d1 = d0 - (i1 - K2);
    vec3 d2 = d0 - (i2 - K1);
    vec3 d3 = d0 - 0.5;
    vec4 h = max(0.6 - vec4(
      dot(d0, d0),
      dot(d1, d1),
      dot(d2, d2),
      dot(d3, d3)
    ), 0.0);
    vec4 n = h * h * h * h * vec4(
      dot(d0, hash33(i)),
      dot(d1, hash33(i + i1)),
      dot(d2, hash33(i + i2)),
      dot(d3, hash33(i + 1.0))
    );
    return dot(vec4(31.316), n);
  }

  // Palette tokens
  const vec3 colObsidian   = vec3(0.03137, 0.02745, 0.05098); // #08070D
  const vec3 colDeepPurple = vec3(0.06275, 0.05098, 0.09412); // #100D18
  const vec3 colViolet     = vec3(0.54510, 0.36078, 0.96471); // #8B5CF6
  const vec3 colSecondary  = vec3(0.65490, 0.54510, 0.98039); // #A78BFA
  const vec3 colLavender   = vec3(0.76863, 0.70980, 0.99216); // #C4B5FD
  const vec3 colBlueViolet = vec3(0.25882, 0.30980, 0.85098); // subtle blue-violet

  void main() {
    float aspect = iResolution.x / max(iResolution.y, 1.0);
    vec2 uv = (vUv - 0.5) * vec2(aspect, 1.0);

    float t = iTime * 0.22;

    // Gentle autonomous floating drift
    vec2 floatDrift = vec2(
      sin(t * 0.72) * 0.16 + cos(t * 0.38) * 0.09,
      cos(t * 0.58) * 0.13 + sin(t * 0.32) * 0.07
    );

    vec2 p = uv + floatDrift;

    // Multi-layered domain warping for flowing liquid waves
    float n1 = snoise3(vec3(p * 1.35 + vec2(t * 0.32, -t * 0.18), t * 0.42));
    float n2 = snoise3(vec3(p * 2.1 + vec2(n1 * 0.55, -n1 * 0.45) - vec2(t * 0.22, t * 0.28), t * 0.52));
    float n3 = snoise3(vec3(p * 3.0 + vec2(n2 * 0.4, n1 * 0.35), t * 0.36));

    // Smooth floating wave ribbons across the viewport
    float waveField = sin(p.y * 3.5 + p.x * 1.35 + n1 * 2.4 + n2 * 1.2 + t * 1.35);
    float ribbonA = smoothstep(0.15, 0.95, 0.5 + 0.5 * waveField);
    float ribbonB = smoothstep(0.35, 0.98, 0.5 + 0.5 * sin(p.x * 2.7 - p.y * 2.1 + n2 * 2.5 - t * 1.05));
    float crest = pow(max(0.0, 1.0 - abs(waveField + n3 * 0.35)), 3.2);

    // Hue-adjusted accents
    vec3 violet = adjustHue(colViolet, hue);
    vec3 secondary = adjustHue(colSecondary, hue);
    vec3 lavender = adjustHue(colLavender, hue);
    vec3 blueViolet = adjustHue(colBlueViolet, hue);

    // Compose dark liquid base + flowing violet/lavender light
    vec3 color = mix(colObsidian, colDeepPurple, smoothstep(-0.6, 0.6, n1 * 0.6 + 0.4 * p.y));
    color = mix(color, blueViolet * 0.42, ribbonB * 0.55);
    color = mix(color, violet * 0.52, ribbonA * 0.48);

    // Flowing light crests
    color += secondary * crest * 0.22;
    color += lavender * smoothstep(0.65, 1.0, crest) * 0.14;

    // Soft autonomous floating aura
    float floatingAura = exp(-length(uv - floatDrift * 1.25) * 1.45) * 0.15;
    color += mix(violet, secondary, 0.5) * floatingAura;

    // Center readability vignette to keep headline & CTA crisp
    float centerDist = length(uv * vec2(0.82, 1.05));
    float edgeVignette = smoothstep(1.35, 0.25, centerDist);
    color *= mix(0.68, 1.0, edgeVignette);

    color = max(color, colObsidian);

    gl_FragColor = vec4(color, 1.0);
  }
`;

export const LandingFluidBackground: React.FC<LandingFluidBackgroundProps> = ({
  className,
  hue = 0,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [fallbackActive, setFallbackActive] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion) {
      setFallbackActive(true);
      return;
    }

    const isSmallScreen = window.innerWidth < 768;

    let renderer: Renderer | null = null;
    let gl: OGLRenderingContext | null = null;
    let canvasEl: HTMLCanvasElement | null = null;
    let rafId = 0;
    let program: Program | null = null;
    let resizeObserver: ResizeObserver | null = null;

    try {
      const dprCap = isSmallScreen ? 1.35 : 1.75;
      renderer = new Renderer({
        alpha: false,
        antialias: !isSmallScreen,
        dpr: Math.min(window.devicePixelRatio || 1, dprCap),
        powerPreference: isSmallScreen ? "low-power" : "default",
      });
      gl = renderer.gl;
      if (!gl) {
        setFallbackActive(true);
        return;
      }

      canvasEl = gl.canvas as HTMLCanvasElement;
      canvasEl.style.display = "block";
      canvasEl.style.width = "100%";
      canvasEl.style.height = "100%";

      while (container.firstChild) {
        container.removeChild(container.firstChild);
      }
      container.appendChild(canvasEl);

      const handleContextLost = (event: Event) => {
        event.preventDefault();
        cancelAnimationFrame(rafId);
        setFallbackActive(true);
      };

      const handleContextRestored = () => {
        setFallbackActive(false);
      };

      canvasEl.addEventListener("webglcontextlost", handleContextLost);
      canvasEl.addEventListener("webglcontextrestored", handleContextRestored);

      const geometry = new Triangle(gl);
      program = new Program(gl, {
        vertex: VERT_SHADER,
        fragment: FRAG_SHADER,
        uniforms: {
          iTime: { value: 0 },
          iResolution: {
            value: new Vec3(
              canvasEl.width,
              canvasEl.height,
              canvasEl.width / Math.max(canvasEl.height, 1)
            ),
          },
          hue: { value: hue },
        },
      });

      const mesh = new Mesh(gl, { geometry, program });

      const resize = () => {
        if (!container || !renderer || !canvasEl) return;
        const small = window.innerWidth < 768;
        const cap = small ? 1.35 : 1.75;
        const dpr = Math.min(window.devicePixelRatio || 1, cap);
        const width = container.clientWidth;
        const height = container.clientHeight;
        if (width === 0 || height === 0) return;

        renderer.dpr = dpr;
        renderer.setSize(width, height);
        canvasEl.style.width = `${width}px`;
        canvasEl.style.height = `${height}px`;

        if (program) {
          program.uniforms.iResolution.value.set(
            canvasEl.width,
            canvasEl.height,
            canvasEl.width / Math.max(canvasEl.height, 1)
          );
        }
      };

      window.addEventListener("resize", resize);
      if (typeof ResizeObserver !== "undefined") {
        resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(container);
      }
      resize();

      const update = (now: number) => {
        rafId = requestAnimationFrame(update);
        if (!program || !renderer) return;

        program.uniforms.iTime.value = now * 0.001;
        program.uniforms.hue.value = hue;
        renderer.render({ scene: mesh });
      };

      rafId = requestAnimationFrame(update);

      return () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener("resize", resize);
        resizeObserver?.disconnect();

        if (canvasEl) {
          canvasEl.removeEventListener("webglcontextlost", handleContextLost);
          canvasEl.removeEventListener(
            "webglcontextrestored",
            handleContextRestored
          );
          if (container.contains(canvasEl)) {
            container.removeChild(canvasEl);
          }
        }

        gl?.getExtension("WEBGL_lose_context")?.loseContext();
      };
    } catch {
      setFallbackActive(true);
      return undefined;
    }
  }, [hue]);

  if (fallbackActive) {
    return (
      <div
        aria-hidden="true"
        className={cn("pointer-events-none fixed inset-0 z-0", className)}
      >
        <StaticTailwindFallback className="h-full w-full" />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none fixed inset-0 z-0 overflow-hidden",
        className
      )}
    >
      <div ref={containerRef} className="w-full h-full" />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, rgba(8, 7, 13, 0.25) 0%, rgba(8, 7, 13, 0.55) 100%)",
        }}
      />
    </div>
  );
};
