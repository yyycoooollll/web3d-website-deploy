'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

// ---- 需要预加载的全部资源清单 ----
const ASSET_MANIFEST = [
  // === 3D 模型 (useGLTF 会用) ===
  '/models/head.glb',
  '/models/door.glb',
  '/models/altar.glb',
  '/models/Shrine%20Room.glb',
  '/models/scene2.glb',
  '/models/hometown.glb',
  // === 高斯泼溅 ===
  '/models/door.splat',
  '/models/hometown.splat',
  // === 纹理/贴图 ===
  '/map.png',
  '/noise.png',
  '/noise2.png',
  '/frame.png',
  '/texture/water_normal.jpg',
  // === 字体 ===
  '/fonts/ZiYueYingYinSong-2.ttf',
  '/fonts/Signatura-Monoline-3.ttf',
  // === 首屏音频 ===
  '/audio/bgm_main.m4a',
  '/audio/multimedia_button_click_018.mp3',
  // === 深度视频 ===
  '/depth/video1_vis.mp4',
  '/depth/jimeng_vis.mp4',
  '/depth/video-depth_vis.mp4',
  '/depth/video-color.mp4',
  '/depth/circle_vis.mp4',
  '/depth/circle_src.mp4',
  // === 演示视频 ===
  '/demo1.mp4',
  // === 剧情音效 ===
  '/audio/female_cough.mp3',
  '/audio/crying sound.mp3',
  '/audio/rain.mp3',
  '/audio/paper turn.mp3',
  '/audio/enter1.mp3',
  '/audio/bgm_door2.mp3',
  '/audio/bgm_scene2.mp3',
  '/audio/night-insects.mp3',
  // === 剧情图片 ===
  '/icons/headphone.png',
];

const BATCH_SIZE = 4; // 并发数，避免压垮浏览器

/**
 * 通用资源预加载 Hook
 *
 * - 用 fetch 把资源下载到浏览器 HTTP 缓存
 * - 分批并发，追踪完成数/总数
 * - 返回 { progress (0-100), loaded, total, complete }
 */
export default function useAssetPreloader({ enabled = true, extraUrls = [] } = {}) {
  const allUrls = [...ASSET_MANIFEST, ...extraUrls];
  const [loaded, setLoaded] = useState(0);
  const total = allUrls.length;
  const startedRef = useRef(false);
  const abortedRef = useRef(false);

  const progress = total > 0 ? Math.round((loaded / total) * 100) : 100;
  const complete = loaded >= total;

  const doPreload = useCallback(async () => {
    if (startedRef.current || abortedRef.current || total === 0) return;
    startedRef.current = true;

    const urls = [...allUrls];
    let count = 0;

    const loadOne = async (url) => {
      if (abortedRef.current) return;
      try {
        // fetch 会把响应体下载到浏览器缓存，后续 useGLTF / Audio / img 直接命中
        const resp = await fetch(url, { cache: 'force-cache' });
        if (resp.ok) {
          // 消费 body 确保完整下载
          await resp.blob();
        }
      } catch {
        // 个别资源失败不阻塞整体流程
      }
      if (!abortedRef.current) {
        count += 1;
        setLoaded(count);
      }
    };

    // 分批并发
    for (let i = 0; i < urls.length; i += BATCH_SIZE) {
      if (abortedRef.current) break;
      const batch = urls.slice(i, i + BATCH_SIZE);
      await Promise.all(batch.map(loadOne));
    }
  }, [total, allUrls]);

  useEffect(() => {
    if (!enabled) return;
    doPreload();
    return () => { abortedRef.current = true; };
  }, [enabled, doPreload]);

  return { progress, loaded, total, complete };
}
