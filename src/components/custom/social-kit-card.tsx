// @polsia:user-owned — "Ready-to-post kit" in Refer & Earn: reels and posts with captions that
// already carry the member's referral link. Copy the caption, then download or share the media.
'use client';

import { Check, Copy, Download, Share2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { DashboardCard } from '@/components/custom/dashboard/dashboard-card';
import { Button } from '@/components/ui/button';
import {
  SOCIAL_KIT_ITEMS,
  type SocialKitItem,
  type SocialKitKind,
  type SocialKitLanguage,
  socialKitCaption,
  socialKitMediaPath,
  socialKitPosterPath,
} from '@/lib/business/social-kit';

const LABELS = {
  en: {
    copy: 'Copy caption',
    copied: 'Copied',
    download: 'Download',
    share: 'Share',
    reels: 'Reels',
    posts: 'Posts',
    copyError: 'Could not copy. Select the caption and copy it manually.',
    sharedHint: 'Caption copied. Paste it into your post.',
  },
  es: {
    copy: 'Copiar texto',
    copied: 'Copiado',
    download: 'Descargar',
    share: 'Compartir',
    reels: 'Reels',
    posts: 'Publicaciones',
    copyError: 'No se pudo copiar. Selecciona el texto y cópialo.',
    sharedHint: 'Texto copiado. Pégalo en tu publicación.',
  },
} as const;

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function KitItem({
  item,
  language,
  link,
}: {
  item: SocialKitItem;
  language: SocialKitLanguage;
  link: string;
}) {
  const [copied, setCopied] = useState(false);
  const labels = LABELS[language];
  const caption = socialKitCaption(item, language, link);
  const media = socialKitMediaPath(item, language);
  const fileName = media.split('/').pop() ?? 'paidquick';
  const isReel = item.kind === 'reel';

  async function onCopy() {
    if (await copyText(caption)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error(labels.copyError);
    }
  }

  // Phones: open the share sheet with the image/video attached (Instagram, TikTok, Facebook,
  // WhatsApp). Most apps drop the text, so the caption is copied first for pasting.
  async function onShare() {
    const copiedOk = await copyText(caption);
    try {
      const response = await fetch(media);
      const blob = await response.blob();
      const file = new File([blob], fileName, { type: blob.type });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: caption });
        if (copiedOk) toast.success(labels.sharedHint);
        return;
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
    }
    window.open(media, '_blank', 'noopener');
    if (copiedOk) toast.success(labels.sharedHint);
  }

  return (
    <li className="grid min-w-0 gap-3 rounded-xl border border-border/80 bg-card p-3">
      <div
        className={`overflow-hidden rounded-lg border border-border/60 bg-muted ${isReel ? 'mx-auto aspect-[9/16] w-full max-w-[220px]' : 'aspect-square w-full'}`}
      >
        {isReel ? (
          // biome-ignore lint/a11y/useMediaCaption: short promo clip; its spoken words are in the caption below.
          <video
            className="size-full object-cover"
            src={media}
            poster={socialKitPosterPath(item, language)}
            controls
            playsInline
            preload="none"
          />
        ) : (
          // biome-ignore lint/performance/noImgElement: static kit image, downloaded as-is.
          <img
            className="size-full object-cover"
            src={media}
            alt={item.title[language]}
            loading="lazy"
          />
        )}
      </div>
      <p className="text-sm font-semibold text-foreground" lang={language}>
        {item.title[language]}
      </p>
      <p
        className="max-h-32 overflow-y-auto whitespace-pre-line rounded-lg bg-muted/60 p-2.5 text-xs leading-5 text-muted-foreground"
        lang={language}
      >
        {caption}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" onClick={() => void onCopy()}>
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          {copied ? labels.copied : labels.copy}
        </Button>
        <Button asChild type="button" size="sm" variant="outline">
          <a href={media} download={fileName}>
            <Download aria-hidden="true" />
            {labels.download}
          </a>
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => void onShare()}>
          <Share2 aria-hidden="true" />
          {labels.share}
        </Button>
      </div>
    </li>
  );
}

function KitGroup({
  kind,
  language,
  link,
}: {
  kind: SocialKitKind;
  language: SocialKitLanguage;
  link: string;
}) {
  const items = SOCIAL_KIT_ITEMS.filter((item) => item.kind === kind);
  return (
    <section className="grid gap-3">
      <h3 className="text-sm font-semibold uppercase tracking-[0.08em] text-muted-foreground">
        {kind === 'reel' ? LABELS[language].reels : LABELS[language].posts}
      </h3>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <KitItem key={item.id} item={item} language={language} link={link} />
        ))}
      </ul>
    </section>
  );
}

export function SocialKitCard({
  link,
  initialLanguage,
}: {
  link: string;
  initialLanguage: SocialKitLanguage;
}) {
  const [language, setLanguage] = useState<SocialKitLanguage>(initialLanguage);

  return (
    <DashboardCard
      title="Ready-to-post kit"
      description="Reels (with voiceover and music) and posts for Instagram, TikTok, Facebook and WhatsApp. Your referral link is already in every caption: copy the caption, download (or share) the video or picture, paste, post."
    >
      <div className="grid gap-5">
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="mb-2 text-sm font-medium">Language</legend>
          {(['en', 'es'] as const).map((value) => (
            <Button
              key={value}
              type="button"
              size="sm"
              variant={language === value ? 'default' : 'outline'}
              aria-pressed={language === value}
              onClick={() => setLanguage(value)}
              lang={value}
            >
              {value === 'en' ? 'English' : 'Español'}
            </Button>
          ))}
        </fieldset>

        <ol className="grid gap-1 rounded-xl border border-primary/25 bg-primary/5 p-3 text-sm text-foreground sm:grid-cols-3">
          <li>
            <strong>1.</strong> Tap <em>Copy caption</em>.
          </li>
          <li>
            <strong>2.</strong> Tap <em>Download</em> (or <em>Share</em> on your phone).
          </li>
          <li>
            <strong>3.</strong> Post it and paste the caption. Reels already have a voiceover and
            music.
          </li>
        </ol>

        <KitGroup kind="reel" language={language} link={link} />
        <KitGroup kind="post" language={language} link={link} />
      </div>
    </DashboardCard>
  );
}
