'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import gsap from 'gsap';
import AudioManager from '@/components/airaw/AudioManager';
import DepthVideoPointCloud from '@/components/airaw/DepthVideoPointCloud';
import GLBWalkScene from '@/components/airaw/GLBWalkScene';
import MemoryPointsScene from '@/components/airaw/MemoryPointsScene';
import ActionHint from '@/components/airaw/ActionHint';
import MouseSwayPrompt from '@/components/airaw/MouseSwayPrompt';
import ExplorationProgress from '@/components/airaw/ExplorationProgress';
import OperationGuide from '@/components/airaw/OperationGuide';
import AltarModel from '@/components/airaw/AltarModel';
import { Canvas } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { useControls, LevaPanel, useCreateStore } from 'leva';

function AltarDebugView() {
  const levaStore = useCreateStore();
  const { altarPos, altarRot, altarScale, lightIntensity } = useControls('Altar 调试', {
    altarPos: { value: [0.35, -1.14, -0.75], step: 0.05 },
    altarRot: { value: [-2, -38, 0], step: 1 },
    altarScale: { value: 0.7, min: 0.1, max: 5, step: 0.05 },
    lightIntensity: { value: 6.9, min: 0.5, max: 15, step: 0.1 },
  }, { store: levaStore });

  return (
    <>
      <color attach="background" args={['#000000']} />
      <ambientLight intensity={lightIntensity * 0.4} />
      <pointLight position={[3, 4, 5]} intensity={lightIntensity} color="#fff2c9" />
      <AltarModel position={altarPos} rotation={altarRot.map(v => v * Math.PI / 180)} scale={altarScale} enablePick />
      <Html fullscreen style={{ pointerEvents: 'none' }}>
        <div style={{ position: 'absolute', top: 0, right: 0, zIndex: 99999, width: 320, height: '100vh', pointerEvents: 'auto' }}>
          <LevaPanel store={levaStore} fill flat />
        </div>
      </Html>
    </>
  );
}
import useSceneStore from '@/store/sceneStore';

const CIRCLE_DEPTH_PARAMS = {
  fogNear: 26,
  fogFar: 143,
  fogDensity: 0.61,
  depthCullMin: 0.15,
  depthCullMax: 0.57,
  edgeFeatherRange: 0.32,
  enableDepthCull: false,
  enableEdgeMask: true,
};


