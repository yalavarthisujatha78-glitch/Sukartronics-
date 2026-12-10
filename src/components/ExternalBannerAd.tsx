import React from 'react';

export type ExternalBannerVariant = '160x300' | '468x60';

const BANNER_CONFIGS: Record<
  ExternalBannerVariant,
  { key: string; width: number; height: number; src: string; title: string }
> = {
  '160x300': {
    key: 'a4b6c08f63298b983be69bc9a4ae6ccf',
    width: 160,
    height: 300,
    src: 'https://bicea.org/22/a4b6c08f63298b983be69bc9a4ae6ccf',
    title: 'Sponsored 160x300 Banner',
  },
  '468x60': {
    key: '5f198905f0d2ba65fcb4aa2413648fa7',
    width: 468,
    height: 60,
    src: 'https://bicea.org/22/5f198905f0d2ba65fcb4aa2413648fa7',
    title: 'Sponsored 468x60 Banner',
  },
};

function buildBannerSrcDoc(variant: ExternalBannerVariant): string {
  const cfg = BANNER_CONFIGS[variant];
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <style>
      html, body {
        margin: 0;
        padding: 0;
        width: ${cfg.width}px;
        height: ${cfg.height}px;
        overflow: hidden;
        background: transparent;
      }
    </style>
  </head>
  <body>
    <script>
      atOptions = {
        'key' : '${cfg.key}',
        'format' : 'iframe',
        'height' : ${cfg.height},
        'width' : ${cfg.width},
        'params' : {}
      };
    </script>
    <script data-cfasync="false" src="${cfg.src}"></script>
  </body>
</html>`;
}

interface ExternalBannerAdProps {
  variant: ExternalBannerVariant;
}

export const ExternalBannerAd: React.FC<ExternalBannerAdProps> = ({ variant }) => {
  const cfg = BANNER_CONFIGS[variant];
  const srcDoc = buildBannerSrcDoc(variant);

  return (
    <aside
      aria-label="Advertisement"
      className="w-full py-4 flex flex-col items-center justify-center"
    >
      <p className="mb-1.5 text-[11px] font-mono text-zinc-500 dark:text-zinc-500">
        Advertisement
      </p>
      <div className="max-w-full h-scroll-bar flex justify-center">
        <div
          style={{ width: cfg.width, height: cfg.height }}
          className="shrink-0 rounded-lg overflow-hidden border border-zinc-200/80 dark:border-[#222936] bg-white/60 dark:bg-[#0E121A] flex items-center justify-center"
        >
          <iframe
            title={cfg.title}
            srcDoc={srcDoc}
            width={cfg.width}
            height={cfg.height}
            scrolling="no"
            frameBorder={0}
            style={{ width: cfg.width, height: cfg.height }}
            className="border-0 block"
            sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation"
          />
        </div>
      </div>
    </aside>
  );
};
