// @polsia:user-owned — reusable landing video presentation.
'use client';

import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import type { DemoVideo as DemoVideoConfig, DemoVideoFrame } from '@/lib/business/landing/types';
import styles from './demo-video.module.css';
import { ScreenshotLightbox } from './screenshot-lightbox';

function SequenceFrame({ frame, active }: { frame: DemoVideoFrame; active: boolean }) {
  const image = (
    <Image
      src={frame.src}
      alt={active ? frame.alt : ''}
      fill
      sizes="(max-width: 760px) 92vw, 30vw"
      className={styles.poster}
      unoptimized
      priority={active}
    />
  );

  return (
    <div className={`${styles.frame} ${active ? styles.frameActive : ''}`} aria-hidden={!active}>
      {active ? (
        <ScreenshotLightbox src={frame.src} alt={frame.alt} className={styles.frameTrigger}>
          {image}
        </ScreenshotLightbox>
      ) : (
        image
      )}
    </div>
  );
}

function SequenceControls({
  frameIndex,
  frameCount,
  playing,
  onNext,
  onPrevious,
  onPlayPause,
  onReplay,
  onSeek,
}: {
  frameIndex: number;
  frameCount: number;
  playing: boolean;
  onNext: () => void;
  onPrevious: () => void;
  onPlayPause: () => void;
  onReplay: () => void;
  onSeek: (value: number) => void;
}) {
  return (
    <fieldset className={styles.controls}>
      <legend className="sr-only">Demo playback controls</legend>
      <div className={styles.controlButtons}>
        <button type="button" onClick={onPrevious} aria-label="Previous demo step">
          <ChevronLeft size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onPlayPause}
          aria-label={playing ? 'Pause demo' : 'Play demo'}
        >
          {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
        </button>
        <button type="button" onClick={onNext} aria-label="Next demo step">
          <ChevronRight size={16} aria-hidden="true" />
        </button>
        <button type="button" onClick={onReplay} aria-label="Replay demo">
          <RotateCcw size={15} aria-hidden="true" />
        </button>
      </div>
      <label className={styles.seek}>
        <span className="sr-only">Demo step</span>
        <input
          type="range"
          min={0}
          max={Math.max(frameCount - 1, 0)}
          step={1}
          value={frameIndex}
          onChange={(event) => onSeek(Number(event.target.value))}
          aria-valuetext={`Step ${frameIndex + 1} of ${frameCount}`}
        />
        <span>
          {frameIndex + 1} / {frameCount}
        </span>
      </label>
    </fieldset>
  );
}

export function DemoVideo({ video }: { video: DemoVideoConfig }) {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [frameIndex, setFrameIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const frames = video.sequence ?? [];
  const currentFrame = frames[frameIndex] ?? frames[0];

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    setPlaying(!reducedMotion);
  }, [reducedMotion]);

  useEffect(() => {
    if (frames.length < 2 || !playing) return;
    const frameDurationMs = ((video.durationSeconds ?? 24) * 1000) / frames.length;
    const timer = window.setInterval(() => {
      setFrameIndex((current) => (current + 1) % frames.length);
    }, frameDurationMs);
    return () => window.clearInterval(timer);
  }, [frames.length, playing, video.durationSeconds]);

  const move = (offset: number) => {
    if (!frames.length) return;
    setFrameIndex((current) => (current + offset + frames.length) % frames.length);
  };

  if (video.src) {
    return (
      <video
        className={styles.video}
        src={video.src}
        poster={video.poster}
        autoPlay={!reducedMotion}
        muted
        loop
        playsInline
        controls
        preload="metadata"
        aria-label={video.accessibleLabel}
      >
        {video.captions && (
          <track
            kind="captions"
            src={video.captions}
            srcLang="en"
            label="English captions"
            default
          />
        )}
        Your browser does not support embedded video. Read the demo description instead.
      </video>
    );
  }

  if (currentFrame) {
    return (
      <fieldset className={styles.sequence}>
        <legend className="sr-only">{video.accessibleLabel}</legend>
        <div className={styles.frames}>
          {frames.map((frame) => (
            <SequenceFrame key={frame.id} frame={frame} active={frame.id === currentFrame.id} />
          ))}
        </div>
        <div className={styles.caption} aria-live="polite">
          <span>{currentFrame.caption}</span>
          {reducedMotion && <small>Animation paused for reduced motion.</small>}
        </div>
        <SequenceControls
          frameIndex={frameIndex}
          frameCount={frames.length}
          playing={playing}
          onNext={() => move(1)}
          onPrevious={() => move(-1)}
          onPlayPause={() => setPlaying((current) => !current)}
          onReplay={() => {
            setFrameIndex(0);
            setPlaying(!reducedMotion);
          }}
          onSeek={(value) => {
            setFrameIndex(value);
            setPlaying(false);
          }}
        />
      </fieldset>
    );
  }

  return (
    <div className={styles.sequence} role="img" aria-label={video.accessibleLabel}>
      <Image
        src={video.poster}
        alt={video.accessibleLabel}
        fill
        sizes="(max-width: 760px) 92vw, 30vw"
        className={styles.poster}
        unoptimized
      />
      <div className={styles.caption}>
        <span>Explore this real PaidQuick screen.</span>
      </div>
    </div>
  );
}
