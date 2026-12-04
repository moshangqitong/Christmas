import { create } from 'zustand';

// ✅ 使用本地public下面的音频文件，不再用外网CDN
export const DEFAULT_BG_AUDIO = "/bg-music.mp3";

export interface TreeState {
  interactionStrength: number;
  targetStrength: number;
  setInteractionStrength: (val: number) => void;
  setTargetStrength: (val: number) => void;

  cameraParallax: { x: number; y: number };
  setCameraParallax: (x: number, y: number) => void;

  photos: string[];
  focusedPhotoIndex: number | null;
  featuredPhotoIndex: number;
  addPhoto: (url: string) => void;
  setFocusedPhotoIndex: (index: number | null) => void;
  setFeaturedPhotoIndex: (index: number) => void;

  isGestureActive: boolean;
  setIsGestureActive: (active: boolean) => void;

  audioUrl: string | null;
  audioLabel: string | null;
  isAudioPlaying: boolean;
  setAudioUrl: (url: string | null, label?: string | null) => void;
  setIsAudioPlaying: (playing: boolean) => void;
}

export const useTreeStore = create<TreeState>((set) => ({
  interactionStrength: 1.0,
  targetStrength: 1.0,
  setInteractionStrength: (val) => set({ interactionStrength: val }),
  setTargetStrength: (val) => set({ targetStrength: val }),

  cameraParallax: { x: 0, y: 0 },
  setCameraParallax: (x, y) => set({ cameraParallax: { x, y } }),

  photos: [],
  focusedPhotoIndex: null,
  featuredPhotoIndex: 0,
  addPhoto: (url) => set((state) => ({ photos: [...state.photos, url] })),
  setFocusedPhotoIndex: (index) => set({ focusedPhotoIndex: index }),
  setFeaturedPhotoIndex: (index) => set({ featuredPhotoIndex: index }),

  isGestureActive: false,
  setIsGestureActive: (active) => set({ isGestureActive: active }),

  audioUrl: null,
  audioLabel: null,
  isAudioPlaying: false,
  setAudioUrl: (url, label = null) => set({ audioUrl: url, audioLabel: label }),
  setIsAudioPlaying: (playing) => set({ isAudioPlaying: playing }),
}));
