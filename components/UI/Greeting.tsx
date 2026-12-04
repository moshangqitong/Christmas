import React, { useEffect, useState } from 'react';

// 距离下一个圣诞节（12/25）的倒计时；12/25 当天显示 0，过了就算明年
const getTarget = () => {
  const now = new Date();
  let t = new Date(now.getFullYear(), 11, 25, 0, 0, 0);
  if (now.getTime() > t.getTime() + 24 * 3600 * 1000) t = new Date(now.getFullYear() + 1, 11, 25);
  return t;
};

const pad = (n: number) => String(n).padStart(2, '0');

export const Greeting = () => {
  const [name, setName] = useState(() => localStorage.getItem('tree_name') || '朋友');
  const [left, setLeft] = useState({ d: 0, h: 0, m: 0, s: 0 });

  useEffect(() => {
    const tick = () => {
      const diff = Math.max(0, getTarget().getTime() - Date.now());
      setLeft({
        d: Math.floor(diff / 86400000),
        h: Math.floor(diff / 3600000) % 24,
        m: Math.floor(diff / 60000) % 60,
        s: Math.floor(diff / 1000) % 60,
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const editName = () => {
    const v = window.prompt('想给谁送圣诞祝福？', name);
    if (v && v.trim()) {
      setName(v.trim());
      localStorage.setItem('tree_name', v.trim());
    }
  };

  const cell = (v: number, label: string) => (
    <div className="flex flex-col items-center leading-none">
      <span className="text-sm font-semibold text-white tabular-nums">{pad(v)}</span>
      <span className="text-[9px] text-white/50 mt-1">{label}</span>
    </div>
  );

  return (
    // 摄像头预览占了左上角，所以问候语放在它下面
    <div className="absolute top-44 left-6 z-40 select-none">
      <div className="font-script text-5xl text-white drop-shadow-[0_0_12px_rgba(160,200,255,0.6)]">
        Merry Christmas
      </div>

      <div className="mt-3 inline-flex items-center gap-3 rounded-full border border-white/15 bg-white/5 backdrop-blur px-4 py-2">
        <span className="text-[11px] text-white/60">距离圣诞节</span>
        {cell(left.d, '天')}
        {cell(left.h, '时')}
        {cell(left.m, '分')}
        {cell(left.s, '秒')}
      </div>

      <div className="mt-3 flex items-center gap-2">
        <span className="text-yellow-200 font-semibold text-lg drop-shadow-[0_0_8px_rgba(255,220,140,0.5)]">
          {name}，圣诞快乐！
        </span>
        <button
          onClick={editName}
          className="text-[11px] text-white/70 border border-white/20 rounded-full px-2 py-0.5 hover:bg-white/10 transition"
        >
          ✎ 修改名字
        </button>
      </div>
    </div>
  );
};
