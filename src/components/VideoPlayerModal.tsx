import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { sanitizeUrl } from '../lib/validation';

export const VideoPlayerModal: React.FC = () => {
  const { playingVideo, closePlayback, saveWatchProgress } = usePlatform();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const lastSavedRef = useRef<number>(0);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !playingVideo?.startAt) return;
    const onLoaded = () => {
      if (playingVideo.startAt && el.duration > playingVideo.startAt) {
        el.currentTime = playingVideo.startAt;
      }
    };
    el.addEventListener('loadedmetadata', onLoaded);
    return () => el.removeEventListener('loadedmetadata', onLoaded);
  }, [playingVideo]);

  const handleClose = () => {
    const el = videoRef.current;
    if (playingVideo && el && el.duration > 0) {
      void saveWatchProgress(
        playingVideo.title,
        el.currentTime,
        el.duration,
        playingVideo.episodeLabel
      );
    }
    closePlayback();
  };

  useEffect(() => {
    if (!playingVideo) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const el = videoRef.current;
        if (el && el.duration > 0) {
          void saveWatchProgress(
            playingVideo.title,
            el.currentTime,
            el.duration,
            playingVideo.episodeLabel
          );
        }
        closePlayback();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [playingVideo, closePlayback, saveWatchProgress]);

  if (!playingVideo) return null;

  const safeVideo = sanitizeUrl(playingVideo.videoUrl);

  const handleTimeUpdate = () => {
    const el = videoRef.current;
    if (!el || !el.duration) return;
    if (Math.abs(el.currentTime - lastSavedRef.current) >= 12) {
      lastSavedRef.current = el.currentTime;
      void saveWatchProgress(
        playingVideo.title,
        el.currentTime,
        el.duration,
        playingVideo.episodeLabel
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Playing ${playingVideo.title.title}`}
    >
      <div className="w-full max-w-4xl animate-modal-in">
        <div className="flex items-center justify-between text-white mb-3">
          <div>
            <p className="text-xs text-white/70">
              {playingVideo.title.type === 'series' ? 'Web Series' : 'Movie'} · Authorized Demo Playback
            </p>
            <h2 className="text-lg font-semibold">
              {playingVideo.title.title}
              {playingVideo.episodeLabel ? ` — ${playingVideo.episodeLabel}` : ''}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close video player"
            className="h-9 w-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="bg-black rounded-xl overflow-hidden border border-white/15 aspect-video">
          {safeVideo ? (
            <video
              ref={videoRef}
              src={safeVideo}
              controls
              autoPlay
              playsInline
              onTimeUpdate={handleTimeUpdate}
              onPause={handleTimeUpdate}
              className="w-full h-full object-contain bg-black"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-white/75 text-sm">
              Video URL unavailable or blocked by safety check.
            </div>
          )}
        </div>

        <p className="text-xs text-white/60 mt-3 text-center">
          Playback progress saves automatically to your signed-in account for Continue Watching.
        </p>
      </div>
    </div>
  );
};
