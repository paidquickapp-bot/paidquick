// @polsia:user-owned — focused coverage for the shared homepage demo player.

import type { ReactNode } from 'react';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DemoVideoGrid } from '@/components/custom/landing/demo-video-grid';
import { landingConfig } from '@/lib/business/landing/config';
import type { DemoVideo } from '@/lib/business/landing/types';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock('@/components/custom/landing/demo-video-grid.module.css', () => ({ default: {} }));
vi.mock('@/components/custom/landing/demo-video.module.css', () => ({ default: {} }));
vi.mock('@/components/custom/landing/screenshot-lightbox.module.css', () => ({ default: {} }));
vi.mock('@/components/custom/motion-kit/motion-kit.module.css', () => ({ default: {} }));
vi.mock('@/components/custom/motion-kit/reveal', () => ({
  Reveal: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
vi.mock('lucide-react', () => {
  const Icon = () => <span aria-hidden="true" />;
  return {
    ChevronLeft: Icon,
    ChevronRight: Icon,
    Maximize2: Icon,
    Pause: Icon,
    Play: Icon,
    RotateCcw: Icon,
  };
});
vi.mock('next/image', () => ({
  default: ({
    fill: _fill,
    priority: _priority,
    unoptimized: _unoptimized,
    ...props
    // biome-ignore lint/a11y/useAltText: the mocked next/image passes alt through props
  }: Record<string, unknown>) => <img {...props} />,
}));

vi.mock('@/components/ui/dialog', async () => {
  const React = await import('react');
  const Context = React.createContext<(() => void) | null>(null);
  const Dialog = ({
    open,
    onOpenChange,
    children,
  }: {
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    children: ReactNode;
  }) => (
    <Context.Provider value={() => onOpenChange?.(false)}>
      {open ? children : null}
    </Context.Provider>
  );
  const DialogContent = ({
    children,
    ...props
  }: { children: ReactNode } & Record<string, unknown>) => {
    const close = React.useContext(Context);
    React.useEffect(() => {
      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') close?.();
      };
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }, [close]);
    return (
      <div role="dialog" {...props}>
        <button type="button" aria-label="Close" onClick={() => close?.()}>
          Close
        </button>
        {children}
      </div>
    );
  };
  const DialogDescription = ({
    children,
    ...props
  }: { children: ReactNode } & Record<string, unknown>) => <p {...props}>{children}</p>;
  const DialogTitle = ({
    children,
    ...props
  }: { children: ReactNode } & Record<string, unknown>) => <h2 {...props}>{children}</h2>;
  return { Dialog, DialogContent, DialogDescription, DialogTitle };
});

const demoSection = landingConfig.sections.find((section) => section.id === 'demo');
if (!demoSection || demoSection.type !== 'features' || !demoSection.videos) {
  throw new Error('The homepage demo section is missing its supplied sequences.');
}
const videos = demoSection.videos as DemoVideo[];

function renderPlayer() {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => {
    root.render(
      <DemoVideoGrid
        videos={videos}
        walkthroughOpen={false}
        onOpenWalkthrough={() => undefined}
        onCloseWalkthrough={() => undefined}
      />,
    );
  });
  return { container, root };
}

describe('homepage demo player', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: () => ({
        matches: false,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      }),
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('exposes exactly three labelled tabs and resets the panel to step one', () => {
    const { container, root } = renderPlayer();
    const tabs = [...container.querySelectorAll('[role="tab"]')];
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      'Invoice & get paid',
      'Estimate → invoice',
      'Budget',
    ]);
    expect(container.querySelector('[role="tabpanel"]')?.getAttribute('aria-labelledby')).toBe(
      'demo-tab-invoice-cash-app',
    );

    act(() => {
      (tabs[1] as HTMLButtonElement).click();
    });
    expect(container.querySelector('[role="tabpanel"]')?.getAttribute('aria-labelledby')).toBe(
      'demo-tab-estimate-to-invoice',
    );
    expect(container.querySelector('input[type="range"]')?.getAttribute('value')).toBe('0');
    // Step one of the estimate demo is showing (its caption comes from the landing config).
    expect(container.textContent).toContain(videos[1]?.sequence?.[0]?.caption ?? 'missing caption');
    act(() => root.unmount());
  });

  it('keeps autoplay, pause/play, replay, seeking, and full-screen state shared', () => {
    const { container, root } = renderPlayer();
    act(() => {
      vi.advanceTimersByTime(8001);
    });
    expect(container.textContent).toContain('Keep the sent invoice and payment destinations');

    act(() => {
      container
        .querySelector('button[aria-label="Pause demo"]')
        ?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(container.querySelector('button[aria-label="Play demo"]')).not.toBeNull();

    act(() => {
      container
        .querySelector('button[aria-label="Next demo step"]')
        ?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(container.textContent).toContain('Your client opens the invoice');

    act(() => {
      container
        .querySelector('button[aria-label="Replay demo"]')
        ?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(container.textContent).toContain('Create the invoice and send');
    expect(container.querySelector('button[aria-label="Pause demo"]')).not.toBeNull();

    const range = container.querySelector('input[type="range"]') as HTMLInputElement;
    act(() => {
      const setNativeValue = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value',
      )?.set;
      setNativeValue?.call(range, '2');
      range.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(container.textContent).toContain('Your client opens the invoice');
    expect(container.querySelector('button[aria-label^="Open full screen"]')).not.toBeNull();

    act(() => {
      container
        .querySelector('button[aria-label^="Open full screen"]')
        ?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(container.querySelector('[role="dialog"]')?.textContent).toContain(
      'Your client opens the invoice',
    );
    expect(container.querySelectorAll('button[aria-label="Play demo"]')).toHaveLength(2);

    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(container.querySelector('[role="dialog"]')).toBeNull();

    act(() => {
      container
        .querySelector('button[aria-label^="Open full screen"]')
        ?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    act(() => {
      container
        .querySelector('[role="dialog"] button[aria-label="Close"]')
        ?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(container.querySelector('[role="dialog"]')).toBeNull();
    act(() => root.unmount());
  });
});
