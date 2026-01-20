// components/podcast/PodcastPlayer.tsx

'use client';

import { useState, useRef, useEffect } from 'react';
import { 
  Play, Pause, SkipBack, SkipForward, 
  Volume2, VolumeX, Download, Share2 
} from 'lucide-react';
import { formatDuration } from '@/lib/utils';

interface PodcastPlayerProps {
  title: string;
  date: string;
  audioUrl: string;
  itemCount: number;
}

export function PodcastPlayer({ title, date, audioUrl, itemCount }: PodcastPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleDurationChange = () => setDuration(audio.duration);
    const handleEnded = () => setPlaying(false);

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('durationchange', handleDurationChange);
    audio.addEventListener('loadedmetadata', handleDurationChange);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('durationchange', handleDurationChange);
      audio.removeEventListener('loadedmetadata', handleDurationChange);
      audio.removeEventListener('ended', handleEnded);
    };
  }, []);

  const togglePlay = () => {
    if (!audioRef.current) return;
    
    if (playing) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setPlaying(!playing);
  };

  const seek = (time: number) => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = time;
    setCurrentTime(time);
  };

  const skip = (seconds: number) => {
    if (!audioRef.current) return;
    const newTime = Math.max(0, Math.min(duration, currentTime + seconds));
    seek(newTime);
  };

  const handleVolumeChange = (value: number) => {
    if (!audioRef.current) return;
    audioRef.current.volume = value;
    setVolume(value);
    setMuted(value === 0);
  };

  const toggleMute = () => {
    if (!audioRef.current) return;
    audioRef.current.muted = !muted;
    setMuted(!muted);
  };

  const changePlaybackRate = () => {
    if (!audioRef.current) return;
    const rates = [1, 1.25, 1.5, 1.75, 2];
    const currentIndex = rates.indexOf(playbackRate);
    const nextRate = rates[(currentIndex + 1) % rates.length];
    audioRef.current.playbackRate = nextRate;
    setPlaybackRate(nextRate);
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    seek(percent * duration);
  };

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="bg-gradient-to-br from-blue-900 to-purple-900 rounded-2xl p-6 text-white shadow-xl">
      <audio ref={audioRef} src={audioUrl} preload="metadata" />
      
      {/* Header */}
      <div className="mb-6">
        <p className="text-blue-200 text-sm mb-1">{date}</p>
        <h2 className="text-2xl font-bold mb-2">{title}</h2>
        <p className="text-blue-200 text-sm">{itemCount} stories covered</p>
      </div>

      {/* Progress Bar */}
      <div className="mb-4">
        <div 
          className="relative h-2 bg-blue-800 rounded-full cursor-pointer group"
          onClick={handleProgressClick}
        >
          <div 
            className="absolute h-full bg-gradient-to-r from-blue-400 to-purple-400 rounded-full transition-all"
            style={{ width: `${progress}%` }}
          />
          <div 
            className="absolute w-4 h-4 bg-white rounded-full shadow-lg -top-1 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity"
            style={{ left: `${progress}%` }}
          />
        </div>
        <div className="flex justify-between text-sm text-blue-200 mt-1">
          <span>{formatDuration(currentTime)}</span>
          <span>{formatDuration(duration)}</span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-4 mb-6">
        <button 
          onClick={() => skip(-15)}
          className="p-2 hover:bg-white/10 rounded-full transition-colors"
          title="Back 15s"
        >
          <SkipBack className="w-6 h-6" />
        </button>
        
        <button
          onClick={togglePlay}
          className="w-16 h-16 bg-white text-blue-900 rounded-full flex items-center justify-center hover:scale-105 transition-transform shadow-lg"
        >
          {playing ? (
            <Pause className="w-8 h-8" />
          ) : (
            <Play className="w-8 h-8 ml-1" />
          )}
        </button>
        
        <button 
          onClick={() => skip(30)}
          className="p-2 hover:bg-white/10 rounded-full transition-colors"
          title="Forward 30s"
        >
          <SkipForward className="w-6 h-6" />
        </button>
      </div>

      {/* Secondary Controls */}
      <div className="flex items-center justify-between">
        {/* Playback Speed */}
        <button
          onClick={changePlaybackRate}
          className="px-3 py-1 bg-white/10 rounded-full text-sm hover:bg-white/20 transition-colors"
        >
          {playbackRate}x
        </button>

        {/* Volume */}
        <div className="flex items-center gap-2">
          <button onClick={toggleMute} className="p-1">
            {muted || volume === 0 ? (
              <VolumeX className="w-5 h-5" />
            ) : (
              <Volume2 className="w-5 h-5" />
            )}
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={muted ? 0 : volume}
            onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
            className="w-20 accent-white"
          />
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <a
            href={audioUrl}
            download
            className="p-2 hover:bg-white/10 rounded-full transition-colors"
            title="Download"
          >
            <Download className="w-5 h-5" />
          </a>
          <button
            onClick={() => {
              if (navigator.share) {
                navigator.share({ title, url: window.location.href });
              }
            }}
            className="p-2 hover:bg-white/10 rounded-full transition-colors"
            title="Share"
          >
            <Share2 className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
