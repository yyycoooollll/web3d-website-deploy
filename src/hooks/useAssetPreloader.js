'use client';

import { useState, useEffect, useRef } from 'react';

// ====== 临界资产：首个场景必需，必须全部加载完才放行 ======
const CRITICAL_ASSETS = [
  '/models/head.glb',          // 启动页 3D 粒子人头
  '/map.png',                  // 溶解地图
  '/noise.png',                // 溶解噪波
  '/noise2.png',               // 文字消散噪波
  '/frame.png',                // 启动页边框
  '/fonts/ZiYueYingYinSong-2.ttf',  // 中文字体
  '/fonts/Signatura-Monoline-3.ttf', // 签名字体
  '/audio/bgm_main.m4a',       // 背景音乐
  '/audio/multimedia_button_click_018.mp3', // 点击音效
  '/icons/headphone.png',      // 耳机图标
];

// ====== 后台资产：静默预热 HTTP 缓存，不阻塞交互 ======
const BACKGROUND_ASSETS = [
  '/models/door.glb',
  '/models/altar.glb',
  '/models/Shrine%20Room.glb',
  '/models/scene2.glb',
  '/models/hometown.glb',
  '/models/door.splat',
  '/models/hometown.splat',
  '/texture/water_normal.jpg',
  '/depth/video1_vis.mp4',
  '/depth/jimeng_vis.mp4',
  '/depth/video-depth_vis.mp4',
  '/depth/video-color.mp4',
  '/depth/circle_vis.mp4',
  '/depth/circle_src.mp4',
  '/demo1.mp4',
  '/audio/female_cough.mp3',
  '/audio/crying%20sound.mp3',
  '/audio/rain.mp3',
  '/audio/paper%20turn.mp3',
  '/audio/enter1.mp3',
  '/audio/bgm_door2.mp3',
  '/audio/bgm_scene2.mp3',
  '/audio/night-insects.mp3',
];

const POOL_SIZE = 2; // 低并发，避免网络/渲染争抢

/**
 * 资源预加载 Hook
 * - 临界资产：用 fetch 触发下载到浏览器 HTTP 缓存，不吞 Blob
 * - 后台资产：临界完成后静默预热
 * - 进度更新节流到 300ms 一次，避免高频 setState 导致 Canvas 重渲染掉帧
 */
export default function useAssetPreloader({ enabled = true } = {}) {
  const [criticalLoaded, setCriticalLoaded] = useState(0);
  const criticalTotal = CRITICAL_ASSETS.length;
  const startedRef = useRef(false);
  const abortedRef = useRef(false);
  const countRef = useRef(0);
  const lastUpdateRef = useRef(0);
  const pendingRef = useRef(false);

  const progress = criticalTotal > 0 ? Math.round((criticalLoaded / criticalTotal) * 100) : 100;
  const complete = criticalLoaded >= criticalTotal;

  useEffect(() => {
    if (!enabled || startedRef.current) return;
    startedRef.current = true;
    abortedRef.current = false;
    countRef.current = 0;
    lastUpdateRef.current = 0;
    pendingRef.current = false;

    // 节流更新：最多 300ms 一次，避免每次 fetch 完成都触发 Layout 重渲染
    const scheduleUpdate = () => {
      if (pendingRef.current) return;
      const now = Date.now();
      const elapsed = now - lastUpdateRef.current;
      const isLast = countRef.current >= criticalTotal;

      if (isLast || elapsed >= 300) {
        lastUpdateRef.current = now;
        pendingRef.current = false;
        setCriticalLoaded(countRef.current);
      } else {
        pendingRef.current = true;
        setTimeout(() => {
          pendingRef.current = false;
          lastUpdateRef.current = Date.now();
          setCriticalLoaded(countRef.current);
        }, 300 - elapsed);
      }
    };

    // --- Phase 1: 临界资产 ---
    const runPool = async (urls, onDone) => {
      const list = [...urls];
      let cursor = 0;
      const worker = async () => {
        while (cursor < list.length && !abortedRef.current) {
          const idx = cursor;
          cursor += 1;
          try {
            // 只触发下载到浏览器缓存，不把 body 读进 JS 内存
            await fetch(list[idx], { cache: 'force-cache' });
          } catch { /* 忽略 */ }
          if (!abortedRef.current && onDone) onDone();
        }
      };
      const workers = [];
      for (let i = 0; i < POOL_SIZE; i++) workers.push(worker());
      await Promise.all(workers);
    };

    runPool(CRITICAL_ASSETS, () => {
      countRef.current += 1;
      scheduleUpdate();
    }).then(() => {
      // Phase 2: 后台资产（不追踪，静默下载到缓存）
      if (!abortedRef.current) {
        runPool(BACKGROUND_ASSETS, null);
      }
    });

    return () => { abortedRef.current = true; };
  }, [enabled]);

  return { progress, complete };
}