export default function AIRawScene() {
  const PRIMARY_DEPTH_VIDEO_SRC = 'https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/depth/video1_vis.mp4';
  const JIMENG_DEPTH_VIDEO_SRC = 'https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/depth/jimeng_vis.mp4';
  const VIDEO_DEPTH_VIDEO_SRC = 'https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/depth/video-depth_vis.mp4';
  const VIDEO_COLOR_VIDEO_SRC = 'https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/depth/video-color.mp4';
  const CIRCLE_DEPTH_VIDEO_SRC = 'https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/depth/circle_vis.mp4';
  const CIRCLE_COLOR_VIDEO_SRC = 'https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/depth/circle_src.mp4';

  const videoRef = useRef(null);
  const transitionTimerRef = useRef(null);
  const depthTimerRef = useRef(null);
  const depthTransitionTimerRef = useRef(null);
  const depthVideoRef = useRef(null);
  const lastIntroTimeRef = useRef(0);
  const [scene, setScene] = useState('intro');
  const [whiteOverlay, setWhiteOverlay] = useState(0);
  const [allowEnter, setAllowEnter] = useState(false);
  const [isIntroDone, setIsIntroDone] = useState(false);
  const [showChapter1, setShowChapter1] = useState(false);
  const [showDepthText, setShowDepthText] = useState(false);
  const [showDepthText2, setShowDepthText2] = useState(false);
  const [jimengTextStage, setJimengTextStage] = useState(0);
  const [videoError, setVideoError] = useState(null);
  const [currentDepthVideo, setCurrentDepthVideo] = useState(PRIMARY_DEPTH_VIDEO_SRC);
  const [isDepthTransitioning, setIsDepthTransitioning] = useState(false);
  const jimengTextTimersRef = useRef([]);
  const [videoDepthTextStage, setVideoDepthTextStage] = useState(0);
  const [videoDepthNarrationFadeOut, setVideoDepthNarrationFadeOut] = useState(false);
  const videoDepthTextTimersRef = useRef([]);
  const [circleTextStage, setCircleTextStage] = useState(0);
  const [circleNarrationFadeOut, setCircleNarrationFadeOut] = useState(false);
  const circleTextTimersRef = useRef([]);
  const circleDissolveTimerRef = useRef(null);
  const [isGlbSceneReady, setIsGlbSceneReady] = useState(false);
  const [showChapter2, setShowChapter2] = useState(false);
  const [showChapter3, setShowChapter3] = useState(false);
  const [debugAltar, setDebugAltar] = useState(false);
  const [currentChapter, setCurrentChapter] = useState('chapter1');
  const [stage, setStage] = useState('chapter1'); // 'chapter1' | 'chapter2' | 'chapter2_splat'
  const [memoryStage, setMemoryStage] = useState('chapter2'); // 'chapter2' | 'pointCloud'
  const [pointCloudStage, setPointCloudStage] = useState('door'); // 'door' | 'scene2'
  const audioUnlocked = useSceneStore((s) => s.audioUnlocked);
  const unlockedNodes = useSceneStore((s) => s.unlockedNodes);

  const bgmStage = useMemo(() => {
    if (memoryStage === 'pointCloud') return pointCloudStage;
    return 'main';
  }, [memoryStage, pointCloudStage]);

  const triggerSplashReset = useSceneStore((s) => s.triggerSplashReset);

  const resetToIntro = () => {
    // 回到网页最开始：触发 Layout 级别的 splash 重置
    triggerSplashReset();
  };

  const resetToChapter1 = () => {
    if (document.pointerLockElement) document.exitPointerLock();
    setCurrentChapter('chapter1');
    setScene('intro');
    setStage('chapter1');
    setMemoryStage('chapter2');
    setPointCloudStage('door');
    setShowChapter2(false);
    setShowChapter3(false);
    setIsDepthTransitioning(false);
    setShowDepthText(false);
    setShowDepthText2(false);
    setCircleTextStage(0);
    setCircleNarrationFadeOut(false);
    setCurrentDepthVideo(PRIMARY_DEPTH_VIDEO_SRC);
    setShowChapter1(true);
    setIsIntroDone(true);
    if (depthTransitionTimerRef.current !== null) {
      window.clearTimeout(depthTransitionTimerRef.current);
      depthTransitionTimerRef.current = null;
    }
  };

  const resetToChapter2 = () => {
    if (document.pointerLockElement) document.exitPointerLock();
    setCurrentChapter('chapter2');
    setScene('depth');
    setStage('chapter2');
    setMemoryStage('chapter2');
    setPointCloudStage('door');
    setShowChapter2(true);
    setShowChapter3(false);
    setIsDepthTransitioning(false);
    setShowDepthText(false);
    setShowDepthText2(false);
    setCircleTextStage(0);
    setCircleNarrationFadeOut(false);
    setCurrentDepthVideo(CIRCLE_DEPTH_VIDEO_SRC);
    useSceneStore.getState().unlockNode('chapter2_shown');
    if (depthTransitionTimerRef.current !== null) {
      window.clearTimeout(depthTransitionTimerRef.current);
      depthTransitionTimerRef.current = null;
    }
  };

  const resetToChapter3 = () => {
    if (document.pointerLockElement) document.exitPointerLock();
    setCurrentChapter('chapter3');
    setScene('depth');
    setStage('chapter2');
    setMemoryStage('chapter2');
    setPointCloudStage('door');
    setShowChapter2(false);
    setShowChapter3(true);
    setCircleTextStage(0);
    setCircleNarrationFadeOut(false);
    setIsDepthTransitioning(false);
    setCurrentDepthVideo(CIRCLE_DEPTH_VIDEO_SRC);
    useSceneStore.getState().unlockNode('chapter3_reached');
    if (depthTransitionTimerRef.current !== null) {
      window.clearTimeout(depthTransitionTimerRef.current);
      depthTransitionTimerRef.current = null;
    }
  };

  // 当 circle 第二句出现后 2 秒触发深度视频的粒子溶解效果
  useEffect(() => {
    if (circleDissolveTimerRef.current !== null) {
      window.clearTimeout(circleDissolveTimerRef.current);
      circleDissolveTimerRef.current = null;
    }

    if (circleTextStage === 2) {
      circleDissolveTimerRef.current = window.setTimeout(() => {
        if (depthVideoRef.current && typeof depthVideoRef.current.triggerDissolve === 'function') {
          try {
            depthVideoRef.current.triggerDissolve();
          } catch (e) {
            // 忽略调用错误
          }
        }
      }, 2000);
    }

    return () => {
      if (circleDissolveTimerRef.current !== null) {
        window.clearTimeout(circleDissolveTimerRef.current);
        circleDissolveTimerRef.current = null;
      }
    };
  }, [circleTextStage]);
  const [depthParams] = useState({
    fogNear: 18,
    fogFar: 139,
    fogDensity: 0.66,
    depthCullMin: 0.0,
    depthCullMax: 0.61,
    edgeFeatherRange: 0.01,
    enableDepthCull: true,
    enableEdgeMask: true,
  });
  const [jimengParams, setJimengParams] = useState({
    fogNear: 30,
    fogFar: 80,
    fogDensity: 0.37,
    depthCullMin: 0.0,
    depthCullMax: 1.0,
    edgeFeatherRange: 0.3,
    enableDepthCull: true,
    enableEdgeMask: true,
  });
  const circleParams = CIRCLE_DEPTH_PARAMS;

  const isPrimaryDepthVideo = currentDepthVideo === PRIMARY_DEPTH_VIDEO_SRC;
  const isJimengDepthVideo = currentDepthVideo === JIMENG_DEPTH_VIDEO_SRC;
  const isVideoDepthVideo = currentDepthVideo === VIDEO_DEPTH_VIDEO_SRC;
  const isCircleDepthVideo = currentDepthVideo === CIRCLE_DEPTH_VIDEO_SRC;

  const clearJimengTextTimers = () => {
    jimengTextTimersRef.current.forEach((timerId) => {
      window.clearTimeout(timerId);
    });
    jimengTextTimersRef.current = [];
  };

  const clearVideoDepthTextTimers = () => {
    videoDepthTextTimersRef.current.forEach((timerId) => {
      window.clearTimeout(timerId);
    });
    videoDepthTextTimersRef.current = [];
  };

  const [narrationFadeOut, setNarrationFadeOut] = useState(false);

  useEffect(() => {
    setIsIntroDone(true);
    setShowChapter1(true);
    setCurrentChapter('chapter1');
    useSceneStore.getState().unlockNode('intro_shown');

    return () => {
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
      if (depthTimerRef.current !== null) {
        window.clearTimeout(depthTimerRef.current);
      }
    };
  }, []);

  // try to unmute and play chapter background video (may be blocked by autoplay policies)
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    try {
      vid.muted = false;
      vid.play().catch(() => {
        // autoplay blocked; will require user interaction
      });
    } catch (e) { }
  }, []);

  // allow entering next only after one loop of the background video has completed
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    const handleLoaded = () => {
      setAllowEnter(false);
      lastIntroTimeRef.current = 0;
    };
    const handleTime = () => {
      const dur = vid.duration || 0;
      const t = vid.currentTime || 0;
      // if we've reached the end region or the time wrapped (looped), allow enter
      if (dur > 0 && (t >= dur - 0.05 || t < lastIntroTimeRef.current)) {
        setAllowEnter(true);
      }
      lastIntroTimeRef.current = t;
    };
    vid.addEventListener('loadedmetadata', handleLoaded);
    vid.addEventListener('timeupdate', handleTime);
    return () => {
      vid.removeEventListener('loadedmetadata', handleLoaded);
      vid.removeEventListener('timeupdate', handleTime);
    };
  }, [currentDepthVideo]);

  useEffect(() => {
    if (scene === 'depth' && isPrimaryDepthVideo) {
      useSceneStore.getState().unlockNode('depth_primary');
      depthTimerRef.current = window.setTimeout(() => {
        setShowDepthText(true);
      }, 2000);

      const depthTimer2Ref = window.setTimeout(() => {
        setShowDepthText(false);
        setShowDepthText2(true);
      }, 5000);

      const depthAutoDissolveRef = window.setTimeout(() => {
        setShowDepthText(false);
        setShowDepthText2(false);
        if (depthVideoRef.current) {
          depthVideoRef.current.triggerDissolve();
        }
      }, 9000);

      return () => {
        window.clearTimeout(depthTimer2Ref);
        window.clearTimeout(depthAutoDissolveRef);
      };
    } else {
      setShowDepthText(false);
      setShowDepthText2(false);
      if (depthTimerRef.current !== null) {
        window.clearTimeout(depthTimerRef.current);
      }
    }

    return () => {
      if (depthTimerRef.current !== null) {
        window.clearTimeout(depthTimerRef.current);
      }
    };
  }, [scene, isPrimaryDepthVideo]);



  useEffect(() => {
    if (scene === 'depth' && isPrimaryDepthVideo) {
      const dissolveCompleteTimer = window.setTimeout(() => {
        setCurrentDepthVideo(JIMENG_DEPTH_VIDEO_SRC);
        setShowDepthText(false);
        setShowDepthText2(false);
      }, 12500);

      return () => {
        window.clearTimeout(dissolveCompleteTimer);
      };
    }
  }, [scene, isPrimaryDepthVideo]);

  useEffect(() => {
    if (scene === 'depth' && isJimengDepthVideo) {
      // jimeng 段只保留手动点击切换，不再自动跳到 video-depth
      return;
    }
  }, [scene, isJimengDepthVideo]);

  useEffect(() => {
    // reset and prepare
    clearJimengTextTimers();
    setJimengTextStage(0);
    setNarrationFadeOut(false);

    if (scene !== 'depth' || !isJimengDepthVideo || isDepthTransitioning) {
      return undefined;
    }

    useSceneStore.getState().unlockNode('depth_jimeng');

    // Sequence timings
    const initialDelay = 2000; // before first line
    const hold = 4500; // each sentence hold time (4.5s)
    const fade = 800; // fade duration between lines

    // Schedule: show line1 -> hide -> show line2 -> hide -> show final (persist)
    const t0 = initialDelay;
    const timers = [];

    // show first line
    timers.push(window.setTimeout(() => setJimengTextStage(1), t0));
    // hide first line after hold
    timers.push(window.setTimeout(() => setJimengTextStage(0), t0 + hold));
    // show second line after fade
    timers.push(window.setTimeout(() => setJimengTextStage(2), t0 + hold + fade));
    // hide second line after its hold
    timers.push(window.setTimeout(() => setJimengTextStage(0), t0 + hold + fade + hold));
    // show final persistent line after fade
    timers.push(window.setTimeout(() => setJimengTextStage(3), t0 + hold + fade + hold + fade));

    jimengTextTimersRef.current = timers;

    return () => {
      clearJimengTextTimers();
      setNarrationFadeOut(false);
    };
  }, [scene, isJimengDepthVideo, isDepthTransitioning, currentDepthVideo]);

  const advanceToVideoDepth = () => {
    if (!isJimengDepthVideo || isDepthTransitioning) return;

    useSceneStore.getState().unlockNode('depth_video');
    setIsDepthTransitioning(true);
    setShowDepthText(false);
    setShowDepthText2(false);
    clearJimengTextTimers();

    // start fading out narration synchronized with dissolve (4s)
    setNarrationFadeOut(true);

    if (depthVideoRef.current) {
      depthVideoRef.current.triggerDissolve();
    }

    if (depthTransitionTimerRef.current !== null) {
      window.clearTimeout(depthTransitionTimerRef.current);
    }

    // 延迟 4 秒切换视频，同时在切换完成后彻底隐藏旁白并重置 fade 状态
    depthTransitionTimerRef.current = window.setTimeout(() => {
      setCurrentDepthVideo(VIDEO_DEPTH_VIDEO_SRC);
      setIsDepthTransitioning(false);
      setJimengTextStage(0);
      setNarrationFadeOut(false);
    }, 4000);
  };

  const advanceToCircle = () => {
    if (!isVideoDepthVideo || isDepthTransitioning) return;

    useSceneStore.getState().unlockNode('depth_circle');
    setIsDepthTransitioning(true);
    setShowDepthText(false);
    setShowDepthText2(false);
    clearVideoDepthTextTimers();

    // start fading out video-depth narration synchronized with dissolve (4s)
    setVideoDepthNarrationFadeOut(true);

    if (depthVideoRef.current) {
      depthVideoRef.current.triggerDissolve();
    }

    if (depthTransitionTimerRef.current !== null) {
      window.clearTimeout(depthTransitionTimerRef.current);
    }

    // 延迟 4 秒切换视频，同时在切换完成后彻底隐藏旁白并重置 fade 状态
    depthTransitionTimerRef.current = window.setTimeout(() => {
      setCurrentDepthVideo(CIRCLE_DEPTH_VIDEO_SRC);
      setIsDepthTransitioning(false);
      setVideoDepthTextStage(0);
      setVideoDepthNarrationFadeOut(false);
    }, 4000);
  };

  useEffect(() => {
    if (scene !== 'depth' || !isVideoDepthVideo) return;

    if (typeof window !== 'undefined' && typeof window.setDepthCloudParams === 'function') {
      window.setDepthCloudParams(depthParams);
    }
  }, [scene, isVideoDepthVideo, depthParams]);

  useEffect(() => {
    if (scene !== 'depth' || !isJimengDepthVideo) return;

    if (typeof window !== 'undefined' && typeof window.setDepthCloudParams === 'function') {
      window.setDepthCloudParams(jimengParams);
    }
  }, [scene, isJimengDepthVideo, jimengParams]);

  useEffect(() => {
    // Reset and prepare video-depth text sequence
    clearVideoDepthTextTimers();
    setVideoDepthTextStage(0);
    setVideoDepthNarrationFadeOut(false);

    if (scene !== 'depth' || !isVideoDepthVideo || isDepthTransitioning) {
      return undefined;
    }

    // Sequence timings (similar to jimeng)
    const initialDelay = 2000; // before first line
    const hold1 = 4000; // first sentence hold time (4s)
    const hold2 = 3000; // second sentence hold time (3s)
    const fade = 800; // fade duration between lines

    const t0 = initialDelay;
    const timers = [];

    // show first line
    timers.push(window.setTimeout(() => setVideoDepthTextStage(1), t0));
    // hide first line after hold
    timers.push(window.setTimeout(() => setVideoDepthTextStage(0), t0 + hold1));
    // show second line after fade
    timers.push(window.setTimeout(() => setVideoDepthTextStage(2), t0 + hold1 + fade));
    // hide second line after its hold
    timers.push(window.setTimeout(() => setVideoDepthTextStage(0), t0 + hold1 + fade + hold2));
    // show final persistent line after fade
    timers.push(window.setTimeout(() => setVideoDepthTextStage(3), t0 + hold1 + fade + hold2 + fade));

    videoDepthTextTimersRef.current = timers;

    return () => {
      clearVideoDepthTextTimers();
      setVideoDepthNarrationFadeOut(false);
    };
  }, [scene, isVideoDepthVideo, isDepthTransitioning]);

  useEffect(() => {
    // Reset and prepare circle text sequence
    circleTextTimersRef.current.forEach((t) => window.clearTimeout(t));
    circleTextTimersRef.current = [];
    if (circleDissolveTimerRef.current !== null) {
      window.clearTimeout(circleDissolveTimerRef.current);
      circleDissolveTimerRef.current = null;
    }
    setCircleTextStage(0);
    setCircleNarrationFadeOut(false);

    if (scene !== 'depth' || !isCircleDepthVideo || isDepthTransitioning) {
      return undefined;
    }

    const initialDelay = 3000; // 3s before first line
    const hold = 4000; // show first line for 4s
    const fade = 800; // fade duration

    const t0 = initialDelay;
    const timers = [];

    // show first line
    timers.push(window.setTimeout(() => setCircleTextStage(1), t0));
    // hide first line after hold
    timers.push(window.setTimeout(() => setCircleTextStage(0), t0 + hold));
    // show second line after fade
    timers.push(window.setTimeout(() => setCircleTextStage(2), t0 + hold + fade));

    circleTextTimersRef.current = timers;

    return () => {
      circleTextTimersRef.current.forEach((t) => window.clearTimeout(t));
      circleTextTimersRef.current = [];
      if (circleDissolveTimerRef.current !== null) {
        window.clearTimeout(circleDissolveTimerRef.current);
        circleDissolveTimerRef.current = null;
      }
      setCircleNarrationFadeOut(false);
    };
  }, [scene, isCircleDepthVideo, isDepthTransitioning]);

  const startTransition = () => {
    if (scene !== 'intro') return;
    setScene('transition');
    transitionTimerRef.current = window.setTimeout(() => {
      setScene('depth');
    }, 1200);
  };

  const enterGlbScene = () => {
    if (!isCircleDepthVideo || isDepthTransitioning || (!showChapter2 && !showChapter3)) return;
    const targetStage = showChapter3 ? 'scene2' : 'door';
    useSceneStore.getState().unlockNode(targetStage === 'scene2' ? 'scene2_entered' : 'door_entered');
    setIsDepthTransitioning(true);
    setStage('chapter2_splat');
    setMemoryStage('pointCloud');
    setPointCloudStage(targetStage);
    setShowChapter2(false);
    setShowChapter3(false);

    if (depthTransitionTimerRef.current !== null) {
      window.clearTimeout(depthTransitionTimerRef.current);
    }

    depthTransitionTimerRef.current = window.setTimeout(() => {
      setIsDepthTransitioning(false);
      setCircleTextStage(0);
      setCircleNarrationFadeOut(false);
    }, 650);
  };

  const openChapter2 = () => {
    if (!isCircleDepthVideo || isDepthTransitioning || showChapter2) return;
    useSceneStore.getState().unlockNode('chapter2_shown');
    setCurrentChapter('chapter2');
    setShowChapter2(true);
    setStage('chapter2');
  };

  const openChapter3 = () => {
    setShowChapter2(false);
    setShowChapter3(true);
  };

  // 暴露 Chapter3 入口给 MemoryPointsScene 空格键
  useEffect(() => {
    window.__enterChapter3 = () => {
      useSceneStore.getState().unlockNode('chapter3_reached');
      setCurrentChapter('chapter3');
      setMemoryStage('chapter2');
      setPointCloudStage('door');
      setShowChapter3(true);
    };
    return () => { window.__enterChapter3 = null; };
  }, []);

  const videoSrc = 'https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/demo1.mp4';
  const depthVideoSrc = currentDepthVideo;

  // 预加载所有深度视频，防止热更新后 video not found
  useEffect(() => {
    const videos = [
      PRIMARY_DEPTH_VIDEO_SRC,
      JIMENG_DEPTH_VIDEO_SRC,
      VIDEO_DEPTH_VIDEO_SRC,
      VIDEO_COLOR_VIDEO_SRC,
      CIRCLE_DEPTH_VIDEO_SRC,
      CIRCLE_COLOR_VIDEO_SRC,
    ];
    const elements = videos.map(src => {
      const el = document.createElement('video');
      el.preload = 'auto';
      el.muted = true;
      el.src = src;
      el.load();
      return el;
    });
    return () => elements.forEach(el => { el.src = ''; el.load(); });
  }, []);

  const handleVideoError = () => {
    const code = videoRef.current?.error?.code;
    const reasonMap = {
      1: 'Video loading was interrupted.',
      2: 'A network error occurred while downloading the video.',
      3: 'Video decoding failed. The codec may not be supported.',
      4: 'The video resource is unavailable or unsupported.',
    };
    setVideoError(reasonMap[code ?? 4]);
  };

  const clearVideoError = () => {
    setVideoError(null);
  };

  const isDepthMounted = scene === 'transition' || scene === 'depth';
  const isGlbMounted = isGlbSceneReady || scene === 'glb';

  return (
    <div className="relative h-screen w-full overflow-hidden bg-black">
      <AudioManager bgmStage={bgmStage} audioUnlocked={audioUnlocked} />
      <motion.div
        animate={{
          opacity: scene === 'depth' ? 0 : 1,
          scale: scene === 'transition' ? 1.015 : 1,
        }}
        transition={{ duration: scene === 'depth' ? 0.65 : 0.5, ease: 'easeInOut' }}
        className="absolute inset-0 z-10"
      >
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{
            opacity: showChapter1 ? 1 : 0,
            y: showChapter1 ? 0 : 18,
          }}
          transition={{ duration: 1.1, ease: 'easeOut' }}
          className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center px-6 text-center"
        >
          <div>
            <p className="text-[clamp(9px,1.2vw,13px)] uppercase tracking-[0.38em] text-white">Segment 01</p>
            <h1 className="mt-4 font-serif text-[clamp(1.5rem,4vw,3rem)] italic tracking-[0.03em] text-white">
              Chapter 1
            </h1>
            <p className="mt-3 text-[clamp(10px,1.3vw,14px)] lowercase tracking-[0.28em] text-white">
              story preface
            </p>
            <h2 className="mt-2 font-serif text-[clamp(1.5rem,4vw,3rem)] italic tracking-[0.03em] text-white">
              故事的前言
            </h2>
            <MouseSwayPrompt />
            <div style={{ marginTop: '12px' }}>
              <ActionHint text="晃动鼠标，感受空间视差" style={{ textTransform: 'none', fontSize: 'clamp(10px,1.5vw,16px)', letterSpacing: '2px' }} />
              <div style={{ marginTop: '6px' }}>
                <ActionHint text="点击继续" style={{ textTransform: 'none', fontSize: 'clamp(10px,1.5vw,16px)', letterSpacing: '2px' }} />
              </div>
            </div>
          </div>
        </motion.div>

        <button
          onClick={startTransition}
          aria-label="Enter depth scene"
          className="absolute inset-0 z-30 cursor-pointer"
        />
      </motion.div>

      <div className="absolute left-1/2 top-4 z-50 flex -translate-x-1/2 gap-2 rounded-full border border-white/15 bg-black/35 px-2 py-1.5 backdrop-blur-md">
        <button
          type="button"
          onClick={resetToIntro}
          className="rounded-full px-3 py-1 text-[clamp(8px,1vw,11px)] uppercase tracking-[0.28em] text-white/60 transition hover:bg-white/10 hover:text-white/90"
        >
          引入
        </button>
        <button
          type="button"
          onClick={resetToChapter1}
          className="rounded-full px-3 py-1 text-[clamp(8px,1vw,11px)] uppercase tracking-[0.28em] transition hover:bg-white/10"
          style={{
            color: currentChapter === 'chapter1' ? '#fff' : 'rgba(255,255,255,0.55)',
            background: currentChapter === 'chapter1' ? 'rgba(255,255,255,0.1)' : 'transparent',
          }}
        >
          Chapter 1
        </button>
        <button
          type="button"
          onClick={resetToChapter2}
          className="rounded-full px-3 py-1 text-[clamp(8px,1vw,11px)] uppercase tracking-[0.28em] transition hover:bg-white/10"
          style={{
            color: currentChapter === 'chapter2' ? '#fff' : 'rgba(255,255,255,0.55)',
            background: currentChapter === 'chapter2' ? 'rgba(255,255,255,0.1)' : 'transparent',
          }}
        >
          Chapter 2
        </button>
        <button
          type="button"
          onClick={resetToChapter3}
          className="rounded-full px-3 py-1 text-[clamp(8px,1vw,11px)] uppercase tracking-[0.28em] transition hover:bg-white/10"
          style={{
            color: currentChapter === 'chapter3' ? '#fff' : 'rgba(255,255,255,0.55)',
            background: currentChapter === 'chapter3' ? 'rgba(255,255,255,0.1)' : 'transparent',
          }}
        >
          Chapter 3
        </button>
      </div>

      {/* 全局探索进度条（导航栏下方） */}
      <div className="absolute left-1/2 top-[72px] z-50 -translate-x-1/2">
        <ExplorationProgress unlockedNodes={unlockedNodes} />
      </div>

      {/* Altar 调试入口 */}
      {debugAltar && (
        <div className="absolute inset-0 z-60 bg-black">
          <Canvas camera={{ position: [0, 0, 3], fov: 50, near: 0.01 }}>
            <AltarDebugView />
          </Canvas>
          <button
            onClick={() => setDebugAltar(false)}
            className="absolute top-4 right-4 z-70 rounded-full bg-white/10 px-4 py-2 text-[clamp(9px,1.1vw,12px)] text-white/70 hover:bg-white/20"
          >
            关闭调试
          </button>
        </div>
      )}

      <AnimatePresence>
        {isDepthMounted && (
          <motion.div
            key="depth-scene"
            initial={{ opacity: 0 }}
            animate={{ opacity: scene === 'depth' ? 1 : 0.08 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="absolute inset-0 z-20 bg-black"
          >
            <DepthVideoPointCloud
              ref={depthVideoRef}
              src={depthVideoSrc}
              useParticleDissolve={isCircleDepthVideo}
              colorSrc={
                isVideoDepthVideo ? VIDEO_COLOR_VIDEO_SRC :
                  isCircleDepthVideo ? CIRCLE_COLOR_VIDEO_SRC :
                    null
              }
            />



            {isJimengDepthVideo && !isDepthTransitioning && (
              <button
                onClick={advanceToVideoDepth}
                aria-label="Advance to video-depth scene"
                className="absolute inset-0 z-30 cursor-pointer bg-transparent"
              />
            )}

            {isVideoDepthVideo && !isDepthTransitioning && (
              <button
                onClick={advanceToCircle}
                aria-label="Advance to circle scene"
                className="absolute inset-0 z-30 cursor-pointer bg-transparent"
              />
            )}

            {isCircleDepthVideo && circleTextStage === 2 && !isDepthTransitioning && (
              <button
                onClick={openChapter2}
                aria-label="Open chapter 2"
                className="absolute inset-0 z-30 cursor-pointer bg-transparent"
              />
            )}

            <AnimatePresence>
              {showChapter2 && memoryStage === 'chapter2' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.65, ease: 'easeInOut' }}
                  className="absolute inset-0 z-40 overflow-hidden"
                >
                  <motion.video
                    ref={videoRef}
                    src={videoSrc}
                    autoPlay
                    loop
                    muted
                    preload="auto"
                    playsInline
                    onError={handleVideoError}
                    onCanPlay={clearVideoError}
                    onLoadedData={clearVideoError}
                    className="h-full w-full object-cover"
                    style={{
                      filter: 'grayscale(100%) contrast(132%) brightness(118%)',
                    }}
                  />

                  <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(255,255,255,0.86)_100%)]" style={{ opacity: 0.58 }} />
                  <div className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: 0.22 }} />
                  <div className="pointer-events-none absolute inset-x-[-8%] top-[-6vh] h-[32vh] bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.5)_0%,rgba(255,255,255,0.16)_34%,rgba(0,0,0,0)_78%)] blur-[92px]" style={{ opacity: 0.9 }} />

                  {videoError && (
                    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/70 px-6 text-center text-white">
                      <div>
                        <p className="text-[clamp(11px,1.3vw,14px)] uppercase tracking-[0.2em] opacity-80">Video Load Error</p>
                        <p className="mt-3 text-[clamp(12px,1.5vw,18px)]">{videoError}</p>
                        <p className="mt-2 text-[clamp(9px,1.1vw,12px)] opacity-80">Current source: {videoSrc}</p>
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={enterGlbScene}
                    aria-label="Enter memory deep point cloud"
                    className="absolute inset-0 z-10 flex cursor-pointer items-center justify-center px-6 text-center"
                    style={{ pointerEvents: 'auto' }}
                  >
                    <div>
                      <p className="text-[clamp(9px,1.2vw,13px)] uppercase tracking-[0.38em] text-white md:text-[clamp(9px,1.2vw,13px)]">Segment 02</p>
                      <h1 className="mt-4 font-serif text-[clamp(1.5rem,4vw,3rem)] italic tracking-[0.03em] text-white md:text-[clamp(1.5rem,4vw,3rem)]">
                        Chapter 2
                      </h1>
                      <p className="mt-3 text-[clamp(10px,1.3vw,14px)] lowercase tracking-[0.28em] text-white md:text-[clamp(10px,1.3vw,14px)]">
                        wounded healer
                      </p>
                      <h2 className="mt-2 font-serif text-[clamp(1.5rem,4vw,3rem)] italic tracking-[0.03em] text-white md:text-[clamp(1.5rem,4vw,3rem)]">
                        受伤的医者
                      </h2>
                      <p className="mt-8 text-[clamp(8px,1vw,11px)] uppercase tracking-[0.4em] text-white/70 md:text-[clamp(9px,1.2vw,13px)]">
                        进入记忆深处
                      </p>
                    </div>
                  </button>

                  {/* Chapter 2 操作指引 */}
                  <div className="pointer-events-none absolute inset-0 z-5 flex items-end justify-center pb-16">
                    <OperationGuide />
                  </div>
                </motion.div>
              )}

              {showChapter3 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.65, ease: 'easeInOut' }}
                  className="absolute inset-0 z-40 flex cursor-pointer items-center justify-center bg-black px-6 text-center"
                  onClick={enterGlbScene}
                >
                  <div>
                    <p className="text-[clamp(9px,1.2vw,13px)] uppercase tracking-[0.38em] text-white md:text-[clamp(9px,1.2vw,13px)]">Segment 03</p>
                    <h1 className="mt-4 font-serif text-[clamp(1.5rem,4vw,3rem)] italic tracking-[0.03em] text-white md:text-[clamp(1.5rem,4vw,3rem)]">
                      Chapter 3
                    </h1>
                    <p className="mt-3 text-[clamp(10px,1.3vw,14px)] lowercase tracking-[0.28em] text-white md:text-[clamp(10px,1.3vw,14px)]">
                      rules of the deities
                    </p>
                    <h2 className="mt-2 font-serif text-[clamp(1.5rem,4vw,3rem)] italic tracking-[0.03em] text-white md:text-[clamp(1.5rem,4vw,3rem)]">
                      神明的规则
                    </h2>

                    {/* Chapter 3 操作指引 */}
                    <div className="pointer-events-none mt-8">
                      <OperationGuide />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {isJimengDepthVideo && scene === 'depth' && stage !== 'chapter2_splat' && (
              <>
                {/* Jimeng narration: sequential, non-overlapping, final persistent with hint */}
                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{
                    opacity: narrationFadeOut ? 0 : (jimengTextStage === 1 ? 1 : 0),
                    y: narrationFadeOut ? 18 : (jimengTextStage === 1 ? 0 : 18),
                  }}
                  transition={narrationFadeOut ? { duration: 4.0, ease: 'easeInOut' } : { duration: 1.05, ease: 'easeOut' }}
                  className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-6 text-center"
                >
                  <p
                    style={{
                      fontFamily: 'ZiYueYingYinSong, serif',
                      fontSize: '34px',
                      color: '#ffffff',
                      maxWidth: '80%',
                      lineHeight: 1.6,
                      letterSpacing: '0.03em',
                      fontStyle: 'italic',
                    }}
                  >
                    客家人信奉的神明无法单一
                  </p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{
                    opacity: narrationFadeOut ? 0 : (jimengTextStage === 2 ? 1 : 0),
                    y: narrationFadeOut ? 18 : (jimengTextStage === 2 ? 0 : 18),
                  }}
                  transition={narrationFadeOut ? { duration: 4.0, ease: 'easeInOut' } : { duration: 1.05, ease: 'easeOut' }}
                  className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-6 text-center"
                >
                  <p
                    style={{
                      fontFamily: 'ZiYueYingYinSong, serif',
                      fontSize: '34px',
                      color: '#ffffff',
                      maxWidth: '80%',
                      lineHeight: 1.6,
                      letterSpacing: '0.03em',
                      fontStyle: 'italic',
                    }}
                  >
                    石头公、井头伯公、灶下伯公
                  </p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{
                    opacity: narrationFadeOut ? 0 : (jimengTextStage === 3 ? 1 : 0),
                    y: narrationFadeOut ? 18 : (jimengTextStage === 3 ? 0 : 18),
                  }}
                  transition={narrationFadeOut ? { duration: 4.0, ease: 'easeInOut' } : { duration: 1.05, ease: 'easeOut' }}
                  className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-6 text-center"
                >
                  <div className="flex flex-col items-center text-center">
                    <p
                      style={{
                        fontFamily: 'ZiYueYingYinSong, serif',
                        fontSize: '34px',
                        color: '#ffffff',
                        maxWidth: '80%',
                        lineHeight: 1.6,
                        letterSpacing: '0.03em',
                        fontStyle: 'italic',
                        textAlign: 'center',
                      }}
                    >
                      他们认为土地的每一个角落都有神灵镇守
                    </p>
                    <p
                      style={{
                        fontFamily: 'ZiYueYingYinSong, serif',
                        fontSize: '14px',
                        color: '#ffffff',
                        marginTop: '8px',
                        opacity: 0.86,
                        textAlign: 'center',
                      }}
                    >
                      点击继续
                    </p>
                  </div>
                </motion.div>
              </>
            )}

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{
                opacity: isPrimaryDepthVideo && showDepthText && stage !== 'chapter2_splat' ? 1 : 0,
                y: isPrimaryDepthVideo && showDepthText && stage !== 'chapter2_splat' ? 0 : 18,
              }}
              transition={{ duration: 1.1, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-6 text-center"
            >
              <p
                style={{
                  fontFamily: 'ZiYueYingYinSong, serif',
                  fontSize: '34px',
                  color: '#ffffff',
                  maxWidth: '80%',
                  lineHeight: 1.6,
                  letterSpacing: '0.03em',
                  fontStyle: 'italic',
                }}
              >
                客家先民的南迁，是一部与天灾、瘟疫和恶劣山林相伴的史诗
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{
                opacity: isPrimaryDepthVideo && showDepthText2 && stage !== 'chapter2_splat' ? 1 : 0,
                y: isPrimaryDepthVideo && showDepthText2 && stage !== 'chapter2_splat' ? 0 : 18,
              }}
              transition={{ duration: 1.1, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-6 text-center"
            >
              <p
                style={{
                  fontFamily: 'ZiYueYingYinSong, serif',
                  fontSize: '34px',
                  color: '#ffffff',
                  maxWidth: '80%',
                  lineHeight: 1.6,
                  letterSpacing: '0.03em',
                  fontStyle: 'italic',
                }}
              >
                当现实的苦难无法用常理解答时，他们凭借心灵的直觉，相信天地间存在着能够护佑万物的力量。
              </p>
            </motion.div>

            {isVideoDepthVideo && (
              <>
                {/* Video-depth narration: sequential, non-overlapping, final persistent with hint */}
                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{
                    opacity: videoDepthNarrationFadeOut ? 0 : (videoDepthTextStage === 1 ? 1 : 0),
                    y: videoDepthNarrationFadeOut ? 18 : (videoDepthTextStage === 1 ? 0 : 18),
                  }}
                  transition={videoDepthNarrationFadeOut ? { duration: 4.0, ease: 'easeInOut' } : { duration: 1.05, ease: 'easeOut' }}
                  className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-6 text-center"
                >
                  <p
                    style={{
                      fontFamily: 'ZiYueYingYinSong, serif',
                      fontSize: '34px',
                      color: '#ffffff',
                      maxWidth: '80%',
                      lineHeight: 1.6,
                      letterSpacing: '0.03em',
                      fontStyle: 'italic',
                    }}
                  >
                    历史上，他们辗转迁徙多次，一路要穿越险峻山地，面对天灾、瘴气与瘟疫的威胁
                  </p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{
                    opacity: videoDepthNarrationFadeOut ? 0 : (videoDepthTextStage === 2 ? 1 : 0),
                    y: videoDepthNarrationFadeOut ? 18 : (videoDepthTextStage === 2 ? 0 : 18),
                  }}
                  transition={videoDepthNarrationFadeOut ? { duration: 4.0, ease: 'easeInOut' } : { duration: 1.05, ease: 'easeOut' }}
                  className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-6 text-center"
                >
                  <p
                    style={{
                      fontFamily: 'ZiYueYingYinSong, serif',
                      fontSize: '34px',
                      color: '#ffffff',
                      maxWidth: '80%',
                      lineHeight: 1.6,
                      letterSpacing: '0.03em',
                      fontStyle: 'italic',
                    }}
                  >
                    哪怕没有具体的神像，只需向天公许愿
                  </p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{
                    opacity: videoDepthNarrationFadeOut ? 0 : (videoDepthTextStage === 3 ? 1 : 0),
                    y: videoDepthNarrationFadeOut ? 18 : (videoDepthTextStage === 3 ? 0 : 18),
                  }}
                  transition={videoDepthNarrationFadeOut ? { duration: 4.0, ease: 'easeInOut' } : { duration: 1.05, ease: 'easeOut' }}
                  className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-6 text-center"
                >
                  <div className="flex flex-col items-center text-center">
                    <p
                      style={{
                        fontFamily: 'ZiYueYingYinSong, serif',
                        fontSize: '34px',
                        color: '#ffffff',
                        maxWidth: '80%',
                        lineHeight: 1.6,
                        letterSpacing: '0.03em',
                        fontStyle: 'italic',
                        textAlign: 'center',
                      }}
                    >
                      便可消解内心惶惑，求得心神安宁平和
                    </p>
                    <p
                      style={{
                        fontFamily: 'ZiYueYingYinSong, serif',
                        fontSize: '14px',
                        color: '#ffffff',
                        marginTop: '8px',
                        opacity: 0.86,
                        textAlign: 'center',
                      }}
                    >
                      点击继续
                    </p>
                  </div>
                </motion.div>
              </>
            )}

            {isCircleDepthVideo && stage !== 'chapter2_splat' && (
              <>
                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{
                    opacity: circleNarrationFadeOut ? 0 : (circleTextStage === 1 ? 1 : 0),
                    y: circleNarrationFadeOut ? 18 : (circleTextStage === 1 ? 0 : 18),
                  }}
                  transition={circleNarrationFadeOut ? { duration: 4.0, ease: 'easeInOut' } : { duration: 1.05, ease: 'easeOut' }}
                  className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-6 text-center"
                >
                  <p
                    style={{
                      fontFamily: 'ZiYueYingYinSong, serif',
                      fontSize: '34px',
                      color: '#ffffff',
                      maxWidth: '80%',
                      lineHeight: 1.6,
                      letterSpacing: '0.03em',
                      fontStyle: 'italic',
                    }}
                  >
                    客家人的信仰，最初就萌芽于这种对生存的渴望
                  </p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{
                    opacity: circleNarrationFadeOut ? 0 : (circleTextStage === 2 ? 1 : 0),
                    y: circleNarrationFadeOut ? 18 : (circleTextStage === 2 ? 0 : 18),
                  }}
                  transition={circleNarrationFadeOut ? { duration: 4.0, ease: 'easeInOut' } : { duration: 1.05, ease: 'easeOut' }}
                  className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-6 text-center"
                >
                  <div className="flex flex-col items-center text-center">
                    <p
                      style={{
                        fontFamily: 'ZiYueYingYinSong, serif',
                        fontSize: '34px',
                        color: '#ffffff',
                        maxWidth: '80%',
                        lineHeight: 1.6,
                        letterSpacing: '0.03em',
                        fontStyle: 'italic',
                        textAlign: 'center',
                      }}
                    >
                      而我的奶奶，正是这片信仰历史中的一位亲历者，一名神婆。
                    </p>
                    <div style={{ marginTop: '20px' }}>
                      <ActionHint text="点击继续" style={{ textTransform: 'none', fontSize: '13px', letterSpacing: '2px' }} />
                    </div>
                  </div>
                </motion.div>
              </>
            )}

            {/* Circle 参数已固定，不再显示调参面板 */}


          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isGlbMounted && (
          <motion.div
            key="glb-walk-scene"
            initial={{ opacity: 0 }}
            animate={{ opacity: scene === 'glb' ? 1 : 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.85, ease: 'easeInOut' }}
            className="absolute inset-0 z-30 bg-black"
          >
            <GLBWalkScene />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {memoryStage === 'pointCloud' && (
          <motion.div
            key="memory-points-scene"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.85, ease: 'easeInOut' }}
            className="absolute inset-0 z-30 bg-black"
          >
            <MemoryPointsScene
              modelPath={pointCloudStage === 'door' ? 'https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/models/door.glb' : 'https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/models/scene2.glb'}
              onNext={() => {
                if (pointCloudStage === 'door') {
                  setPointCloudStage('scene2');
                  return;
                }
                setMemoryStage('chapter2');
                setPointCloudStage('door');
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {scene === 'transition' && (
          <motion.div
            key="noise-transition"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.42, ease: 'easeInOut' }}
            className="pointer-events-none absolute inset-0 z-40"
          >
            <motion.div
              initial={{ opacity: 0.12, scale: 0.985, filter: 'blur(12px) contrast(1.08)' }}
              animate={{ opacity: 1, scale: 1.04, filter: 'blur(1px) contrast(1.65)' }}
              transition={{ duration: 1.1, ease: 'easeInOut' }}
              className="absolute inset-0 bg-black"
              style={{
                backgroundImage: `
                  radial-gradient(circle at 16% 22%, rgba(255,255,255,0.9) 0 1px, transparent 1.8px),
                  radial-gradient(circle at 72% 24%, rgba(255,255,255,0.86) 0 1px, transparent 1.8px),
                  radial-gradient(circle at 48% 68%, rgba(255,255,255,0.88) 0 1.1px, transparent 2px),
                  radial-gradient(circle at 84% 78%, rgba(255,255,255,0.82) 0 0.9px, transparent 1.7px),
                  repeating-radial-gradient(circle at center, rgba(255,255,255,0.12) 0 1px, transparent 1px 7px),
                  linear-gradient(180deg, rgba(255,255,255,0.1) 0%, rgba(12,12,12,0.62) 54%, rgba(0,0,0,1) 100%)
                `,
                backgroundSize: '140px 140px, 180px 180px, 220px 220px, 170px 170px, 18px 18px, 100% 100%',
                backgroundPosition: '0 0, 30px 24px, -20px 10px, 16px -30px, 0 0, 0 0',
              }}
            />
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.86 }}
              transition={{ duration: 0.95, ease: 'easeInOut' }}
              className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.14)_0%,rgba(255,255,255,0.05)_24%,rgba(0,0,0,0.14)_50%,rgba(0,0,0,0.94)_100%)]"
            />
          </motion.div>
        )}
      </AnimatePresence>


    </div>
  );
}

