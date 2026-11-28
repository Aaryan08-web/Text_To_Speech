"use client";

import React, { useEffect, useRef, useState, FC } from "react";
import { Renderer, Program, Mesh, Triangle, Vec3, type OGLRenderingContext } from "ogl";
import { cn } from "@/lib/utils";

export interface VoicePoweredOrbProps {
  className?: string;
  hue?: number;
  analyserNode?: AnalyserNode | null;
  isPlaying?: boolean;
  voiceSensitivity?: number;
  maxRotationSpeed?: number;
  maxHoverIntensity?: number;
  onVoiceDetected?: (detected: boolean) => void;
  onAudioLevel?: (level: number) => void;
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

const FRAG_SHADER = /* glsl */ `
  precision highp float;

  uniform float iTime;
  uniform vec3 iResolution;
  uniform float hue;
  uniform float hover;
  uniform float rot;
  uniform float hoverIntensity;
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

  vec4 extractAlpha(vec3 colorIn) {
    float a = max(max(colorIn.r, colorIn.g), colorIn.b);
    return vec4(colorIn.rgb / (a + 1e-5), a);
  }

  const vec3 baseColor1 = vec3(0.611765, 0.262745, 0.996078);
  const vec3 baseColor2 = vec3(0.298039, 0.760784, 0.913725);
  const vec3 baseColor3 = vec3(0.062745, 0.078431, 0.600000);
  const float innerRadius = 0.6;
  const float noiseScale = 0.65;

  float light1(float intensity, float attenuation, float dist) {
    return intensity / (1.0 + dist * attenuation);
  }

  float light2(float intensity, float attenuation, float dist) {
    return intensity / (1.0 + dist * dist * attenuation);
  }

  vec4 draw(vec2 uv) {
    vec3 color1 = adjustHue(baseColor1, hue);
    vec3 color2 = adjustHue(baseColor2, hue);
    vec3 color3 = adjustHue(baseColor3, hue);

    float ang = atan(uv.y, uv.x);
    float len = length(uv);
    float invLen = len > 0.0 ? 1.0 / len : 0.0;

    float n0 = snoise3(vec3(uv * noiseScale, iTime * 0.5)) * 0.5 + 0.5;
    float r0 = mix(mix(innerRadius, 1.0, 0.4), mix(innerRadius, 1.0, 0.6), n0);
    float d0 = distance(uv, (r0 * invLen) * uv);
    float v0 = light1(1.0, 10.0, d0);
    v0 *= smoothstep(r0 * 1.05, r0, len);
    float cl = cos(ang + iTime * 2.0) * 0.5 + 0.5;

    float a = iTime * -1.0;
    vec2 pos = vec2(cos(a), sin(a)) * r0;
    float d = distance(uv, pos);
    float v1 = light2(1.5, 5.0, d);
    v1 *= light1(1.0, 50.0, d0);

    float v2 = smoothstep(1.0, mix(innerRadius, 1.0, n0 * 0.5), len);
    float v3 = smoothstep(innerRadius, mix(innerRadius, 1.0, 0.5), len);

    vec3 col = mix(color1, color2, cl);
    col = mix(color3, col, v0);
    col = (col + v1) * v2 * v3;
    col = clamp(col, 0.0, 1.0);

    return extractAlpha(col);
  }

  vec4 mainImage(vec2 fragCoord) {
    vec2 center = iResolution.xy * 0.5;
    float size = min(iResolution.x, iResolution.y);
    vec2 uv = (fragCoord - center) / size * 2.0;

    float angle = rot;
    float s = sin(angle);
    float c = cos(angle);
    uv = vec2(c * uv.x - s * uv.y, s * uv.x + c * uv.y);

    uv.x += hover * hoverIntensity * 0.1 * sin(uv.y * 10.0 + iTime);
    uv.y += hover * hoverIntensity * 0.1 * sin(uv.x * 10.0 + iTime);

    return draw(uv);
  }

  void main() {
    vec2 fragCoord = vUv * iResolution.xy;
    vec4 col = mainImage(fragCoord);
    gl_FragColor = vec4(col.rgb * col.a, col.a);
  }
`;

export const VoicePoweredOrb: FC<VoicePoweredOrbProps> = ({
  className,
  hue = 0,
  analyserNode = null,
  isPlaying = false,
  voiceSensitivity = 1.6,
  maxRotationSpeed = 1.35,
  maxHoverIntensity = 0.85,
  onVoiceDetected,
  onAudioLevel,
}) => {
  const ctnDom = useRef<HTMLDivElement>(null);
  const analyserRef = useRef<AnalyserNode | null>(analyserNode);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const sensitivityRef = useRef<number>(voiceSensitivity);
  const maxRotRef = useRef<number>(maxRotationSpeed);
  const maxHoverRef = useRef<number>(maxHoverIntensity);
  const hueRef = useRef<number>(hue);
  const onVoiceDetectedRef = useRef(onVoiceDetected);
  const onAudioLevelRef = useRef(onAudioLevel);
  const dataArrayRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    analyserRef.current = analyserNode;
    if (analyserNode) {
      dataArrayRef.current = new Uint8Array(
        new ArrayBuffer(analyserNode.frequencyBinCount)
      );
    } else {
      dataArrayRef.current = null;
    }
  }, [analyserNode]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    sensitivityRef.current = voiceSensitivity;
  }, [voiceSensitivity]);

  useEffect(() => {
    maxRotRef.current = maxRotationSpeed;
  }, [maxRotationSpeed]);

  useEffect(() => {
    maxHoverRef.current = maxHoverIntensity;
  }, [maxHoverIntensity]);

  useEffect(() => {
    hueRef.current = hue;
  }, [hue]);

  useEffect(() => {
    onVoiceDetectedRef.current = onVoiceDetected;
  }, [onVoiceDetected]);

  useEffect(() => {
    onAudioLevelRef.current = onAudioLevel;
  }, [onAudioLevel]);

  useEffect(() => {
    const container = ctnDom.current;
    if (!container) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rendererInstance: Renderer | null = null;
    let glContext: OGLRenderingContext | null = null;
    let canvasEl: HTMLCanvasElement | null = null;
    let rafId = 0;
    let program: Program | null = null;
    let resizeObserver: ResizeObserver | null = null;

    const analyzePlaybackAudio = (): number => {
      const analyser = analyserRef.current;
      const dataArray = dataArrayRef.current;
      if (!analyser || !dataArray || !isPlayingRef.current) {
        return 0;
      }

      analyser.getByteFrequencyData(dataArray);

      // Focus slightly more weight on vocal frequency bins while keeping full-spectrum RMS
      let sum = 0;
      const len = dataArray.length;
      for (let i = 0; i < len; i++) {
        const normalized = dataArray[i] / 255;
        const weight = i >= 2 && i <= Math.floor(len * 0.45) ? 1.25 : 0.75;
        sum += normalized * normalized * weight;
      }
      const rms = Math.sqrt(sum / len);
      return Math.min(rms * sensitivityRef.current * 2.6, 1);
    };

    try {
      rendererInstance = new Renderer({
        alpha: true,
        premultipliedAlpha: false,
        antialias: true,
        dpr: Math.min(window.devicePixelRatio || 1, 2),
      });
      glContext = rendererInstance.gl;
      if (!glContext) {
        setWebglUnavailable(true);
        return;
      }

      canvasEl = glContext.canvas as HTMLCanvasElement;

      glContext.clearColor(0, 0, 0, 0);
      glContext.enable(glContext.BLEND);
      glContext.blendFunc(glContext.SRC_ALPHA, glContext.ONE_MINUS_SRC_ALPHA);

      while (container.firstChild) {
        container.removeChild(container.firstChild);
      }
      container.appendChild(canvasEl);

      const handleContextLost = (event: Event) => {
        event.preventDefault();
        cancelAnimationFrame(rafId);
      };

      const handleContextRestored = () => {
        setWebglUnavailable(false);
      };

      canvasEl.addEventListener("webglcontextlost", handleContextLost);
      canvasEl.addEventListener("webglcontextrestored", handleContextRestored);

      const geometry = new Triangle(glContext);
      program = new Program(glContext, {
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
          hue: { value: hueRef.current },
          hover: { value: 0 },
          rot: { value: 0 },
          hoverIntensity: { value: 0 },
        },
      });

      const mesh = new Mesh(glContext, { geometry, program });

      const resize = () => {
        if (!container || !rendererInstance || !canvasEl) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const width = container.clientWidth;
        const height = container.clientHeight;
        if (width === 0 || height === 0) return;

        rendererInstance.setSize(width * dpr, height * dpr);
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

      let lastTime = performance.now();
      let currentRot = 0;
      let smoothedLevel = 0;
      let lastDetected = false;
      const baseRotationSpeed = 0.14;

      const update = (t: number) => {
        rafId = requestAnimationFrame(update);
        if (!program) return;

        const dt = Math.min((t - lastTime) * 0.001, 0.1);
        lastTime = t;

        const targetLevel = reducedMotion ? 0 : analyzePlaybackAudio();
        smoothedLevel += (targetLevel - smoothedLevel) * 0.18;

        const detected = smoothedLevel > 0.08;
        if (detected !== lastDetected) {
          lastDetected = detected;
          onVoiceDetectedRef.current?.(detected);
        }
        onAudioLevelRef.current?.(smoothedLevel);

        if (!reducedMotion) {
          program.uniforms.iTime.value = t * 0.001;
          const rotationSpeed =
            (isPlayingRef.current ? baseRotationSpeed * 1.4 : baseRotationSpeed * 0.45) +
            smoothedLevel * maxRotRef.current * 2.0;
          currentRot += dt * rotationSpeed;
        }

        program.uniforms.hue.value = hueRef.current;
        program.uniforms.rot.value = currentRot;
        program.uniforms.hover.value = Math.min(smoothedLevel * 2.0, 1.0);
        program.uniforms.hoverIntensity.value = Math.min(
          smoothedLevel * maxHoverRef.current * 0.85,
          maxHoverRef.current
        );

        if (rendererInstance && glContext) {
          glContext.clear(
            glContext.COLOR_BUFFER_BIT | glContext.DEPTH_BUFFER_BIT
          );
          rendererInstance.render({ scene: mesh });
        }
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
        }

        if (container && canvasEl) {
          try {
            if (container.contains(canvasEl)) {
              container.removeChild(canvasEl);
            }
          } catch {
            // ignore DOM cleanup race
          }
        }

        if (glContext) {
          glContext.getExtension("WEBGL_lose_context")?.loseContext();
        }
      };
    } catch {
      setWebglUnavailable(true);
      return undefined;
    }
  }, []);

  if (webglUnavailable) {
    return (
      <div
        className={cn(
          "w-full h-full relative flex items-center justify-center",
          className
        )}
        aria-label="Audio visualizer fallback"
      >
        <div
          className={cn(
            "w-3/4 h-3/4 rounded-full border border-[#8B5CF6]/30 transition-transform duration-500",
            isPlaying ? "scale-105" : "scale-100"
          )}
          style={{
            background:
              "radial-gradient(circle at 38% 35%, rgba(167, 139, 250, 0.35), rgba(139, 92, 246, 0.16) 48%, rgba(16, 13, 24, 0.9) 75%)",
          }}
        />
      </div>
    );
  }

  return (
    <div
      ref={ctnDom}
      className={cn("w-full h-full relative", className)}
      aria-label="Audio-reactive visualizer orb"
    />
  );
};
