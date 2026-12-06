// @polsia:user-owned — app-specific full-size demo player and walkthrough dialog.
'use client';

import { ChevronLeft, ChevronRight, Maximize2, Pause, Play, RotateCcw } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import type { DemoVideo as DemoVideoConfig, DemoVideoFrame } from '@/lib/business/landing/types';
import { Reveal } from '../motion-kit/reveal';
import { DemoVideo } from './demo-video';
import styles from './demo-video-grid.module.css';

const TAB_LABELS = ['Invoice & get paid', 'Estimate → invoice', 'Budget'] as const;

const FRAME_SIZES: Record<
  string,
  {
    width: number;
    height: number;
    displayHeight?: number;
    fit?: 'cover' | 'contain';
    position?: string;
  }
> = {
  '/landing/paidquick-invoice-hero-crop.png': { width: 1216, height: 800 },
  '/landing/paidquick-dashboard-crop.png': { width: 1120, height: 700 },
  '/landing/paidquick-hosted-invoice-phone-crop.png': {
    width: 750,
    height: 1050,
    displayHeight: 760,
    fit: 'cover',
    position: 'top',
  },
  '/landing/paidquick-estimate-workspace-sent-clean.png': { width: 1280, height: 900 },
  '/landing/paidquick-estimate-review.png': {
    width: 1280,
    height: 1086,
    displayHeight: 760,
    fit: 'cover',
    position: 'bottom',
  },
  '/landing/paidquick-estimate-review-clean-final.png': {
    width: 1280,
    height: 980,
    displayHeight: 760,
    fit: 'cover',
    position: 'bottom',
  },
  '/landing/paidquick-estimate-hosted-invoice.png': { width: 832, height: 734 },
  '/landing/paidquick-budget-income.png': {
    width: 1440,
    height: 1238,
    displayHeight: 760,
    fit: 'cover',
    position: 'top',
  },
  '/landing/paidquick-budget-bill.png': {
    width: 1440,
    height: 1238,
    displayHeight: 760,
    fit: 'cover',
    position: 'top',
  },
  '/landing/paidquick-budget-totals-final.png': {
    width: 1440,
    height: 1238,
    displayHeight: 760,
    fit: 'cover',
    position: 'top',
  },
};

type DemoPlayerProps = {
  video: DemoVideoConfig;
  frameIndex: number;
  playing: boolean;
  reducedMotion: boolean;
  fullscreen?: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onPlayPause: () => void;
  onReplay: () => void;
  onSeek: (value: number) => void;
  onOpenFullscreen: () => void;
};

function frameSize(frame: DemoVideoFrame) {
  return FRAME_SIZES[frame.src] ?? { width: 1440, height: 900 };
}

function ScreenshotStage({
  frame,
  fullscreen,
  onOpenFullscreen,
}: {
  frame: DemoVideoFrame;
  fullscreen?: boolean;
  onOpenFullscreen: () => void;
}) {
  const size = frameSize(frame);
  const displayHeight = size.displayHeight ?? size.height;

  return (
    <div className={styles.stage}>
      <button
        type="button"
        className={styles.screenshotButton}
        onClick={onOpenFullscreen}
        aria-label={`${fullscreen ? 'Keep viewing' : 'Open full screen'}: ${frame.alt}`}
      >
        <span
          className={styles.imageWrap}
          style={{
            width: `min(100%, ${size.width}px)`,
            aspectRatio: `${size.width} / ${displayHeight}`,
          }}
        >
          <Image
            src={frame.src}
            alt={frame.alt}
            fill
            sizes="(max-width: 760px) calc(100vw - 2rem), min(1100px, 100vw)"
            className={`${styles.screenshot} ${size.fit === 'cover' ? styles.screenshotCrop : ''}`}
            style={{ objectPosition: size.position ?? 'center' }}
            unoptimized
            priority
          />
        </span>
        {!fullscreen && (
          <span className={styles.imageHint}>
            <Maximize2 size={15} aria-hidden="true" />
            Tap image to enlarge
          </span>
        )}
      </button>
    </div>
  );
}

