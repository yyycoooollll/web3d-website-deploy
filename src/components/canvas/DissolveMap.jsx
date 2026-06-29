'use client'

import * as THREE from 'three'
import { extend, useFrame, useThree } from '@react-three/fiber'
import { shaderMaterial } from '@react-three/drei'
import dissolveVert from '@/templates/Shader/glsl/dissolve.vert'
import dissolveFrag from '@/templates/Shader/glsl/dissolve.frag'
import { forwardRef, useImperativeHandle, useRef, useEffect, useState } from 'react'
import gsap from 'gsap'
import useSceneStore from '@/store/sceneStore'

const DissolveShaderImpl = shaderMaterial(
    {
        uMap: null,
        uNoise: null,
        uDissolve: 0,
        uBgColor: new THREE.Color(1.0, 1.0, 1.0),
        uVignetteIntensity: 1.0,
        uVignetteNoiseScale: 0.8,
        uVignetteFeatherRange: 0.42,
    },
    dissolveVert,
    dissolveFrag,
)

extend({ DissolveShaderImpl })

// eslint-disable-next-line react/display-name
const DissolveMap = forwardRef(({ scale = 1, position = [0, 0, 0], onDissolveComplete, ...props }, ref) => {
    const localRef = useRef()
    const meshRef = useRef()
    const { camera, size } = useThree()
    const { setSceneState, setMapDissolveProgress } = useSceneStore()
    const [textures, setTextures] = useState({ map: null, noise: null })
    const [bgColor, setBgColor] = useState(new THREE.Color(1.0, 1.0, 1.0))
    const dissolveRef = useRef(0)
    const targetDissolveRef = useRef(0)
    const lastReportedDissolveRef = useRef(-1)
    const hasAutoTriggeredRef = useRef(false)
    const textureLoadedRef = useRef(false)

    // 鼠标跟随视差效果
    const parallaxTargetRef = useRef({ x: 0, y: 0 })
    const parallaxCurrentRef = useRef({ x: 0, y: 0 })
    const maxParallaxRef = useRef({ x: 0.8, y: 0.5 })

    useImperativeHandle(ref, () => localRef.current)

    // 加载纹理
    useEffect(() => {
        const textureLoader = new THREE.TextureLoader()
        let cancelled = false

        const handleTextureLoad = (type, texture) => {
            if (cancelled) return
            texture.colorSpace = type === 'map' ? THREE.SRGBColorSpace : THREE.LinearSRGBColorSpace
            setTextures(prev => ({ ...prev, [type]: texture }))
        }

        textureLoader.load('https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/map.png', (tex) => handleTextureLoad('map', tex))
        textureLoader.load('https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/noise.png', (tex) => handleTextureLoad('noise', tex))

        return () => {
            cancelled = true
        }
    }, [])

    // 当纹理加载完成时，更新 shader 并准备自动触发
    useEffect(() => {
        if (localRef.current && textures.map && textures.noise) {
            localRef.current.uMap = textures.map
            localRef.current.uNoise = textures.noise
            localRef.current.uBgColor = bgColor
            localRef.current.uVignetteIntensity = 1.0
            localRef.current.uVignetteNoiseScale = 0.8
            localRef.current.uVignetteFeatherRange = 0.42
        }
    }, [textures, bgColor])

    // 点击触发溶解消散动画
    const handleClick = () => {
        if (!textureLoadedRef.current) return
        if (targetDissolveRef.current >= 1) return
        const dissolveObj = { value: 0 }
        gsap.to(dissolveObj, {
            value: 1.0,
            duration: 3.5,
            ease: 'power2.inOut',
            onUpdate() {
                targetDissolveRef.current = dissolveObj.value
            },
            onComplete() {
                // 溶解完成后切到 ai_effect，并通知主页面切换 DOM 特效层
                setSceneState('ai_effect')
                if (typeof onDissolveComplete === 'function') {
                    onDissolveComplete()
                }
            },
        })
    }

    // 更新纹理加载状态
    useEffect(() => {
        setMapDissolveProgress(0)

        if (textures.map && textures.noise) {
            textureLoadedRef.current = true
        }
    }, [textures, setMapDissolveProgress])

    useEffect(() => {
        return () => setMapDissolveProgress(0)
    }, [setMapDissolveProgress])

    // 动画帧更新
    useFrame((state) => {
        // 溶解效果更新
        if (localRef.current) {
            dissolveRef.current += (targetDissolveRef.current - dissolveRef.current) * 0.08
            const clampedDissolve = Math.max(0, Math.min(1, dissolveRef.current))
            localRef.current.uDissolve = clampedDissolve

            if (Math.abs(clampedDissolve - lastReportedDissolveRef.current) > 0.01) {
                lastReportedDissolveRef.current = clampedDissolve
                setMapDissolveProgress(clampedDissolve)
            }
        }

        // ========== 视差鼠标跟随效果 ==========
        // 读取规范化的鼠标坐标 (-1 到 1)
        const mouseX = state.mouse.x
        const mouseY = state.mouse.y

        // 计算目标偏移量（相反方向以创建视差效果）
        parallaxTargetRef.current.x = -mouseX * maxParallaxRef.current.x
        parallaxTargetRef.current.y = mouseY * maxParallaxRef.current.y

        // 使用 lerp 平滑过渡到目标位置
        parallaxCurrentRef.current.x += (parallaxTargetRef.current.x - parallaxCurrentRef.current.x) * 0.08
        parallaxCurrentRef.current.y += (parallaxTargetRef.current.y - parallaxCurrentRef.current.y) * 0.08

        // 更新 mesh 的位置
        if (meshRef.current) {
            meshRef.current.position.x = position[0] + parallaxCurrentRef.current.x
            meshRef.current.position.y = position[1] + parallaxCurrentRef.current.y
            meshRef.current.position.z = position[2] || 0
        }

        // 调整平面大小以适应窗口（保持宽高比）
        if (meshRef.current && textures.map) {
            const vFOV = (camera.fov * Math.PI) / 180 // 转换为弧度
            const height = 2 * Math.tan(vFOV / 2) * camera.position.z
            const width = height * (size.width / size.height)

            // map.png 的宽高比
            const mapAspect = textures.map.source.data.width / textures.map.source.data.height

            let planeWidth, planeHeight
            if (width / height > mapAspect) {
                // 窗口宽度更宽，受高度限制
                planeHeight = height
                planeWidth = planeHeight * mapAspect
            } else {
                // 窗口高度相对更大，受宽度限制
                planeWidth = width
                planeHeight = planeWidth / mapAspect
            }

            meshRef.current.geometry.dispose()
            meshRef.current.geometry = new THREE.PlaneGeometry(planeWidth, planeHeight)
        }
    })

    return (
        <group {...props}>
            {/* 可见的地图网格 */}
            <mesh ref={meshRef} position={position}>
                <planeGeometry args={[8, 4.5]} />
                <dissolveShaderImpl ref={localRef} attach='material' />
            </mesh>
            {/* 透明的交互平面 - 用于点击检测 */}
            <mesh position={position} onClick={handleClick}>
                <planeGeometry args={[8, 4.5]} />
                <meshBasicMaterial transparent opacity={0} />
            </mesh>
        </group>
    )
})

DissolveMap.displayName = 'DissolveMap'

export default DissolveMap
