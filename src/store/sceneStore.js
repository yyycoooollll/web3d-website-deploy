import { create } from 'zustand'

const useSceneStore = create((set) => ({
    sceneState: 'intro',
    showClickTip: false,
    whiteScreenOpacity: 0,
    bgColor: '#ffffff',
    cameraProgress: 0,
    onMapDissolveComplete: null,
    mapDissolveProgress: 0,
    audioUnlocked: false,
    splashResetCounter: 0,
    unlockedNodes: [],
    altarActive: false,

    setSceneState: (state) => set({ sceneState: state }),
    setShowClickTip: (show) => set({ showClickTip: show }),
    setWhiteScreenOpacity: (opacity) => set({ whiteScreenOpacity: opacity }),
    setBgColor: (color) => set({ bgColor: color }),
    setCameraProgress: (progress) => set({ cameraProgress: progress }),
    setOnMapDissolveComplete: (handler) => set({ onMapDissolveComplete: handler }),
    setMapDissolveProgress: (progress) => set({ mapDissolveProgress: progress }),
    setAudioUnlocked: (unlocked) => set({ audioUnlocked: unlocked }),
    triggerSplashReset: () => set((s) => ({ splashResetCounter: s.splashResetCounter + 1, unlockedNodes: [] })),
    unlockNode: (nodeId) => set((s) => {
        if (s.unlockedNodes.includes(nodeId)) return s;
        return { unlockedNodes: [...s.unlockedNodes, nodeId] };
    }),
    setAltarActive: (active) => set({ altarActive: active }),
}))

export default useSceneStore