function SequenceControls({
  frameIndex,
  frameCount,
  playing,
  fullscreen,
  onNext,
  onPrevious,
  onPlayPause,
  onReplay,
  onSeek,
  onOpenFullscreen,
}: {
  frameIndex: number;
  frameCount: number;
  playing: boolean;
  fullscreen?: boolean;
  onNext: () => void;
  onPrevious: () => void;
  onPlayPause: () => void;
  onReplay: () => void;
  onSeek: (value: number) => void;
  onOpenFullscreen: () => void;
}) {
  return (
    <fieldset className={styles.controls}>
      <legend className="sr-only">Demo playback controls</legend>
      <div className={styles.controlButtons}>
        <button type="button" onClick={onPrevious} aria-label="Previous demo step">
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onPlayPause}
          aria-label={playing ? 'Pause demo' : 'Play demo'}
          aria-pressed={playing}
        >
          {playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
        </button>
        <button type="button" onClick={onNext} aria-label="Next demo step">
          <ChevronRight size={18} aria-hidden="true" />
        </button>
        <button type="button" onClick={onReplay} aria-label="Replay demo">
          <RotateCcw size={16} aria-hidden="true" />
        </button>
      </div>
      <label className={styles.seek}>
        <span className={styles.seekLabel}>
          Step {frameIndex + 1} of {frameCount}
        </span>
        <input
          type="range"
          min={0}
          max={Math.max(frameCount - 1, 0)}
          step={1}
          value={frameIndex}
          onChange={(event) => onSeek(Number(event.target.value))}
          aria-label="Demo step"
          aria-valuetext={`Step ${frameIndex + 1} of ${frameCount}`}
        />
      </label>
      {!fullscreen && (
        <button type="button" className={styles.fullscreenButton} onClick={onOpenFullscreen}>
          <Maximize2 size={16} aria-hidden="true" />
          Full screen
        </button>
      )}
    </fieldset>
  );
}

function DemoPlayer({
  video,
  frameIndex,
  playing,
  reducedMotion,
  fullscreen = false,
  onPrevious,
  onNext,
  onPlayPause,
  onReplay,
  onSeek,
  onOpenFullscreen,
}: DemoPlayerProps) {
  const frames = video.sequence ?? [];
  const currentFrame = frames[frameIndex] ?? frames[0];

  if (!currentFrame) return null;

  return (
    <div className={`${styles.player} ${fullscreen ? styles.playerFullscreen : ''}`}>
      <ScreenshotStage
        frame={currentFrame}
        fullscreen={fullscreen}
        onOpenFullscreen={onOpenFullscreen}
      />
      <div className={styles.playerDetails}>
        <p className={styles.stepCaption} aria-live="polite">
          {currentFrame.caption}
        </p>
        {reducedMotion && <p className={styles.motionNote}>Animation paused for reduced motion.</p>}
        <SequenceControls
          frameIndex={frameIndex}
          frameCount={frames.length}
          playing={playing}
          fullscreen={fullscreen}
          onNext={onNext}
          onPrevious={onPrevious}
          onPlayPause={onPlayPause}
          onReplay={onReplay}
          onSeek={onSeek}
          onOpenFullscreen={onOpenFullscreen}
        />
      </div>
    </div>
  );
}

type DemoVideoGridProps = {
  videos: DemoVideoConfig[];
  walkthroughVideo?: DemoVideoConfig;
  walkthroughOpen: boolean;
  onOpenWalkthrough: () => void;
  onCloseWalkthrough: () => void;
  showHeader?: boolean;
};

