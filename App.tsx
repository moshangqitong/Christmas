import React, {
  Suspense,
  useEffect,
  useRef,
  useState,
  forwardRef,
  useImperativeHandle
} from 'react';
import { Scene } from './Scene';
import { Uploader } from './components/UI/Uploader';
import { Gestures } from './components/UI/Gestures';
import { PhotoOverlay } from './components/UI/PhotoOverlay';
import { Greeting } from './components/UI/Greeting';
import { useTreeStore, DEFAULT_BG_AUDIO } from './stores/useTreeStore';

const Loader = () => (
  <div className="absolute inset-0 flex items-center justify-center bg-black text-white z-50">
    <div className="text-center">
      <h1 className="text-4xl font-cinzel text-gold mb-4 text-yellow-500">Grand Luxury Tree</h1>
      <div className="w-48 h-1 bg-gray-800 rounded-full overflow-hidden mx-auto">
        <div className="h-full bg-yellow-500 w-1/2 animate-[loading_1s_ease-in-out_infinite]" />
      </div>
      <p className="mt-4 text-gray-400 text-sm font-inter">Preparing magic...</p>
    </div>
  </div>
);

export type AudioControllerRef = {
  play: () => Promise<void>;
  pause: () => void;
};

const AudioController = forwardRef<AudioControllerRef>((_, ref) => {
  const audioUrlStore = useTreeStore((state) => state.audioUrl);
  const setIsAudioPlaying = useTreeStore((state) => state.setIsAudioPlaying);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [needsInteraction, setNeedsInteraction] = useState(false);

  // 向外暴露播放暂停方法给UI组件
  useImperativeHandle(ref, () => ({
    play: async () => {
      if (!audioRef.current) return;
      await audioRef.current.play();
    },
    pause: () => {
      if (!audioRef.current) return;
      audioRef.current.pause();
    }
  }));

  useEffect(() => {
    const realSrc = audioUrlStore ?? DEFAULT_BG_AUDIO;

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
    }

    const audio = new Audio(realSrc);
    audio.loop = true;
    audio.volume = 0.5;

    audio.onplay = () => {
      setIsAudioPlaying(true);
      setNeedsInteraction(false);
    };
    audio.onpause = () => setIsAudioPlaying(false);
    audio.onended = () => setIsAudioPlaying(false);
    // 资源加载出错，直接关闭弹窗，不会卡死
    audio.onerror = (ev) => {
      console.error("🔊音频加载失败", ev);
      setNeedsInteraction(false);
      setIsAudioPlaying(false);
    };

    const attemptPlay = async () => {
      try {
        await audio.play();
      } catch (error: any) {
        // 只有浏览器策略拦截才展示按钮
        if (error.name === "NotAllowedError") {
          console.log("Autoplay blocked. Showing manual play button.");
          setNeedsInteraction(true);
        } else {
          console.error("🔊无法播放音频：", error);
          setNeedsInteraction(false);
        }
        setIsAudioPlaying(false);
      }
    };

    attemptPlay();
    audioRef.current = audio;

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [audioUrlStore, setIsAudioPlaying]);

  const handleManualPlay = async () => {
    if (!audioRef.current) return;
    try {
      await audioRef.current.play();
    } catch (err) {
      console.error("🔊点击启动音乐失败：", err);
    } finally {
      // ✅无论成功失败，强制关闭中间按钮，杜绝永久卡住
      setNeedsInteraction(false);
    }
  };

  if (!needsInteraction) return null;

  return (
    <div className="absolute inset-0 z-[60] flex items-center justify-center pointer-events-none">
      <div className="pointer-events-auto animate-bounce">
        <button
          onClick={handleManualPlay}
          className="bg-yellow-500 text-black font-cinzel font-bold py-4 px-8 rounded-full shadow-[0_0_30px_rgba(234,179,8,0.6)] hover:scale-105 transition-transform flex items-center gap-3 text-lg border-2 border-yellow-300"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8">
            <path fillRule="evenodd" d="M4.5 5.653c0-1.426 1.529-2.33 2.779-1.643l11.54 6.348c1.295.712 1.295 2.573 0 3.285L7.28 19.991c-1.25.687-2.779-.217-2.779-1.643V5.653z" clipRule="evenodd" />
          </svg>
          Tap to Start Music
        </button>
      </div>
    </div>
  );
});

