import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { AudioEngine } from "../../shared/audio/engine";
import { StickAnimator } from "../../shared/character/animator";
import { KarateCloth } from "../../shared/character/cloth";
import { createStickRig } from "../../shared/character/rig";
import { CameraDirector } from "../../shared/scene/cameraDirector";
import { VfxSystem } from "../../shared/scene/vfx";
import {
  bindChrome,
  formatTime,
  queryPlayer,
} from "../../shared/player/shortsPlayer";
import { BoardSet } from "./boards";
import {
  CAMERA_KEYS,
  DURATION,
  EVENTS,
  POSE_KEYS,
  actAt,
  boardBreaks,
  moveAt,
} from "./choreography";
import { createDojo, createLights } from "./dojo";

export type StickmanDebug = {
  ready: boolean;
  seek: (t: number) => void;
  play: () => void;
  pause: () => void;
  time: () => number;
  errors: string[];
};

declare global {
  interface Window {
    __stickman?: StickmanDebug;
  }
}

export async function startKarateShort(canvas: HTMLCanvasElement): Promise<void> {
  const ui = queryPlayer();
  const errors: string[] = [];
  window.addEventListener("error", (e) => errors.push(String(e.message)));
  window.addEventListener("unhandledrejection", (e) => errors.push(String(e.reason)));

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  createLights(scene);
  const dojo = createDojo(scene);
  const rig = createStickRig();
  scene.add(rig.root);
  const cloth = new KarateCloth(rig.materials);
  scene.add(cloth.group);
  const boards = new BoardSet();
  scene.add(boards.group);
  const vfx = new VfxSystem();
  scene.add(vfx.group);

  const director = new CameraDirector(1);
  director.setKeys(CAMERA_KEYS);
  const controls = new OrbitControls(director.camera, canvas);
  controls.enableDamping = true;
  controls.enabled = false;
  controls.target.set(0, 1, 0);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, director.camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.28, 0.7, 0.82);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const animator = new StickAnimator();
  animator.setKeys(POSE_KEYS);
  const audio = new AudioEngine();

  let playing = false;
  let time = 0;
  let last = performance.now();
  let hitstop = 0;
  let smearUntil = 0;
  let slowmoUntil = 0;
  let fired = new Set<number>();
  let widescreen = false;
  const lookTarget = new THREE.Vector3(0, 1.05, 0);
  const hipWorld = new THREE.Vector3();

  const resize = (): void => {
    const w = ui.stage.clientWidth;
    const h = ui.stage.clientHeight;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloom.setSize(w, h);
    director.camera.aspect = w / Math.max(1, h);
    director.camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener("resize", resize);

  const applyTime = (t: number, dt: number, fromSeek: boolean): void => {
    time = Math.max(0, Math.min(DURATION, t));
    const pose = animator.sample(time);
    animator.apply(rig, pose);
    cloth.update(rig.sockets.hip, rig.sockets.head, fromSeek ? 1 / 30 : dt);
    dojo.update(time, fromSeek ? 1 / 30 : dt);
    boards.sync(time, boardBreaks());
    vfx.setSmear(time < smearUntil);
    vfx.update(fromSeek ? 1 / 60 : dt, rig.sockets);
    rig.sockets.hip.getWorldPosition(hipWorld);
    lookTarget.set(hipWorld.x, hipWorld.y + 0.2, hipWorld.z);
    director.update(time, dt, lookTarget);
    if (controls.enabled) controls.update();
    ui.scrubber.value = String(time);
    ui.timeNow.textContent = formatTime(time);
    ui.act.textContent = actAt(time).title;
    ui.move.textContent = moveAt(time);
    ui.stage.classList.toggle("cinematic", time > 0.4 && time < 59.4);
    ui.flash.classList.toggle("on", vfx.flashing);
    if (time > 1.2) ui.title.classList.add("hidden");
  };

  const fireEvents = (prev: number, next: number): void => {
    EVENTS.forEach((ev, i) => {
      if (fired.has(i)) return;
      if (ev.t > prev && ev.t <= next) {
        fired.add(i);
        if (ev.type === "whoosh" || ev.type === "impact" || ev.type === "wood" || ev.type === "step" || ev.type === "gong") {
          audio.play(ev.type, ev.strength ?? 1);
        }
        if (ev.type === "hitstop") hitstop = ev.duration ?? 0.08;
        if (ev.type === "shake") director.addShake(ev.strength ?? 0.5);
        if (ev.type === "smear") smearUntil = ev.t + (ev.duration ?? 0.25);
        if (ev.type === "speedlines" && next - ev.t < (ev.duration ?? 0.28)) {
          vfx.triggerSpeedLines(director.camera, (ev.duration ?? 0.28) - (next - ev.t));
        }
        if (ev.type === "flash" && next - ev.t < 0.08) vfx.triggerFlash(3);
        if (ev.type === "slowmo") slowmoUntil = ev.t + (ev.duration ?? 1.6);
        if ((ev.type === "shockwave" || ev.type === "impact" || ev.type === "wood") && next - ev.t < 0.35) {
          const at = new THREE.Vector3();
          rig.sockets.fistR.getWorldPosition(at);
          if (ev.type === "wood") at.set(0, 1.2, 0.95);
          vfx.triggerImpact(at, ev.strength ?? 0.8);
        }
        if (ev.type === "break" && ev.target) {
          const pos = boards.breakBoard(ev.target, ev.t);
          const remain = 1.6 - (next - ev.t);
          if (pos && remain > 0.05) vfx.spawnDebris(pos, 14, 0xc99558, remain);
        }
        if (ev.type === "title") ui.title.classList.remove("hidden");
      }
    });
  };

  const seek = (t: number): void => {
    const target = Math.max(0, Math.min(DURATION, t));
    fired = new Set();
    vfx.reset();
    boards.reset();
    cloth.reset(rig.sockets.hip, rig.sockets.head);
    hitstop = 0;
    smearUntil = 0;
    slowmoUntil = 0;
    audio.reset(target);
    applyTime(0, 1 / 60, true);
    fireEvents(-0.001, target);
    applyTime(target, 1 / 60, true);
    if (target <= 1.2) ui.title.classList.remove("hidden");
  };

  const play = async (): Promise<void> => {
    await audio.unlock();
    if (time >= DURATION - 0.02) seek(0);
    playing = true;
    ui.play.textContent = "Pause";
    ui.title.classList.add("hidden");
  };

  const pause = (): void => {
    playing = false;
    ui.play.textContent = "Play";
  };

  bindChrome(ui, {
    onPlay: () => {
      if (playing) pause();
      else void play();
    },
    onReplay: () => {
      seek(0);
      void play();
    },
    onMute: () => {
      audio.setMuted(!audio.isMuted);
      ui.mute.textContent = audio.isMuted ? "Unmute" : "Mute";
      ui.mute.classList.toggle("active", audio.isMuted);
    },
    onAspect: () => {
      widescreen = !widescreen;
      ui.stage.classList.toggle("wide", widescreen);
      ui.aspect.textContent = widescreen ? "16:9" : "9:16";
      resize();
    },
    onFull: () => {
      if (!document.fullscreenElement) void ui.stage.requestFullscreen();
      else void document.exitFullscreen();
    },
    onOrbit: () => {
      director.freeOrbit = !director.freeOrbit;
      controls.enabled = director.freeOrbit;
      ui.orbit.classList.toggle("active", director.freeOrbit);
    },
    onScrub: (t) => {
      pause();
      seek(t);
    },
  });

  cloth.reset(rig.sockets.hip, rig.sockets.head);
  applyTime(0, 1 / 60, true);

  const tick = (now: number): void => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (playing) {
      if (hitstop > 0) {
        hitstop -= dt;
      } else {
        const prev = time;
        const next = Math.min(DURATION, time + dt);
        fireEvents(prev, next);
        applyTime(next, dt, false);
        audio.update(time, true, time < slowmoUntil);
        if (time >= DURATION) pause();
      }
      if (hitstop > 0) {
        applyTime(time, dt, false);
      }
    } else {
      applyTime(time, dt, false);
      audio.update(time, false, false);
    }
    composer.render();
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  window.__stickman = {
    ready: true,
    seek,
    play: () => {
      void play();
    },
    pause,
    time: () => time,
    errors,
  };
}