export function DemoVideoGrid({
  videos,
  walkthroughVideo,
  walkthroughOpen,
  onOpenWalkthrough,
  onCloseWalkthrough,
  showHeader = true,
}: DemoVideoGridProps) {
  const demos = useMemo(() => videos.slice(0, TAB_LABELS.length), [videos]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [frameIndex, setFrameIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [motionPreferenceReady, setMotionPreferenceReady] = useState(false);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const activeVideo = demos[activeIndex] ?? demos[0];
  const frames = activeVideo?.sequence ?? [];

  useEffect(() => {
    const requestedDemo = new URLSearchParams(window.location.search).get('demo');
    if (requestedDemo !== 'estimate-to-invoice') return;
    const estimateIndex = demos.findIndex((video) => video.id === 'estimate-to-invoice');
    if (estimateIndex >= 0) {
      setActiveIndex(estimateIndex);
      setFrameIndex(0);
    }
  }, [demos]);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      setReducedMotion(query.matches);
      setMotionPreferenceReady(true);
      setPlaying(!query.matches);
    };
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (frames.length < 2 || !playing || reducedMotion) return;
    const frameDurationMs = ((activeVideo?.durationSeconds ?? 24) * 1000) / frames.length;
    const timer = window.setInterval(() => {
      setFrameIndex((current) => (current + 1) % frames.length);
    }, frameDurationMs);
    return () => window.clearInterval(timer);
  }, [activeVideo?.durationSeconds, frames.length, playing, reducedMotion]);

  if (!activeVideo) return null;

  const selectDemo = (index: number) => {
    setActiveIndex(index);
    setFrameIndex(0);
    setPlaying(motionPreferenceReady && !reducedMotion);
  };

  const move = (offset: number) => {
    setFrameIndex((current) => (current + offset + frames.length) % frames.length);
  };

  const playerProps: Omit<DemoPlayerProps, 'fullscreen'> = {
    video: activeVideo,
    frameIndex,
    playing,
    reducedMotion,
    onPrevious: () => move(-1),
    onNext: () => move(1),
    onPlayPause: () => setPlaying((current) => !current),
    onReplay: () => {
      setFrameIndex(0);
      setPlaying(motionPreferenceReady && !reducedMotion);
    },
    onSeek: (value) => {
      setFrameIndex(value);
      setPlaying(false);
    },
    onOpenFullscreen: () => setFullscreenOpen(true),
  };

  return (
    <>
      {showHeader && (
        <Reveal as="div" className={styles.headerReveal}>
          <div className={styles.header}>
            <div>
              <p className={styles.eyebrow}>Real app demos</p>
              <h3>See the work move from client yes to money left.</h3>
            </div>
            {walkthroughVideo && (
              <button
                type="button"
                className={styles.walkthroughButton}
                onClick={onOpenWalkthrough}
              >
                <Play size={17} aria-hidden="true" />
                Watch how it works (60 sec)
              </button>
            )}
          </div>
        </Reveal>
      )}
      <Reveal as="div" className={styles.playerReveal}>
        <div className={styles.playerCard}>
          <div className={styles.tabs} role="tablist" aria-label="PaidQuick product demos">
            {demos.map((video, index) => (
              <button
                type="button"
                role="tab"
                id={`demo-tab-${video.id}`}
                aria-selected={index === activeIndex}
                aria-controls="demo-tabpanel"
                tabIndex={index === activeIndex ? 0 : -1}
                className={`${styles.tab} ${index === activeIndex ? styles.tabActive : ''}`}
                key={video.id}
                onClick={() => selectDemo(index)}
              >
                {TAB_LABELS[index]}
              </button>
            ))}
          </div>
          <div
            id="demo-tabpanel"
            role="tabpanel"
            aria-labelledby={`demo-tab-${activeVideo.id}`}
            className={styles.panel}
          >
            <DemoPlayer {...playerProps} />
          </div>
        </div>
      </Reveal>
      <Dialog open={fullscreenOpen} onOpenChange={setFullscreenOpen}>
        <DialogContent
          className={styles.fullscreenDialog}
          aria-describedby="paidquick-demo-fullscreen-description"
        >
          <DialogTitle className={styles.fullscreenTitle}>{activeVideo.title}</DialogTitle>
          <DialogDescription
            id="paidquick-demo-fullscreen-description"
            className={styles.fullscreenDescription}
          >
            Full-screen view of the selected PaidQuick demo. Press Escape to close.
          </DialogDescription>
          <DemoPlayer {...playerProps} fullscreen />
        </DialogContent>
      </Dialog>
      {walkthroughVideo && (
        <Dialog open={walkthroughOpen} onOpenChange={(open) => !open && onCloseWalkthrough()}>
          <DialogContent
            className={styles.dialog}
            aria-describedby={`${walkthroughVideo.id}-dialog-description`}
          >
            <DialogTitle>{walkthroughVideo.title}</DialogTitle>
            <DialogDescription id={`${walkthroughVideo.id}-dialog-description`}>
              {walkthroughVideo.description}
            </DialogDescription>
            <div className={styles.dialogMedia}>
              <DemoVideo video={walkthroughVideo} />
            </div>
            <button type="button" className={styles.closeButton} onClick={onCloseWalkthrough}>
              Close walkthrough
            </button>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
