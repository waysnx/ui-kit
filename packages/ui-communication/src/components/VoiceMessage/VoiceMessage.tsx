import { useEffect, useRef, useState } from 'react';
import type { VoiceMessageProps } from '../../types';

function formatDuration(seconds: number): string {
  const safe = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
}

const bars = [8, 13, 19, 12, 22, 16, 10, 20, 24, 14, 18, 9, 21, 15, 23, 12, 17, 10, 14, 8];

export function VoiceMessage({ src, duration, sender, onPlay, onPause, onError, className = '' }: VoiceMessageProps) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [length, setLength] = useState(duration);
  const [error, setError] = useState('');

  useEffect(() => {
    const element = audio.current;
    setPlaying(false);
    setElapsed(0);
    setLength(duration);
    setError('');
    return () => { element?.pause(); };
  }, [src]);
  useEffect(() => { setLength(duration); }, [duration]);

  const fail = (reason: unknown) => {
    const err = reason instanceof Error ? reason : new Error('Voice playback failed.');
    setPlaying(false);
    setError(err.message);
    onError?.(err);
  };
  const toggle = async () => {
    const element = audio.current;
    if (!element) return;
    if (!element.paused) { element.pause(); return; }
    setError('');
    try { await element.play(); }
    catch (err) { if (audio.current === element) fail(err); }
  };
  const total = Number.isFinite(length) && length > 0 ? length : 0;
  const progress = total ? Math.min(100, elapsed / total * 100) : 0;
  return (
    <div className={`wx-comm-voice-message ${className}`} role="group" aria-label={`Voice message${sender ? ` from ${sender.name}` : ''}`}>
      {src && <audio key={src} ref={audio} src={src} preload="metadata"
        onLoadedMetadata={event => { if (Number.isFinite(event.currentTarget.duration)) setLength(event.currentTarget.duration); }}
        onTimeUpdate={event => setElapsed(event.currentTarget.currentTime)}
        onPlaying={() => { setPlaying(true); onPlay?.(); }}
        onPause={() => { setPlaying(false); onPause?.(); }}
        onEnded={() => { setPlaying(false); setElapsed(0); }}
        onError={() => fail(new Error('Unable to load voice message.'))} />}
      <button className="wx-comm-voice-message__play-btn" type="button" disabled={!src}
        aria-label={playing ? 'Pause' : 'Play'} onClick={() => void toggle()}>
        {playing ? 'Ⅱ' : '▶'}
      </button>
      <div className="wx-comm-voice-message__waveform" aria-hidden="true">
        {bars.map((height, index) => <div key={index}
          className={`wx-comm-voice-message__bar ${index / bars.length * 100 < progress ? 'wx-comm-voice-message__bar--active' : ''}`}
          style={{ height }} />)}
      </div>
      <span className="wx-comm-voice-message__duration">{formatDuration(total)}</span>
      {error && <span role="alert">{error}</span>}
    </div>
  );
}
