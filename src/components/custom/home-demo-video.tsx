// @polsia:user-owned — homepage demo video with an English/Spanish switch and a free-invoice CTA.
'use client';

import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useId, useState } from 'react';
import styles from './home-demo-video.module.css';

type DemoLanguage = 'en' | 'es';

const VIDEO_VERSION = '10';

const demoVideos: Record<
  DemoLanguage,
  { src: string; poster: string; label: string; cta: string; href: string; tab: string }
> = {
  en: {
    src: `/videos/paidquick-home-en.mp4?v=${VIDEO_VERSION}`,
    poster: `/videos/paidquick-home-en-poster.jpg?v=${VIDEO_VERSION}`,
    label:
      'PaidQuick demo video in English: William, the founder, makes a free invoice for Rivera Painting Co., sends an estimate with a $600 deposit, and shows the client paying directly, reporting the payment, and the business confirming it.',
    cta: 'Create Your Free Invoice',
    href: '/invoice',
    tab: 'English',
  },
  es: {
    src: `/videos/paidquick-home-es.mp4?v=${VIDEO_VERSION}`,
    poster: `/videos/paidquick-home-es-poster.jpg?v=${VIDEO_VERSION}`,
    label:
      'Video de PaidQuick en español: William, el fundador, hace una factura gratis para Rivera Painting Co., envía una cotización con un depósito de $600 y muestra cómo la clienta paga directo, avisa el pago y el negocio lo confirma.',
    cta: 'Crea tu factura gratis',
    href: '/invoice?lang=es',
    tab: 'Español',
  },
};

export function HomeDemoVideo({ defaultLanguage = 'en' }: { defaultLanguage?: DemoLanguage }) {
  const [language, setLanguage] = useState<DemoLanguage>(defaultLanguage);
  const groupId = useId();
  const video = demoVideos[language];

  return (
    <div className={styles.wrap}>
      <fieldset className={styles.switch}>
        <legend className={styles.legend}>
          {defaultLanguage === 'es' ? 'Idioma del video' : 'Video language'}
        </legend>
        {(Object.keys(demoVideos) as DemoLanguage[]).map((key) => (
          <button
            key={key}
            type="button"
            id={`${groupId}-${key}`}
            lang={key}
            className={styles.switchButton}
            aria-pressed={language === key}
            onClick={() => setLanguage(key)}
          >
            {demoVideos[key].tab}
          </button>
        ))}
      </fieldset>
      <div className={styles.frame}>
        {/* biome-ignore lint/a11y/useMediaCaption: captions are burned into the video frames. */}
        <video
          key={language}
          className={styles.video}
          controls
          playsInline
          preload="none"
          width={720}
          height={1280}
          poster={video.poster}
          aria-label={video.label}
          lang={language}
        >
          <source src={video.src} type="video/mp4" />
        </video>
      </div>
      <Link href={video.href} className={styles.cta} lang={language}>
        {video.cta} <ArrowRight aria-hidden="true" className={styles.ctaIcon} />
      </Link>
    </div>
  );
}
