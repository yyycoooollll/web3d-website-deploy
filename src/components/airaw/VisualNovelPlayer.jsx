'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import ActionHint from '@/components/airaw/ActionHint';

/**
 * VisualNovelPlayer — 全屏视觉小说播放器（Bizarro 纸张飞出特效）
 *
 * - 半透明磨砂背景，背后 3D 点云可见
 * - CSS 3D Perspective 纸张从深处飞出、倾斜铺平
 * - 持续柔软起伏漂浮感
 * - 大范围柔和光圈跟随鼠标 + 呼吸感动画
 *
 * @param {Array} story - 故事数据数组 [{ id, image, text }]
 * @param {() => void} onClose - 关闭回调
 */
export default function VisualNovelPlayer({ story, onClose }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [mousePos, setMousePos] = useState({
    x: typeof window !== 'undefined' ? window.innerWidth / 2 : 0,
    y: typeof window !== 'undefined' ? window.innerHeight / 2 : 0,
  });

  const currentSlide = story[currentIndex];
  const flipAudioRef = useRef(null);
  const rainAudioRef = useRef(null);
  const ignoreInitialClickRef = useRef(true);
  const [fadingOut, setFadingOut] = useState(false);
  const timerRef = useRef(null);

  const isLast = currentIndex >= story.length - 1;
  const nextSlide = isLast ? null : story[currentIndex + 1];
  const sameImage = nextSlide && nextSlide.image === currentSlide.image;

  // 清理定时器
  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // 组件卸载时清理雨声音效
  useEffect(() => {
    return () => {
      if (rainAudioRef.current) {
        rainAudioRef.current.pause();
        rainAudioRef.current.currentTime = 0;
        rainAudioRef.current = null;
      }
    };
  }, []);

  // 翻页函数
  const goNext = useCallback(() => {
    clearTimer();
    setFadingOut(false);
    if (!isLast) {
      setCurrentIndex((i) => i + 1);
    } else {
      onClose();
    }
  }, [isLast, onClose, clearTimer]);

  // 防止由外层 POI 点击冒泡到新挂载的组件上导致的“立即翻页且无声”问题
  useEffect(() => {
    const t = setTimeout(() => {
      ignoreInitialClickRef.current = false;
    }, 60);
    return () => clearTimeout(t);
  }, []);

  // 剧情音效触发
  useEffect(() => {
    if (!currentSlide) return;
    const img = currentSlide.image || '';
    let timer;

    if (img.includes('chapter2-01')) {
      timer = setTimeout(() => {
        const cough = new Audio('https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/audio/female_cough.mp3');
        cough.play().catch(() => { });
      }, 1000);
    }

    if (img.includes('chapter2-02')) {
      const cry = new Audio('https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/audio/crying sound.mp3');
      cry.play().catch(() => { });
    }

    // chapter2-08: 下雨音效，从出现后一直播放到故事结束
    if (img.includes('chapter2-08')) {
      if (!rainAudioRef.current) {
        const rain = new Audio('https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/audio/rain.mp3');
        rain.loop = true;
        rain.volume = 0.65;
        rain.play().catch(() => { });
        rainAudioRef.current = rain;
      }
    }

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [currentIndex, currentSlide]);

  // 同图自动推进：2.5s 后淡出，再 0.4s 后切换
  useEffect(() => {
    clearTimer();
    setFadingOut(false);

    if (sameImage) {
      timerRef.current = setTimeout(() => {
        setFadingOut(true);
        timerRef.current = setTimeout(() => {
          goNext();
        }, 400);
      }, 2500);
    }

    return clearTimer;
  }, [currentIndex, sameImage, goNext, clearTimer]);

  const handleMouseMove = (e) => setMousePos({ x: e.clientX, y: e.clientY });

  const handleNext = (e) => {
    e.stopPropagation();

    // 忽略组件刚挂载时可能收到的冒泡点击
    if (ignoreInitialClickRef.current) {
      ignoreInitialClickRef.current = false;
      return;
    }

    // 同图页禁用点击（自动推进）
    if (sameImage) return;

    const imageChanges = nextSlide && nextSlide.image !== currentSlide.image;

    // 只有插图变更时才播放纸张翻页音效
    if (imageChanges && flipAudioRef.current) {
      flipAudioRef.current.currentTime = 0;
      flipAudioRef.current.play().catch(() => { });
    }

    goNext();
  };

  // 鼠标视差角度：边缘最多倾斜 12 度
  const xTilt = ((mousePos.y - window.innerHeight / 2) / window.innerHeight) * -24;
  const yTilt = ((mousePos.x - window.innerWidth / 2) / window.innerWidth) * 24;

  return (
    <div
      onClick={handleNext}
      onMouseMove={handleMouseMove}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 100000,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        cursor: 'none',
        overflow: 'hidden',
        backgroundColor: 'rgba(0, 0, 0, 0.05)',
        backdropFilter: 'blur(1px)',
        perspective: '1500px',
      }}
    >
      {/* 翻页音效 */}
      <audio ref={flipAudioRef} src="https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/audio/paper turn.mp3" preload="auto" />

      {/* SVG 风吹波纹滤镜 */}
      <svg
        style={{ width: 0, height: 0, position: 'absolute', pointerEvents: 'none' }}
      >
        <filter id="wind-ripple">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.005 0.010"
            numOctaves="1"
            result="warp"
          >
            <animate
              attributeName="baseFrequency"
              values="0.005 0.010; 0.007 0.012; 0.005 0.010"
              dur="10s"
              repeatCount="indefinite"
            />
          </feTurbulence>
          <feDisplacementMap
            in="SourceGraphic"
            in2="warp"
            scale="20"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </svg>

      <style>{`
        @font-face {
          font-family: 'ZiYue';
          src: url('https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/fonts/ZiYueYingYinSong-2.ttf') format('truetype');
        }
        @keyframes breathHalo {
          0% { opacity: 0.85; transform: scale(1); }
          100% { opacity: 1; transform: scale(1.02); }
        }
        @keyframes paperFlyIn {
          0% {
            transform: translateZ(-1200px) rotateX(45deg) rotateY(-20deg);
            opacity: 0;
            filter: blur(15px);
          }
          100% {
            transform: translateZ(0px) rotateX(0deg) rotateY(0deg);
            opacity: 1;
            filter: blur(0px);
          }
        }
        @keyframes paperFloat {
          0% { transform: translateY(0px); }
          50% { transform: translateY(-8px); }
          100% { transform: translateY(0px); }
        }
        @keyframes shadowRipple {
          0% { background-position: 200% 50%, center; }
          100% { background-position: -100% 50%, center; }
        }
        @keyframes subtitleFade {
          0% { opacity: 0; transform: translateY(8px); }
          100% { opacity: 1; transform: translateY(0px); }
        }
        @keyframes pageFlip {
          0% {
            opacity: 0;
            transform: scale(1.05);
            filter: blur(15px) grayscale(100%);
          }
          100% {
            opacity: 1;
            transform: scale(1);
            filter: blur(0px) grayscale(0%);
          }
        }
        @keyframes textFadeIn {
          0% {
            opacity: 0;
            filter: blur(4px);
            transform: translateY(5px);
          }
          100% {
            opacity: 1;
            filter: blur(0px);
            transform: translateY(0px);
          }
        }
        @keyframes bounceIndicator {
          0%, 100% {
            transform: translateY(0) scale(1.2);
            opacity: 0.6;
          }
          50% {
            transform: translateY(8px) scale(1.2);
            opacity: 1;
          }
        }
      `}</style>

      {/* 第一层：入场飞出 + 宏观漂浮 */}
      <div
        style={{
          animation:
            'paperFlyIn 1.2s cubic-bezier(0.2, 0.8, 0.2, 1) forwards, paperFloat 6s ease-in-out 1.2s infinite',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          transformStyle: 'preserve-3d',
          perspective: '1500px',
        }}
      >
        {/* 第二层：鼠标视差 3D 倾斜 */}
        <div
          style={{
            transform: `rotateX(${xTilt}deg) rotateY(${yTilt}deg)`,
            transition: 'transform 0.1s ease-out',
            transformStyle: 'preserve-3d',
            marginBottom: '30px',
          }}
        >
          {/* 第三层：翻页引擎。key 绑定插图路径，同图不重动画 */}
          <div
            key={currentSlide.image}
            style={{
              animation:
                'pageFlip 0.6s cubic-bezier(0.2, 0.8, 0.2, 1) forwards',
            }}
          >
            {/* 第四层：视觉材质。image + shadowRipple + wind-ripple 滤镜 */}
            <div
              style={{
                width: currentSlide.isLong ? '40vw' : '75vw',
                maxWidth: currentSlide.isLong ? '500px' : '1000px',
                aspectRatio: currentSlide.isLong ? '4 / 3' : '16 / 9',
                filter: 'url(#wind-ripple)',
                backgroundImage: `linear-gradient(110deg, rgba(255,255,255,0) 20%, rgba(255,255,255,0.06) 40%, rgba(0,0,0,0.1) 60%, rgba(255,255,255,0) 80%), url(${currentSlide.image})`,
                backgroundSize: '200% 100%, cover',
                backgroundPosition: 'center, center',
                backgroundRepeat: 'no-repeat, no-repeat',
                boxShadow:
                  '0 30px 60px rgba(0,0,0,0.6), 0 0 15px rgba(255,255,255,0.05) inset',
                animation:
                  'shadowRipple 6s ease-in-out infinite alternate',
              }}
            />
          </div>
        </div>

        {/* === 字幕与提示器复合层 === */}
        <div
          style={{
            position: 'relative',
            width: currentSlide.isLong ? '55vw' : '70vw',
            maxWidth: currentSlide.isLong ? '700px' : '800px',
            marginTop: '20px',
          }}
        >
          {/* 字幕本体：key 绑定索引，自动触发 textFadeIn */}
          <div
            key={currentIndex}
            style={{
              textAlign: currentSlide.isLong ? 'left' : 'center',
              color: 'white',
              fontFamily: '"ZiYue", serif',
              fontSize: currentSlide.isLong ? 'clamp(13px,1.6vw,17px)' : 'clamp(16px,2.2vw,26px)',
              letterSpacing: currentSlide.isLong ? '0.5px' : '3px',
              lineHeight: currentSlide.isLong ? '2.4' : '1.8',
              textShadow: '0 2px 5px black',
              maxHeight: currentSlide.isLong ? '50vh' : 'none',
              overflowY: currentSlide.isLong ? 'auto' : 'visible',
              padding: currentSlide.isLong ? '0 20px' : '0',
              opacity: fadingOut ? 0 : 1,
              transition: 'opacity 0.4s ease-out',
              animation: fadingOut ? 'none' : 'textFadeIn 0.8s ease-out forwards',
            }}
          >
            {currentSlide.text}
          </div>

          {/* 翻页提示 */}
          {!isLast && !sameImage && (
            <div
              style={{
                position: 'absolute',
                bottom: '-50px',
                left: 0,
                width: '100%',
                textAlign: 'center',
              }}
            >
              <ActionHint text="点击继续" />
            </div>
          )}
        </div>
      </div>

      {/* 光圈遮罩层 */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          background: `radial-gradient(circle 450px at ${mousePos.x}px ${mousePos.y}px, rgba(0,0,0,0) 0%, rgba(0,0,0,0.15) 35%, rgba(0,0,0,0.65) 75%, rgba(0,0,0,0.8) 100%)`,
          animation: 'breathHalo 3s ease-in-out infinite alternate',
        }}
      />
    </div>
  );
}
