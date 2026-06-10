'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import gsap from 'gsap';
import AudioManager from '@/components/airaw/AudioManager';
import DepthVideoPointCloud from '@/components/airaw/DepthVideoPointCloud';
import GLBWalkScene from '@/components/airaw/GLBWalkScene';
import MemoryPointsScene from '@/components/airaw/MemoryPointsScene';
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
  const PRIMARY_DEPTH_VIDEO_SRC = '/depth/video1_vis.mp4';
  const JIMENG_DEPTH_VIDEO_SRC = '/depth/jimeng_vis.mp4';
  const VIDEO_DEPTH_VIDEO_SRC = '/depth/video-depth_vis.mp4';
  const VIDEO_COLOR_VIDEO_SRC = '/depth/video-color.mp4';
  const CIRCLE_DEPTH_VIDEO_SRC = '/depth/circle_vis.mp4';
  const CIRCLE_COLOR_VIDEO_SRC = '/depth/circle_src.mp4';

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
  const [stage, setStage] = useState('chapter1'); // 'chapter1' | 'chapter2' | 'chapter2_splat'
  const [memoryStage, setMemoryStage] = useState('chapter2'); // 'chapter2' | 'pointCloud'
  const [pointCloudStage, setPointCloudStage] = useState('door'); // 'door' | 'scene2'
  const audioUnlocked = useSceneStore((s) => s.audioUnlocked);

  const bgmStage = useMemo(() => {
    if (memoryStage === 'pointCloud') return pointCloudStage;
    return 'main';
  }, [memoryStage, pointCloudStage]);

  const resetToIntro = () => {
    setScene('intro');
    setStage('chapter1');
    setMemoryStage('chapter2');
    setPointCloudStage('door');
    setShowChapter2(false);
    setIsDepthTransitioning(false);
    setShowDepthText(false);
    setShowDepthText2(false);
    setCircleTextStage(0);
    setCircleNarrationFadeOut(false);
    setIsIntroDone(false);
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
  };

  const resetToChapter1 = () => {
    setScene('depth');
    setStage('chapter1');
    setMemoryStage('chapter2');
    setPointCloudStage('door');
    setShowChapter2(false);
    setIsDepthTransitioning(false);
    setShowDepthText(false);
    setShowDepthText2(false);
    setCircleTextStage(0);
    setCircleNarrationFadeOut(false);
    setCurrentDepthVideo(PRIMARY_DEPTH_VIDEO_SRC);
    if (depthTransitionTimerRef.current !== null) {
      window.clearTimeout(depthTransitionTimerRef.current);
      depthTransitionTimerRef.current = null;
    }
  };

  const resetToChapter2 = () => {
    setScene('depth');
    setStage('chapter2_splat');
    setMemoryStage('pointCloud');
    setPointCloudStage('door');
    setShowChapter2(false);
    setIsDepthTransitioning(false);
    setShowDepthText(false);
    setShowDepthText2(false);
    setCircleTextStage(0);
    setCircleNarrationFadeOut(false);
    setCurrentDepthVideo(CIRCLE_DEPTH_VIDEO_SRC);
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
    const timer1 = window.setTimeout(() => {
      setIsIntroDone(true);
    }, 5000);

    const timer2 = window.setTimeout(() => {
      setShowChapter1(true);
    }, 5000);

    return () => {
      window.clearTimeout(timer1);
      window.clearTimeout(timer2);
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
    // require one full loop of the intro video before allowing enter
    if (!allowEnter) return;
    setScene('transition');
    // stop chapter background audio when entering transition
    if (videoRef.current) {
      try {
        videoRef.current.muted = true;
        videoRef.current.pause();
      } catch (e) { }
    }
    transitionTimerRef.current = window.setTimeout(() => {
      setScene('depth');
    }, 1200);
  };

  const enterGlbScene = () => {
    if (!isCircleDepthVideo || isDepthTransitioning || !showChapter2) return;
    setIsDepthTransitioning(true);
    setStage('chapter2_splat');
    setMemoryStage('pointCloud');
    setPointCloudStage('door');
    setShowChapter2(false);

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
    setShowChapter2(true);
    setStage('chapter2');
  };

  const videoSrc = '/demo1.mp4';
  const depthVideoSrc = currentDepthVideo;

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
        <motion.video
          ref={videoRef}
          src={videoSrc}
          autoPlay
          loop
          muted={false}
          preload="auto"
          playsInline
          onError={handleVideoError}
          onCanPlay={clearVideoError}
          onLoadedData={clearVideoError}
          animate={{
            filter: isIntroDone
              ? 'grayscale(100%) contrast(132%) brightness(118%)'
              : 'grayscale(0%) contrast(100%) brightness(100%)',
          }}
          transition={{ duration: 2, ease: 'easeInOut' }}
          className="h-full w-full object-cover"
        />

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: isIntroDone ? 0.58 : 0 }}
          transition={{ duration: 2 }}
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(255,255,255,0.86)_100%)]"
        />
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: isIntroDone ? 0.22 : 0 }}
          transition={{ duration: 2 }}
          className="pointer-events-none absolute inset-0 bg-black"
        />
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: isIntroDone ? 0.9 : 0 }}
          transition={{ duration: 2.4 }}
          className="pointer-events-none absolute inset-x-[-8%] top-[-6vh] h-[32vh] bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.5)_0%,rgba(255,255,255,0.16)_34%,rgba(0,0,0,0)_78%)] blur-[92px]"
        />

        {videoError && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/70 px-6 text-center text-white">
            <div>
              <p className="text-sm uppercase tracking-[0.2em] opacity-80">Video Load Error</p>
              <p className="mt-3 text-base md:text-lg">{videoError}</p>
              <p className="mt-2 text-xs md:text-sm opacity-80">Current source: {videoSrc}</p>
            </div>
          </div>
        )}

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
            <p className="text-[11px] uppercase tracking-[0.38em] text-white md:text-xs">Segment 01</p>
            <h1 className="mt-4 font-serif text-[34px] italic tracking-[0.03em] text-white md:text-[44px]">
              Chapter 1
            </h1>
            <p className="mt-3 text-[12px] lowercase tracking-[0.28em] text-white md:text-[13px]">
              story preface
            </p>
            <h2 className="mt-2 font-serif text-[34px] italic tracking-[0.03em] text-white md:text-[44px]">
              故事的前言
            </h2>
          </div>
        </motion.div>

        <button
          onClick={startTransition}
          aria-label="Enter depth scene"
          className="absolute inset-0 z-30 cursor-pointer"
        />
      </motion.div>

      <div className="absolute left-1/2 top-4 z-50 flex -translate-x-1/2 gap-3 rounded-full border border-white/15 bg-black/35 px-3 py-2 backdrop-blur-md">
        <button
          type="button"
          onClick={resetToIntro}
          className="rounded-full px-3 py-1 text-[11px] uppercase tracking-[0.28em] text-white/90 transition hover:bg-white/10"
        >
          引入
        </button>
        <button
          type="button"
          onClick={resetToChapter1}
          className="rounded-full px-3 py-1 text-[11px] uppercase tracking-[0.28em] text-white/90 transition hover:bg-white/10"
        >
          Chapter 1
        </button>
        <button
          type="button"
          onClick={resetToChapter2}
          className="rounded-full px-3 py-1 text-[11px] uppercase tracking-[0.28em] text-white/90 transition hover:bg-white/10"
        >
          Chapter 2
        </button>
      </div>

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
                <motion.button
                  type="button"
                  onClick={enterGlbScene}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.65, ease: 'easeInOut' }}
                  aria-label="Enter memory deep point cloud"
                  className="absolute inset-0 z-40 flex cursor-pointer items-center justify-center bg-black px-6 text-center"
                >
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.38em] text-white md:text-xs">Segment 02</p>
                    <h1 className="mt-4 font-serif text-[34px] italic tracking-[0.03em] text-white md:text-[44px]">
                      Chapter 2
                    </h1>
                    <p className="mt-3 text-[12px] lowercase tracking-[0.28em] text-white md:text-[13px]">
                      wounded healer
                    </p>
                    <h2 className="mt-2 font-serif text-[34px] italic tracking-[0.03em] text-white md:text-[44px]">
                      受伤的医者
                    </h2>
                    <p className="mt-8 text-[10px] uppercase tracking-[0.4em] text-white/70 md:text-[11px]">
                      进入记忆深处
                    </p>
                  </div>
                </motion.button>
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
              modelPath={pointCloudStage === 'door' ? '/models/door.glb' : '/models/scene2.glb'}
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

