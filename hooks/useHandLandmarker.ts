import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { useTreeStore } from '../stores/useTreeStore';

export const useHandLandmarker = (videoRef: React.RefObject<HTMLVideoElement>) => {
  const [isReady, setIsReady] = useState(false);
  const handLandmarkerRef = useRef<HandLandmarker | null>(null);
  const requestRef = useRef<number | null>(null);

  const victoryFrames = useRef(0);
  const fistFrames = useRef(0);
  const lastAction = useRef(0);

  // 自动轮播定时器
  const autoPlayTimer = useRef<number | null>(null);
  // 自动切换间隔，单位毫秒，3000=3秒一张，可自行修改
  const AUTO_INTERVAL = 3000;

  const openPalmFrames = useRef(0);
  const closedFistFrames = useRef(0);
  const treeCooldown = useRef(0);
  const lastTreeState = useRef<number>(1.0);
  const REQUIRED_CMD_FRAME = 4;
  const CMD_COOLDOWN_MS = 400;

  useEffect(() => {
    const init = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
        );
        handLandmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 1
        });
        setIsReady(true);
      } catch (e) {
        console.error("MediaPipe Init Error:", e);
      }
    };
    init();
  }, []);

  // 开启自动轮播
  const startAutoSlide = () => {
    const store = useTreeStore.getState();
    const n = store.photos.length;
    if (autoPlayTimer.current) return;
    autoPlayTimer.current = window.setInterval(() => {
      const s = useTreeStore.getState();
      if (s.focusedPhotoIndex !== null) {
        const cur = s.focusedPhotoIndex;
        s.setFocusedPhotoIndex((cur + 1) % n);
      }
    }, AUTO_INTERVAL);
  };

  // 停止自动轮播
  const stopAutoSlide = () => {
    if (autoPlayTimer.current !== null) {
      clearInterval(autoPlayTimer.current);
      autoPlayTimer.current = null;
    }
  };

  const predict = () => {
    if (!videoRef.current || !handLandmarkerRef.current || videoRef.current.readyState < 2) {
      requestRef.current = requestAnimationFrame(predict);
      return;
    }

    const now = performance.now();
    const results = handLandmarkerRef.current.detectForVideo(videoRef.current, now);
    const store = useTreeStore.getState();
    const { focusedPhotoIndex } = store;

    // 弹窗关闭，停止自动播放
    if (focusedPhotoIndex === null) {
      stopAutoSlide();
    }

    if (results.landmarks.length > 0) {
      store.setIsGestureActive(true);
      const landmarks = results.landmarks[0];
      const wrist = landmarks[0];

      const isFingerExtended = (tip: number, pip: number) => {
        const t = landmarks[tip];
        const p = landmarks[pip];
        const distTip = Math.hypot(t.x - wrist.x, t.y - wrist.y);
        const distPip = Math.hypot(p.x - wrist.x, p.y - wrist.y);
        return distTip > distPip * 1.12;
      };

      const fIndex = isFingerExtended(8, 6);
      const fMid = isFingerExtended(12, 10);
      const fRing = isFingerExtended(16, 14);
      const fPinky = isFingerExtended(20, 18);

      const isOpenPalm = [fIndex, fMid, fRing, fPinky].filter(Boolean).length >= 3;
      const isRealFist = !fIndex && !fMid && !fRing && !fPinky;

      if (isOpenPalm) {
        openPalmFrames.current += 1;
        closedFistFrames.current = 0;
      } else if (isRealFist) {
        closedFistFrames.current += 1;
        openPalmFrames.current = 0;
      } else {
        openPalmFrames.current = 0;
        closedFistFrames.current = 0;
      }

      // 树手势逻辑
      if (now > treeCooldown.current) {
        if (openPalmFrames.current >= REQUIRED_CMD_FRAME && lastTreeState.current !== 0.0) {
          store.setInteractionStrength(0.0);
          lastTreeState.current = 0.0;
          treeCooldown.current = now + CMD_COOLDOWN_MS;
          openPalmFrames.current = 0;
        }
        if (closedFistFrames.current >= REQUIRED_CMD_FRAME && lastTreeState.current !== 1.0) {
          store.setInteractionStrength(1.0);
          lastTreeState.current = 1.0;
          treeCooldown.current = now + CMD_COOLDOWN_MS;
          closedFistFrames.current = 0;
        }
      }

      // 手部视差，移动手晃动树
      const middleBase = landmarks[9];
      const px = (middleBase.x - 0.5) * 2;
      const py = (middleBase.y - 0.5) * 2;
      store.setCameraParallax(-px, -py);

      const d2 = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
      const ext = (tip: number, pip: number) => d2(landmarks[tip], wrist) > d2(landmarks[pip], wrist) * 1.15;
      const i8 = ext(8, 6);
      const i12 = ext(12, 10);
      const i16 = ext(16, 14);
      const i20 = ext(20, 18);

      const isVictory = i8 && i12 && !i16 && !i20;
      const isFistGesture = !i8 && !i12 && !i16 && !i20;

      victoryFrames.current = isVictory ? victoryFrames.current + 1 : 0;
      fistFrames.current = isFistGesture ? fistFrames.current + 1 : 0;

      const g = useTreeStore.getState();
      const n = g.photos.length;

      // 比耶打开照片弹窗，打开后启动自动轮播
      if (g.focusedPhotoIndex === null) {
        if (victoryFrames.current >= 8 && n > 0 && now - lastAction.current > 1200) {
          g.setFocusedPhotoIndex(g.featuredPhotoIndex % n);
          lastAction.current = now;
          victoryFrames.current = 0;
          startAutoSlide(); // ✅打开弹窗，开启自动播放
        }
      } else {
        // 握拳关闭弹窗，关闭时停止定时器
        if (fistFrames.current >= 8 && now - lastAction.current > 800) {
          stopAutoSlide();
          g.setFocusedPhotoIndex(null);
          lastAction.current = now;
          fistFrames.current = 0;
        }
      }
    } else {
      // 手离开画面
      store.setIsGestureActive(false);
      store.setCameraParallax(0, 0);
    }

    requestRef.current = requestAnimationFrame(predict);
  };

  useEffect(() => {
    if (isReady) {
      requestRef.current = requestAnimationFrame(predict);
    }
    return () => {
      // 组件销毁，清理定时器和动画帧，防止内存泄漏
      stopAutoSlide();
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [isReady]);

  return isReady;
};
