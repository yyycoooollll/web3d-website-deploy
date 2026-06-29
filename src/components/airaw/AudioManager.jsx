'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';

const trackConfig = {
  main: 'https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/audio/bgm_main.m4a',
  door: 'https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/audio/bgm_door2.mp3',
  scene2: 'https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/audio/bgm_scene2.mp3',
};

export default function AudioManager({ bgmStage, audioUnlocked = false }) {
  const audios = useRef({});
  const mainReadyRef = useRef(false);
  const fadeRafs = useRef({});

  useEffect(() => {
    // 只初始化 door / scene2，main 由 Layout 在用户手势中预创建
    Object.entries(trackConfig).forEach(([key, src]) => {
      if (key === 'main') return; // main 由 Layout 管理

      const audio = new Audio(src);
      audio.volume = 0;
      audio.loop = true;

      // 无缝循环：在结束前 0.3s 重置到开头，避免 mp3 末尾静音间隙
      let loopTimeout = null;
      audio.addEventListener('timeupdate', () => {
        if (!audios.current[key]?.shouldBePlaying) return;
        const remaining = audio.duration - audio.currentTime;
        if (remaining > 0 && remaining < 0.3 && !loopTimeout) {
          loopTimeout = setTimeout(() => {
            if (audios.current[key]?.shouldBePlaying) {
              audio.currentTime = 0;
            }
            loopTimeout = null;
          }, remaining * 1000);
        }
      });

      audios.current[key] = {
        instance: audio,
        shouldBePlaying: false,
      };

      // 将 door 音频暴露到 window，供 MemoryPointsScene 直接控制音量
      if (key === 'door') {
        window.__doorBgmAudio = audio;
      }
    });

    return () => {
      Object.values(fadeRafs.current).forEach((id) => {
        if (id) cancelAnimationFrame(id);
      });
      Object.values(audios.current).forEach(({ instance }) => {
        // 不清理 Layout 预创建的 main 实例
        if (instance !== window.__mainBgmAudio) {
          instance.pause();
          instance.src = '';
        }
      });
    };
  }, []);

  // 接管 Layout 预创建的 main 轨
  useEffect(() => {
    if (!audioUnlocked) return;

    const preCreated = window.__mainBgmAudio;
    if (preCreated && !mainReadyRef.current) {
      audios.current.main = {
        instance: preCreated,
        shouldBePlaying: true,
      };
      mainReadyRef.current = true;
    }
  }, [audioUnlocked]);

  useEffect(() => {
    if (!bgmStage || !mainReadyRef.current) return;

    const targetTrackKey = trackConfig[bgmStage] ? bgmStage : 'main';

    Object.keys(audios.current).forEach((key) => {
      const track = audios.current[key];
      const audio = track.instance;

      if (key === targetTrackKey && track.shouldBePlaying) return;

      if (key === targetTrackKey) {
        track.shouldBePlaying = true;
        audio.currentTime = 0;
        audio.play().catch(() => { });

        const targetVol = audio._storyTargetVolume ?? 1;
        gsap.to(audio, {
          volume: targetVol,
          duration: 3,
          ease: 'power2.inOut',
        });
      } else {
        track.shouldBePlaying = false;

        // 取消该音轨上正在跑的旧淡出动画
        if (fadeRafs.current[key]) {
          cancelAnimationFrame(fadeRafs.current[key]);
          fadeRafs.current[key] = null;
        }

        // 手动渐进淡出
        const startVolume = audio.volume;
        const startTime = Date.now();
        const duration = key === 'door' ? 6000 : 4000;
        const fadeStep = () => {
          const elapsed = Date.now() - startTime;
          const progress = Math.min(elapsed / duration, 1);
          audio.volume = startVolume * (1 - progress);
          if (progress < 1) {
            fadeRafs.current[key] = requestAnimationFrame(fadeStep);
          } else {
            audio.volume = 0;
            fadeRafs.current[key] = null;
            if (!audios.current[key]?.shouldBePlaying) {
              audio.pause();
            }
          }
        };
        fadeRafs.current[key] = requestAnimationFrame(fadeStep);
      }
    });
  }, [bgmStage]);

  return null;
}
