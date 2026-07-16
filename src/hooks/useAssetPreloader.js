'use client';

import { useState, useEffect, useRef } from 'react';

// ---- 需要预加载的全部资源清单 ----
const ASSET_MANIFEST = [
  '/models/head.glb',
  '/models/door.glb',
  '/models/altar.glb',
  '/models/Shrine%20Room.glb',
  '/models/scene2.glb',
  '/models/hometown.glb',
  '/models/door.splat',
  '/models/hometown.splat',
  '/map.png',
  '/noise.png',
  '/noise2.png',
  '/frame.png',
  '/texture/water_normal.jpg',
  '/fonts/ZiYueYingYinSong-2.ttf',
  '/fonts/Signatura-Monoline-3.ttf',
  '/audio/bgm_main.m4a',
  '/audio/multimedia_button_click_018.mp3',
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
  '/icons/headphone.png',
];

const POOL_SIZE = 6; // 并发工作线程数

/**
 * 资源预加载 Hook — 并发池模式
 * 6 个 worker 同时从队列取 URL 下载，每完成一个立即刷新进度
 */
export default function useAssetPreloader({ enabled = true, extraUrls = [] } = {}) {
  const allUrls = [...ASSET_MANIFEST, ...extraUrls];
  const [loaded, setLoaded] = useState(0);
  const total = allUrls.length;
  const startedRef = useRef(false);
  const abortedRef = useRef(false);
  const countRef = useRef(0);

  const progress = total > 0 ? Math.round((loaded / total) * 100) : 100;
  const complete = loaded >= total;

  useEffect(() => {
    if (!enabled || startedRef.current || total === 0) return;
    startedRef.current = true;
    abortedRef.current = false;
    countRef.current = 0;

    const urls = [...allUrls];
    let cursor = 0;

    const loadOne = async () => {
      // 每个 worker 循环从共享队列取任务
      while (cursor < urls.length && !abortedRef.current) {
        const idx = cursor;
        cursor += 1;
        const url = urls[idx];
        try {
          const resp = await fetch(url, { cache: 'force-cache' });
          if (resp.ok) await resp.blob();
        } catch { /* 单个失败不阻塞 */ }
        if (!abortedRef.current) {
          countRef.current += 1;
          setLoaded(countRef.current);
        }
      }
    };

    // 启动 POOL_SIZE 个并发 worker
    const workers = [];
    for (let i = 0; i < POOL_SIZE; i++) {
      workers.push(loadOne());
    }

    return () => { abortedRef.current = true; };
  }, [enabled, total]);

  return { progress, loaded, total, complete };
}
