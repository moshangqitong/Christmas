import React, { useState, useRef, useEffect } from 'react';

// 免费可商用 Pixabay 圣诞背景音乐CDN
const DEFAULT_MUSIC_URL = "https://cdn.pixabay.com/audio/2022/12/13/audio_4725e98586.mp3";

interface MusicPlayerProps {
  // 外部传入上传后的音频objectURL；不传使用默认在线音乐
  customAudioUrl?: string;
}

export const MusicPlayer: React.FC<MusicPlayerProps> = ({ customAudioUrl }) => {
  const [playing, setPlaying] = useState(false);
  const [trackName, setTrackName] = useState("Christmas Magic");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // 销毁旧音频
  const disposeAudio = (audio: HTMLAudioElement | null) => {
    if (!audio) return;
    audio.pause();
    audio.onplay = null;
    audio.onpause = null;
    audio.onerror = null;
  };

  // 初始化 / 更新音频源
  useEffect(() => {
    // 销毁上一个音频实例
    disposeAudio(audioRef.current);

    const src = customAudioUrl ?? DEFAULT_MUSIC_URL;
    const audio = new Audio(src);
    audio.loop = true;
    audio.volume = 0.5;

    // 音频原生事件，保证状态和真实播放状态同步
    audio.onplay = () => setPlaying(true);
    audio.onpause = () => setPlaying(false);
    audio.onerror = (e) => {
      console.warn("Audio source failed. Please try a different track or check network.", e);
    };

    audioRef.current = audio;

    // 如果使用默认源就固定歌名；外部传入url不覆盖，留给上传逻辑设置
    if (!customAudioUrl) {
      setTrackName("Christmas Magic");
    }

    return () => {
      disposeAudio(audioRef.current);
    };
  }, [customAudioUrl]);

  const toggle = async () => {
    if (!audioRef.current) return;
    try {
      if (playing) {
        audioRef.current.pause();
      } else {
        await audioRef.current.play();
      }
    } catch (e) {
      console.error("Playback failed", e);
    }
  };

  // 本地上传音频
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 释放旧blob资源，防止内存泄漏
    if (customAudioUrl?.startsWith("blob:")) {
      URL.revokeObjectURL(customAudioUrl);
    }

    const blobUrl = URL.createObjectURL(file);
    setTrackName(file.name);

    disposeAudio(audioRef.current);
    const audio = new Audio(blobUrl);
    audio.loop = true;
    audio.volume = 0.5;
    audio.onplay = () => setPlaying(true);
    audio.onpause = () => setPlaying(false);
    audio.onerror = (ev) => console.warn("Custom audio load error", ev);
    audioRef.current = audio;

    // 上传后自动播放
    audio.play().catch(err => console.error("custom audio play error", err));

    // 重置input，允许重复选择同一个文件
    e.target.value = "";
  };

  // 重置回到默认在线背景音乐
  const resetDefaultMusic = () => {
    disposeAudio(audioRef.current);
    setTrackName("Christmas Magic");
    const audio = new Audio(DEFAULT_MUSIC_URL);
    audio.loop = true;
    audio.volume = 0.5;
    audio.onplay = () => setPlaying(true);
    audio.onpause = () => setPlaying(false);
    audio.onerror = (ev) => console.warn("Audio source failed. Please try a different track or check network.", ev);
    audioRef.current = audio;
  };

  return (
    <div className="absolute bottom-6 left-6 z-50 flex gap-2 items-center">
      {/* 原播放按钮组件 */}
      <button
        onClick={toggle}
        className="flex items-center gap-3 px-4 py-2 bg-black/40 backdrop-blur-md border border-white/10 rounded-full hover:bg-white/10 transition-all group"
      >
        <div className={`w-8 h-8 rounded-full flex items-center justify-center border border-white/20 transition-colors ${playing ? 'bg-green-500/20 text-green-400' : 'bg-white/5 text-white/50'}`}>
          {playing ? (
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
            {trackName}
          </span>
        </div>
      </button>

      {/* 上传歌曲按钮 */}
      <button
        onClick={() => fileInputRef.current?.click()}
        className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md border border-white/10 text-white flex items-center justify-center hover:bg-white/10"
        title="上传本地音乐"
      >
        🎵
      </button>

      {/* 恢复默认音乐按钮 */}
      <button
        onClick={resetDefaultMusic}
        className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md border border-white/10 text-white flex items-center justify-center hover:bg-white/10"
        title="恢复默认背景音乐"
      >
        🔄
      </button>

      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={handleFileSelect}
      />
    </div>
  );
};
