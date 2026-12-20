import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import type { FireworkStyleId, SkyMoodId } from '../types/moods';
import {
  buildObservatoryScene,
  type CameraViewMode,
  type ObservatoryController,
  type ObservatoryStateRef,
} from '../three/buildObservatoryScene';
import { detectSoftwareGl } from '../three/detectSoftwareGl';

export interface Meridian3DHandle {
  launchBurst: (clientX: number, clientY: number, overrideStyle?: FireworkStyleId) => void;
  launchSalute: () => void;
  launchLantern: (label?: string) => void;
}

interface Meridian3DWorldProps {
  mood: SkyMoodId;
  fireworkStyle: FireworkStyleId;
  snowEnabled: boolean;
  showConstellation: boolean;
  constellationWord: string;
  cameraMode: CameraViewMode;
}

export const Meridian3DWorld = forwardRef<Meridian3DHandle, Meridian3DWorldProps>(
  function Meridian3DWorld(
    { mood, fireworkStyle, snowEnabled, showConstellation, constellationWord, cameraMode },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const controllerRef = useRef<ObservatoryController | null>(null);
    const stateRef = useRef<ObservatoryStateRef>({
      mood,
      fireworkStyle,
      snowEnabled,
      showConstellation,
      constellationWord,
      cameraMode,
      scrollProgress: 0,
      pointerX: 0,
      pointerY: 0,
      reducedMotion: false,
    });

    stateRef.current.mood = mood;
    stateRef.current.fireworkStyle = fireworkStyle;
    stateRef.current.snowEnabled = snowEnabled;
    stateRef.current.showConstellation = showConstellation;
    stateRef.current.constellationWord = constellationWord;
    stateRef.current.cameraMode = cameraMode;

    useImperativeHandle(ref, () => ({
      launchBurst: (clientX: number, clientY: number, overrideStyle?: FireworkStyleId) => {
        controllerRef.current?.launchBurstAtScreen(clientX, clientY, overrideStyle);
      },
      launchSalute: () => {
        controllerRef.current?.launchSalute();
      },
      launchLantern: () => {
        controllerRef.current?.launchLantern();
      },
    }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      stateRef.current.reducedMotion = Boolean(reducedMotion);

      const isSoftwareGl = detectSoftwareGl();

      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      renderer.domElement.setAttribute('aria-hidden', 'true');
      renderer.domElement.dataset.testid = 'meridian-3d-canvas';

      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const controller = buildObservatoryScene(renderer, isSoftwareGl, stateRef);
      controllerRef.current = controller;

      const updateScroll = () => {
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        stateRef.current.scrollProgress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      };
      updateScroll();

      const onPointerMove = (e: PointerEvent) => {
        stateRef.current.pointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        stateRef.current.pointerY = (0.5 - e.clientY / Math.max(1, window.innerHeight)) * 2;
      };

      const onResize = () => {
        controller.resize(window.innerWidth, window.innerHeight);
        updateScroll();
      };

      window.addEventListener('scroll', updateScroll, { passive: true });
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('resize', onResize);

      let frameId = 0;
      let disposed = false;
      const startMs = performance.now();
      let lastMs = startMs;

      // Mandatory software-WebGL pacing using WebGL sync fence + 80ms rest
      const afterDraw = (cb: () => void) => {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || typeof gl.fenceSync !== 'function') {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      };

      const tick = () => {
        if (disposed) return;
        if (!document.hidden) {
          const nowMs = performance.now();
          const delta = Math.min(0.05, Math.max(0.001, (nowMs - lastMs) / 1000));
          const elapsed = (nowMs - startMs) / 1000;
          lastMs = nowMs;
          controller.renderFrame(elapsed, delta);
        }
        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = window.requestAnimationFrame(tick);
        }
      };

      // Initial frame + start paced loop
      controller.renderFrame(0.016, 0.016);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }

      return () => {
        disposed = true;
        window.cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
        window.removeEventListener('scroll', updateScroll);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('resize', onResize);
        controller.dispose();
        controllerRef.current = null;
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, []);

    return (
      <div
        ref={mountRef}
        data-testid="meridian-3d-world"
        data-camera-mode={cameraMode}
        className="fixed inset-0 z-0 pointer-events-none"
        aria-hidden="true"
      />
    );
  }
);
