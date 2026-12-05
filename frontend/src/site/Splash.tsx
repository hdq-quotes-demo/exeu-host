import { useEffect, useState } from 'react';

export default function Splash() {
  const [phase, setPhase] = useState<'show' | 'fade' | 'gone'>(() => {
    return 'show';
  });
  useEffect(() => {
    if (phase === 'gone') return;
    const a = setTimeout(() => setPhase('fade'), 1700);
    const b = setTimeout(() => setPhase('gone'), 2300);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [phase === 'gone']); // eslint-disable-line react-hooks/exhaustive-deps
  if (phase === 'gone') return null;
  return (
    <div data-testid="splash" style={{ position: 'fixed', inset: 0, zIndex: 99999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 18, background: 'radial-gradient(circle at 50% 40%, #12427F 0%, #0B2F62 55%, #071D3F 100%)', opacity: phase === 'fade' ? 0 : 1, transition: 'opacity .6s ease', pointerEvents: phase === 'fade' ? 'none' : 'auto' }}>
      <style>{`@keyframes exeuPop{from{opacity:0;transform:scale(.82)}to{opacity:1;transform:scale(1)}}@keyframes exeuBar{from{transform:scaleX(0)}to{transform:scaleX(1)}}`}</style>
      <img alt="Exeu" src="/img/footer-logo-5.png" style={{ width: 'min(50vw, 220px)', height: 'auto', objectFit: 'contain', animation: 'exeuPop .7s ease both' }} />
      <div style={{ color: '#E3BC5B', fontWeight: 700, fontSize: 15, letterSpacing: 1, opacity: 0.95 }}>Exeu · إكسيو</div>
      <div style={{ width: 120, height: 3, borderRadius: 3, background: 'linear-gradient(90deg,#D9B45B,#8A6414)', transformOrigin: 'left', animation: 'exeuBar 1.6s ease both' }} />
    </div>
  );
}
