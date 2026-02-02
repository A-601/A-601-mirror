// src/components/InGame/GhostCursor.jsx
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import "./GhostCursor.css";

/**
 * GhostCursor ✅ HARDENED
 * - parent height 0인 케이스가 실전에서 자주 발생(absolute + transform + flex 조합)
 * - 따라서 "측정 타겟"을 parent에 고정하지 않고, 위로 올라가며 non-zero box를 찾는다.
 */
const GhostCursor = ({
  className,
  style,

  // Trail and motion
  trailLength = 50,
  inertia = 0.5,

  // Post-processing
  grainIntensity = 0.05,
  bloomStrength = 0.12,
  bloomRadius = 1.0,
  bloomThreshold = 0.02,

  // Visuals
  brightness = 6,
  color = "#B19EEF",
  mixBlendMode = "screen",
  edgeIntensity = 0,

  // Perf
  maxDevicePixelRatio = 0.5,
  targetPixels,

  // Fade-out
  fadeDelayMs,
  fadeDurationMs,

  // Layer
  zIndex = 10,

  // pointer-events:none 레이어에서도 동작
  listenOnWindow = true,

  // DEBUG
  debug = false,
}) => {
  const containerRef = useRef(null);

  const rendererRef = useRef(null);
  const composerRef = useRef(null);
  const materialRef = useRef(null);

  const bloomPassRef = useRef(null);
  const filmPassRef = useRef(null);

  const trailBufRef = useRef([]);
  const headRef = useRef(0);

  const rafRef = useRef(null);
  const resizeObsRef = useRef(null);

  const currentMouseRef = useRef(new THREE.Vector2(0.5, 0.5));
  const velocityRef = useRef(new THREE.Vector2(0, 0));

  const fadeOpacityRef = useRef(1.0);
  const lastMoveTimeRef = useRef(
    typeof performance !== "undefined" ? performance.now() : Date.now(),
  );

  const pointerActiveRef = useRef(false);
  const runningRef = useRef(false);

  const readyRef = useRef(false);

  const debugStateRef = useRef({
    mounted: false,
    ready: false,
    cssW: 0,
    cssH: 0,
    wpx: 0,
    hpx: 0,
    dpr: 0,
    pixelRatio: 0,
    pointerActive: false,
    lastPointer: { x: 0, y: 0 },
    loopTicks: 0,
    lastLoopLogAt: 0,
    resizeSource: "auto-ancestor",
    rawW: 0,
    rawH: 0,
    measureTag: "",
  });
  const debugHudRef = useRef(null);

  const isTouch = useMemo(
    () =>
      typeof window !== "undefined" &&
      ("ontouchstart" in window || navigator.maxTouchPoints > 0),
    [],
  );

  const pixelBudget = targetPixels ?? (isTouch ? 0.9e6 : 1.3e6);
  const fadeDelay = fadeDelayMs ?? (isTouch ? 500 : 1000);
  const fadeDuration = fadeDurationMs ?? (isTouch ? 1000 : 1500);

  const baseVertexShader = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position, 1.0);
    }
  `;

  const fragmentShader = `
    uniform float iTime;
    uniform vec3  iResolution;
    uniform vec2  iMouse;
    uniform vec2  iPrevMouse[MAX_TRAIL_LENGTH];
    uniform float iOpacity;
    uniform float iScale;
    uniform vec3  iBaseColor;
    uniform float iBrightness;
    uniform float iEdgeIntensity;
    varying vec2  vUv;

    float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7))) * 43758.5453123); }
    float noise(vec2 p){
      vec2 i = floor(p), f = fract(p);
      f *= f * (3. - 2. * f);
      return mix(mix(hash(i + vec2(0.,0.)), hash(i + vec2(1.,0.)), f.x),
                 mix(hash(i + vec2(0.,1.)), hash(i + vec2(1.,1.)), f.x), f.y);
    }
    float fbm(vec2 p){
      float v = 0.0;
      float a = 0.5;
      mat2 m = mat2(cos(0.5), sin(0.5), -sin(0.5), cos(0.5));
      for(int i=0;i<5;i++){
        v += a * noise(p);
        p = m * p * 2.0;
        a *= 0.5;
      }
      return v;
    }

    vec3 tint1(vec3 base){ return mix(base, vec3(1.0), 0.15); }
    vec3 tint2(vec3 base){ return mix(base, vec3(0.8, 0.9, 1.0), 0.25); }

    vec4 blob(vec2 p, vec2 mousePos, float intensity, float activity) {
      vec2 q = vec2(
        fbm(p * iScale + iTime * 0.1),
        fbm(p * iScale + vec2(5.2,1.3) + iTime * 0.1)
      );
      vec2 r = vec2(
        fbm(p * iScale + q * 1.5 + iTime * 0.15),
        fbm(p * iScale + q * 1.5 + vec2(8.3,2.8) + iTime * 0.15)
      );

      float smoke = fbm(p * iScale + r * 0.8);
      float radius = 0.5 + 0.3 * (1.0 / iScale);
      float distFactor = 1.0 - smoothstep(0.0, radius * activity, length(p - mousePos));
      float alpha = pow(smoke, 2.5) * distFactor;

      vec3 c1 = tint1(iBaseColor);
      vec3 c2 = tint2(iBaseColor);
      vec3 col = mix(c1, c2, sin(iTime * 0.5) * 0.5 + 0.5);

      return vec4(col * alpha * intensity, alpha * intensity);
    }

    void main() {
      vec2 uv = (gl_FragCoord.xy / iResolution.xy * 2.0 - 1.0)
              * vec2(iResolution.x / iResolution.y, 1.0);
      vec2 mouse = (iMouse * 2.0 - 1.0)
                 * vec2(iResolution.x / iResolution.y, 1.0);

      vec3 colorAcc = vec3(0.0);
      float alphaAcc = 0.0;

      vec4 b = blob(uv, mouse, 1.0, iOpacity);
      colorAcc += b.rgb;
      alphaAcc += b.a;

      for (int i = 0; i < MAX_TRAIL_LENGTH; i++) {
        vec2 pm = (iPrevMouse[i] * 2.0 - 1.0)
                * vec2(iResolution.x / iResolution.y, 1.0);
        float t = 1.0 - float(i) / float(MAX_TRAIL_LENGTH);
        t = pow(t, 2.0);
        if (t > 0.01) {
          vec4 bt = blob(uv, pm, t * 0.8, iOpacity);
          colorAcc += bt.rgb;
          alphaAcc += bt.a;
        }
      }

      colorAcc *= iBrightness;

      vec2 uv01 = gl_FragCoord.xy / iResolution.xy;
      float edgeDist = min(min(uv01.x, 1.0 - uv01.x), min(uv01.y, 1.0 - uv01.y));
      float distFromEdge = clamp(edgeDist * 2.0, 0.0, 1.0);
      float k = clamp(iEdgeIntensity, 0.0, 1.0);
      float edgeMask = mix(1.0 - k, 1.0, distFromEdge);

      float outAlpha = clamp(alphaAcc * iOpacity * edgeMask, 0.0, 1.0);
      gl_FragColor = vec4(colorAcc, outAlpha);
    }
  `;

  const FilmGrainShader = useMemo(() => {
    return {
      uniforms: {
        tDiffuse: { value: null },
        iTime: { value: 0 },
        intensity: { value: grainIntensity },
      },
      vertexShader: `
        varying vec2 vUv;
        void main(){
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform float iTime;
        uniform float intensity;
        varying vec2 vUv;

        float hash1(float n){ return fract(sin(n)*43758.5453); }

        void main(){
          vec4 c = texture2D(tDiffuse, vUv);
          float n = hash1(vUv.x*1000.0 + vUv.y*2000.0 + iTime) * 2.0 - 1.0;
          c.rgb += n * intensity * c.rgb;
          gl_FragColor = c;
        }
      `,
    };
  }, [grainIntensity]);

  const UnpremultiplyPass = useMemo(
    () =>
      new ShaderPass({
        uniforms: { tDiffuse: { value: null } },
        vertexShader: `
          varying vec2 vUv;
          void main(){
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D tDiffuse;
          varying vec2 vUv;
          void main(){
            vec4 c = texture2D(tDiffuse, vUv);
            float a = max(c.a, 1e-5);
            vec3 straight = c.rgb / a;
            gl_FragColor = vec4(clamp(straight, 0.0, 1.0), c.a);
          }
        `,
      }),
    [],
  );

  function calculateScale(el) {
    const r = el.getBoundingClientRect();
    const base = 600;
    const current = Math.min(Math.max(1, r.width), Math.max(1, r.height));
    return Math.max(0.5, Math.min(2.0, current / base));
  }

  const updateHud = () => {
    if (!debug || !debugHudRef.current) return;
    const s = debugStateRef.current;
    debugHudRef.current.textContent =
      `GhostCursor DEBUG\n` +
      `mounted: ${s.mounted}\n` +
      `ready: ${s.ready}\n` +
      `measure: ${s.measureTag}\n` +
      `raw: ${s.rawW.toFixed(1)} x ${s.rawH.toFixed(1)}\n` +
      `css: ${s.cssW} x ${s.cssH}\n` +
      `px: ${s.wpx} x ${s.hpx}\n` +
      `dpr: ${s.dpr} / pixelRatio: ${s.pixelRatio}\n` +
      `pointerActive: ${s.pointerActive}\n` +
      `lastPointer: ${s.lastPointer.x.toFixed(3)}, ${s.lastPointer.y.toFixed(3)}\n` +
      `loopTicks: ${s.loopTicks}`;
  };

  // ✅ parent가 0높이면 조상으로 올라가며 non-zero box를 찾는다
  const pickMeasureElement = (host) => {
    let el = host?.parentElement;
    while (el && el !== document.body) {
      const r = el.getBoundingClientRect();
      if (r.width > 2 && r.height > 2) return el;
      el = el.parentElement;
    }
    return host?.parentElement || host;
  };

  useEffect(() => {
    const host = containerRef.current;
    if (!host) return;

    const measureEl = pickMeasureElement(host);
    if (!measureEl) return;

    debugStateRef.current.mounted = true;
    debugStateRef.current.measureTag = `${measureEl.tagName.toLowerCase()}${
      measureEl.className
        ? "." + String(measureEl.className).split(" ").join(".")
        : ""
    }`;

    if (debug) {
      console.log("[GhostCursor] mount", {
        host,
        listenOnWindow,
        measureEl,
      });
    }
    updateHud();

    // measureEl이 static이면 absolute inset이 기대대로 안 잡힐 수 있으니 relative 보장
    const prevMeasurePos = measureEl.style.position;
    if (!prevMeasurePos || prevMeasurePos === "static") {
      measureEl.style.position = "relative";
    }

    const renderer = new THREE.WebGLRenderer({
      antialias: !isTouch,
      alpha: true,
      depth: false,
      stencil: false,
      powerPreference: isTouch ? "low-power" : "high-performance",
      premultipliedAlpha: false,
      preserveDrawingBuffer: false,
    });
    renderer.setClearColor(0x000000, 0);
    rendererRef.current = renderer;

    renderer.domElement.style.pointerEvents = "none";
    if (mixBlendMode)
      renderer.domElement.style.mixBlendMode = String(mixBlendMode);
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const geom = new THREE.PlaneGeometry(2, 2);

    const maxTrail = Math.max(1, Math.floor(trailLength));
    trailBufRef.current = Array.from(
      { length: maxTrail },
      () => new THREE.Vector2(0.5, 0.5),
    );
    headRef.current = 0;

    const baseColor = new THREE.Color(color);

    const material = new THREE.ShaderMaterial({
      defines: { MAX_TRAIL_LENGTH: maxTrail },
      uniforms: {
        iTime: { value: 0 },
        iResolution: { value: new THREE.Vector3(1, 1, 1) },
        iMouse: { value: new THREE.Vector2(0.5, 0.5) },
        iPrevMouse: { value: trailBufRef.current.map((v) => v.clone()) },
        iOpacity: { value: 1.0 },
        iScale: { value: 1.0 },
        iBaseColor: {
          value: new THREE.Vector3(baseColor.r, baseColor.g, baseColor.b),
        },
        iBrightness: { value: brightness },
        iEdgeIntensity: { value: edgeIntensity },
      },
      vertexShader: baseVertexShader,
      fragmentShader,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    materialRef.current = material;
    scene.add(new THREE.Mesh(geom, material));

    const composer = new EffectComposer(renderer);
    composerRef.current = composer;
    composer.addPass(new RenderPass(scene, camera));

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(1, 1),
      bloomStrength,
      bloomRadius,
      bloomThreshold,
    );
    bloomPassRef.current = bloomPass;
    composer.addPass(bloomPass);

    const filmPass = new ShaderPass(FilmGrainShader);
    filmPassRef.current = filmPass;
    composer.addPass(filmPass);

    composer.addPass(UnpremultiplyPass);

    const resize = () => {
      // ✅✅ measureEl 기준
      const rect = measureEl.getBoundingClientRect();
      const rawW = rect.width;
      const rawH = rect.height;

      debugStateRef.current.rawW = rawW;
      debugStateRef.current.rawH = rawH;

      if (!rawW || !rawH) {
        if (debug)
          console.log("[GhostCursor] resize skipped (measure 0 size)", {
            rawW,
            rawH,
          });
        updateHud();
        return;
      }

      const cssW = Math.max(2, Math.floor(rawW));
      const cssH = Math.max(2, Math.floor(rawH));

      const dpr =
        typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
      const currentDPR = Math.min(dpr, maxDevicePixelRatio);

      const need = cssW * cssH * currentDPR * currentDPR;
      const scale =
        need <= pixelBudget
          ? 1
          : Math.max(
              0.5,
              Math.min(1, Math.sqrt(pixelBudget / Math.max(1, need))),
            );

      let pixelRatio = currentDPR * scale;
      pixelRatio = Math.max(pixelRatio, 1 / cssW, 1 / cssH);

      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(cssW, cssH, false);

      composer.setPixelRatio?.(pixelRatio);
      composer.setSize(cssW, cssH);

      const wpx = Math.max(1, Math.round(cssW * pixelRatio));
      const hpx = Math.max(1, Math.round(cssH * pixelRatio));

      material.uniforms.iResolution.value.set(wpx, hpx, 1);
      material.uniforms.iScale.value = calculateScale(measureEl);
      bloomPass.setSize(wpx, hpx);

      readyRef.current = true;

      debugStateRef.current.ready = true;
      debugStateRef.current.resizeSource = "auto-ancestor";
      debugStateRef.current.cssW = cssW;
      debugStateRef.current.cssH = cssH;
      debugStateRef.current.wpx = wpx;
      debugStateRef.current.hpx = hpx;
      debugStateRef.current.dpr = currentDPR;
      debugStateRef.current.pixelRatio = pixelRatio;

      if (debug)
        console.log("[GhostCursor] resize ok", {
          cssW,
          cssH,
          wpx,
          hpx,
          currentDPR,
          pixelRatio,
        });
      updateHud();
    };

    const ensureLoop = () => {
      if (!readyRef.current) return;
      if (!runningRef.current) {
        runningRef.current = true;
        rafRef.current = requestAnimationFrame(animate);
        if (debug) console.log("[GhostCursor] loop started");
      }
    };

    const start =
      typeof performance !== "undefined" ? performance.now() : Date.now();

    const animate = () => {
      const now = performance.now();
      const t = (now - start) / 1000;

      const mat = materialRef.current;
      const comp = composerRef.current;
      if (!mat || !comp) return;

      if (!readyRef.current) {
        runningRef.current = false;
        rafRef.current = null;
        if (debug) console.log("[GhostCursor] loop stopped (not ready)");
        return;
      }

      if (pointerActiveRef.current) {
        velocityRef.current.set(
          currentMouseRef.current.x - mat.uniforms.iMouse.value.x,
          currentMouseRef.current.y - mat.uniforms.iMouse.value.y,
        );
        mat.uniforms.iMouse.value.copy(currentMouseRef.current);
        fadeOpacityRef.current = 1.0;
      } else {
        velocityRef.current.multiplyScalar(inertia);
        if (velocityRef.current.lengthSq() > 1e-6)
          mat.uniforms.iMouse.value.add(velocityRef.current);

        const dt = now - lastMoveTimeRef.current;
        if (dt > fadeDelay) {
          const k = Math.min(1, (dt - fadeDelay) / fadeDuration);
          fadeOpacityRef.current = Math.max(0, 1 - k);
        }
      }

      const N = trailBufRef.current.length;
      headRef.current = (headRef.current + 1) % N;
      trailBufRef.current[headRef.current].copy(mat.uniforms.iMouse.value);

      const arr = mat.uniforms.iPrevMouse.value;
      for (let i = 0; i < N; i++) {
        const srcIdx = (headRef.current - i + N) % N;
        arr[i].copy(trailBufRef.current[srcIdx]);
      }

      mat.uniforms.iOpacity.value = fadeOpacityRef.current;
      mat.uniforms.iTime.value = t;

      if (filmPassRef.current?.uniforms?.iTime)
        filmPassRef.current.uniforms.iTime.value = t;

      comp.render();

      if (debug) {
        const s = debugStateRef.current;
        s.loopTicks += 1;
        const nowMs = performance.now();
        if (nowMs - s.lastLoopLogAt > 1000) {
          s.lastLoopLogAt = nowMs;
          console.log("[GhostCursor] tick", {
            loopTicks: s.loopTicks,
            ready: readyRef.current,
            pointerActive: pointerActiveRef.current,
            opacity: fadeOpacityRef.current,
          });
          updateHud();
        }
      }

      if (!pointerActiveRef.current && fadeOpacityRef.current <= 0.001) {
        runningRef.current = false;
        rafRef.current = null;
        if (debug) console.log("[GhostCursor] loop stopped (faded out)");
        return;
      }

      rafRef.current = requestAnimationFrame(animate);
    };

    resize();

    const ro = new ResizeObserver(() => {
      resize();
      ensureLoop();
    });
    resizeObsRef.current = ro;

    // ✅ measureEl을 관측해야 실제 사이즈 변화를 잡는다
    ro.observe(measureEl);
    ro.observe(host);

    const updateFromClientXY = (clientX, clientY) => {
      const rect = measureEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const inside =
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom;

      if (!inside) {
        pointerActiveRef.current = false;
        lastMoveTimeRef.current = performance.now();
        if (debug) {
          debugStateRef.current.pointerActive = false;
          console.log("[GhostCursor] pointer outside -> inactive");
          updateHud();
        }
        ensureLoop();
        return;
      }

      const x = THREE.MathUtils.clamp(
        (clientX - rect.left) / Math.max(1, rect.width),
        0,
        1,
      );
      const y = THREE.MathUtils.clamp(
        1 - (clientY - rect.top) / Math.max(1, rect.height),
        0,
        1,
      );

      currentMouseRef.current.set(x, y);
      pointerActiveRef.current = true;
      lastMoveTimeRef.current = performance.now();

      if (debug) {
        debugStateRef.current.pointerActive = true;
        debugStateRef.current.lastPointer = { x, y };
        console.log("[GhostCursor] pointermove", { x, y });
        updateHud();
      }

      ensureLoop();
    };

    const target = listenOnWindow ? window : measureEl;
    const onPointerMove = (e) => updateFromClientXY(e.clientX, e.clientY);

    const onLeave = () => {
      pointerActiveRef.current = false;
      lastMoveTimeRef.current = performance.now();
      if (debug) {
        debugStateRef.current.pointerActive = false;
        console.log("[GhostCursor] leave/blur -> inactive");
        updateHud();
      }
      ensureLoop();
    };

    target.addEventListener("pointermove", onPointerMove, { passive: true });
    if (listenOnWindow) {
      window.addEventListener("blur", onLeave, { passive: true });
      window.addEventListener("pointerleave", onLeave, { passive: true });
    } else {
      measureEl.addEventListener("pointerleave", onLeave, { passive: true });
    }

    ensureLoop();

    return () => {
      if (debug) console.log("[GhostCursor] unmount cleanup");

      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      runningRef.current = false;
      rafRef.current = null;

      target.removeEventListener("pointermove", onPointerMove);
      if (listenOnWindow) {
        window.removeEventListener("blur", onLeave);
        window.removeEventListener("pointerleave", onLeave);
      } else {
        measureEl.removeEventListener("pointerleave", onLeave);
      }

      resizeObsRef.current?.disconnect();

      scene.clear();
      geom.dispose();
      material.dispose();
      composer.dispose();
      renderer.dispose();

      if (renderer.domElement && renderer.domElement.parentElement) {
        renderer.domElement.parentElement.removeChild(renderer.domElement);
      }

      if (!prevMeasurePos || prevMeasurePos === "static") {
        measureEl.style.position = prevMeasurePos;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    trailLength,
    inertia,
    grainIntensity,
    bloomStrength,
    bloomRadius,
    bloomThreshold,
    pixelBudget,
    fadeDelay,
    fadeDuration,
    isTouch,
    color,
    brightness,
    mixBlendMode,
    edgeIntensity,
    maxDevicePixelRatio,
    listenOnWindow,
    FilmGrainShader,
    UnpremultiplyPass,
    baseVertexShader,
    fragmentShader,
    debug,
  ]);

  // live updates
  useEffect(() => {
    if (!materialRef.current) return;
    const c = new THREE.Color(color);
    materialRef.current.uniforms.iBaseColor.value.set(c.r, c.g, c.b);
  }, [color]);

  useEffect(() => {
    if (!materialRef.current) return;
    materialRef.current.uniforms.iBrightness.value = brightness;
  }, [brightness]);

  useEffect(() => {
    if (!materialRef.current) return;
    materialRef.current.uniforms.iEdgeIntensity.value = edgeIntensity;
  }, [edgeIntensity]);

  useEffect(() => {
    if (filmPassRef.current?.uniforms?.intensity) {
      filmPassRef.current.uniforms.intensity.value = grainIntensity;
    }
  }, [grainIntensity]);

  useEffect(() => {
    const el = rendererRef.current?.domElement;
    if (!el) return;
    if (mixBlendMode) el.style.mixBlendMode = String(mixBlendMode);
    else el.style.removeProperty("mix-blend-mode");
  }, [mixBlendMode]);

  const mergedStyle = useMemo(
    () => ({
      position: "absolute",
      inset: 0,
      width: "100%",
      height: "100%",
      pointerEvents: "none",
      zIndex,
      ...(mixBlendMode ? { mixBlendMode: String(mixBlendMode) } : null),
      ...style,
    }),
    [zIndex, style, mixBlendMode],
  );

  return (
    <div
      ref={containerRef}
      className={`ghost-cursor ${className ?? ""}`}
      style={mergedStyle}
    >
      {debug && (
        <pre
          ref={debugHudRef}
          style={{
            position: "absolute",
            left: 8,
            top: 8,
            margin: 0,
            padding: "8px 10px",
            fontSize: 12,
            lineHeight: 1.25,
            background: "rgba(0,0,0,0.55)",
            border: "1px solid rgba(255,255,255,0.15)",
            borderRadius: 6,
            color: "white",
            whiteSpace: "pre-wrap",
            pointerEvents: "none",
            zIndex: zIndex + 1,
          }}
        />
      )}
    </div>
  );
};

export default GhostCursor;