// 左下角音频UI面板
type AudioPlayerUIProps = {
  audioCtrlRef: React.RefObject<AudioControllerRef | null>;
};
const AudioPlayerUI: React.FC<AudioPlayerUIProps> = ({ audioCtrlRef }) => {
  const { isAudioPlaying, audioUrl, audioLabel, setAudioUrl } = useTreeStore();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const displayName = audioLabel ?? "Last Christmas";

  const togglePlayPause = async () => {
    const ctrl = audioCtrlRef.current;
    if (!ctrl) return;
    if (isAudioPlaying) {
      ctrl.pause();
    } else {
      try {
        await ctrl.play();
      } catch (e) {
        console.warn("🔊UI播放触发失败", e);
      }
    }
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (audioUrl?.startsWith("blob:")) {
      URL.revokeObjectURL(audioUrl);
    }
    const blob = URL.createObjectURL(file);
    setAudioUrl(blob, file.name);
    e.target.value = "";
  };

  const resetDefault = () => {
    if (audioUrl?.startsWith("blob:")) {
      URL.revokeObjectURL(audioUrl);
    }
    setAudioUrl(null, null);
  };

  return (
    <div className="absolute bottom-6 left-6 z-50 flex gap-2 items-center">
      <button
        onClick={togglePlayPause}
        className="flex items-center gap-3 px-4 py-2 bg-black/40 backdrop-blur-md border border-white/10 rounded-full hover:bg-white/10 transition-all group pointer-events-auto"
      >
        <div className={`w-8 h-8 rounded-full flex items-center justify-center border border-white/20 transition-colors ${isAudioPlaying ? 'bg-green-500/20 text-green-400' : 'bg-white/5 text-white/50'}`}>
          {isAudioPlaying ? (
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
              <path fillRule="evenodd" d="M6.75 5.25a.75.75 0 01.75-.75H9a.75.75 0 01.75.75v13.5a.75.75 0 01-.75.75H7.5a.75.75 0 01-.75-.75V5.25zm7.5 0A.75.75 0 0115 4.5h1.5a.75.75 0 01.75.75v13.5a.75.75 0 01-.75.75H15a.75.75 0 01-.75-.75V5.25z" clipRule="evenodd" />
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 ml-0.5">
              <path fillRule="evenodd" d="M4.5 5.653c0-1.426 1.529-2.33 2.779-1.643l11.54 6.348c1.295.712 1.295 2.573 0 3.285L7.28 19.991c-1.25.687-2.779-.217-2.779-1.643V5.653z" clipRule="evenodd" />
            </svg>
          )}
        </div>
        <div className="flex flex-col text-left">
          <span className="text-[10px] text-white/40 uppercase tracking-widest font-inter">Now Playing</span>
          <span className="text-xs text-white/90 font-cinzel group-hover:text-gold transition-colors">
            {displayName}
          </span>
        </div>
      </button>

      <button
        onClick={() => fileInputRef.current?.click()}
        className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md border border-white/10 text-white flex items-center justify-center hover:bg-white/10 pointer-events-auto"
        title="上传本地音乐"
      >🎵</button>

      <button
        onClick={resetDefault}
        className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md border border-white/10 text-white flex items-center justify-center hover:bg-white/10 pointer-events-auto"
        title="恢复默认背景音乐"
      >🔄</button>

      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={handleFile}
      />
    </div>
  );
};

const App = () => {
  const audioCtrlRef = useRef<AudioControllerRef>(null);

  return (
    <div className="w-full h-screen relative bg-black">
      <Suspense fallback={<Loader />}>
        <Scene />
      </Suspense>

      <AudioController ref={audioCtrlRef} />
      <AudioPlayerUI audioCtrlRef={audioCtrlRef} />

      <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
        <div className="absolute bottom-5 w-full text-center text-[11px] text-white/45 tracking-wider pointer-events-none">
          ✋ 张开：炸开 · ✊ 握拳：聚合 · ✌ 比耶：查看照片 · 看照片时左右挥手切换、握拳关闭 · 键盘 P 也可打开
        </div>

        <div className="pointer-events-auto">
          <Gestures />
          <Greeting />
          <Uploader />
          <PhotoOverlay />
        </div>
      </div>
    </div>
  );
};

export default App;
