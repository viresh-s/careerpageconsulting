import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  DotsThreeOutline,
  EnvelopeSimple,
  FacebookLogo,
  InstagramLogo,
  LinkedinLogo,
  ShareNetwork,
  TelegramLogo,
  WhatsappLogo,
  XLogo,
} from '@phosphor-icons/react';

interface ShareMenuProps {
  title: string;
  slug: string;
  department: string;
  location: string;
  label?: string;
  buttonClassName?: string;
}

const DEFAULT_BUTTON_CLASS =
  'inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:border-blue-700 hover:text-blue-700';

export default function ShareMenu({
  title,
  slug,
  department,
  location,
  label = 'Share',
  buttonClassName = DEFAULT_BUTTON_CLASS,
}: ShareMenuProps) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState('');
  const [copiedKey, setCopiedKey] = useState<'link' | 'insta' | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/jobs?job=${encodeURIComponent(slug)}`
      : `https://careerpageconsulting.com/jobs?job=${encodeURIComponent(slug)}`;

  const meta = [location, department].filter(Boolean).join(' · ');
  const shareText = meta
    ? `Check out this opening at Careerpage Consulting: ${title} (${meta})`
    : `Check out this opening at Careerpage Consulting: ${title}`;
  const fullMessage = `${shareText}\n${shareUrl}`;

  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(shareText);
  const encodedMessage = encodeURIComponent(fullMessage);
  const encodedSubject = encodeURIComponent(`${title} | Careerpage Consulting`);

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    if (!open) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        event.target instanceof Node &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  function flashStatus(message: string, key: 'link' | 'insta') {
    setStatus(message);
    setCopiedKey(key);
    window.setTimeout(() => {
      setStatus('');
      setCopiedKey(null);
    }, 2200);
  }

  async function copyUrl(key: 'link' | 'insta', message: string) {
    try {
      await navigator.clipboard.writeText(shareUrl);
      flashStatus(message, key);
    } catch {
      window.prompt('Copy this job link', shareUrl);
    }
  }

  async function handleNativeShare() {
    try {
      await navigator.share({
        title: `${title} | Careerpage Consulting`,
        text: shareText,
        url: shareUrl,
      });
      setOpen(false);
    } catch {
      // User dismissed the native share sheet.
    }
  }

  const platforms = [
    {
      name: 'WhatsApp',
      href: `https://wa.me/?text=${encodedMessage}`,
      icon: WhatsappLogo,
      color: 'text-emerald-600',
      weight: 'fill' as const,
    },
    {
      name: 'LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      icon: LinkedinLogo,
      color: 'text-[#0A66C2]',
      weight: 'fill' as const,
    },
    {
      name: 'X (Twitter)',
      href: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
      icon: XLogo,
      color: 'text-slate-900',
      weight: 'fill' as const,
    },
    {
      name: 'Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      icon: FacebookLogo,
      color: 'text-[#1877F2]',
      weight: 'fill' as const,
    },
    {
      name: 'Telegram',
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
      icon: TelegramLogo,
      color: 'text-[#229ED9]',
      weight: 'fill' as const,
    },
    {
      name: 'Email',
      href: `mailto:?subject=${encodedSubject}&body=${encodedMessage}`,
      icon: EnvelopeSimple,
      color: 'text-blue-700',
      weight: 'duotone' as const,
    },
  ];

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={buttonClassName}
      >
        <ShareNetwork size={15} aria-hidden="true" />
        {label}
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label="Close share menu"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[119] bg-slate-950/20 sm:hidden"
          />
          <div
            role="menu"
            aria-label="Share this role"
            className="fixed inset-x-3 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-[120] sm:absolute sm:inset-auto sm:left-0 sm:top-full sm:z-30 sm:mt-2 sm:max-w-[calc(100vw-3rem)]"
          >
            <div className="no-scrollbar mx-auto flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-[0_20px_50px_-14px_rgba(7,66,201,0.34)]">
            {platforms.map(({ name, href, icon: Icon, color, weight }) => (
              <a
                key={name}
                role="menuitem"
                href={href}
                target={name === 'Email' ? undefined : '_blank'}
                rel={name === 'Email' ? undefined : 'noopener noreferrer'}
                aria-label={`Share on ${name}`}
                title={name}
                onClick={() => setOpen(false)}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl transition-all hover:-translate-y-0.5 hover:bg-slate-100"
              >
                <Icon size={20} weight={weight} className={color} aria-hidden="true" />
              </a>
            ))}

            <button
              type="button"
              role="menuitem"
              aria-label="Copy link for Instagram"
              title="Instagram"
              onClick={() => copyUrl('insta', 'Link copied for Instagram')}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl transition-all hover:-translate-y-0.5 hover:bg-slate-100"
            >
              {copiedKey === 'insta' ? (
                <Check size={18} className="text-blue-700" aria-hidden="true" />
              ) : (
                <InstagramLogo
                  size={20}
                  weight="fill"
                  className="text-[#E1306C]"
                  aria-hidden="true"
                />
              )}
            </button>

            <span aria-hidden="true" className="mx-0.5 h-6 w-px shrink-0 bg-slate-200" />

            <button
              type="button"
              role="menuitem"
              aria-label="Copy job link"
              title="Copy link"
              onClick={() => copyUrl('link', 'Link copied')}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl transition-all hover:-translate-y-0.5 hover:bg-slate-100"
            >
              {copiedKey === 'link' ? (
                <Check size={18} className="text-blue-700" aria-hidden="true" />
              ) : (
                <Copy size={19} className="text-slate-600" aria-hidden="true" />
              )}
            </button>

            {canNativeShare && (
              <button
                type="button"
                role="menuitem"
                aria-label="More share options"
                title="More options"
                onClick={handleNativeShare}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl transition-all hover:-translate-y-0.5 hover:bg-slate-100"
              >
                <DotsThreeOutline
                  size={19}
                  weight="duotone"
                  className="text-blue-700"
                  aria-hidden="true"
                />
              </button>
            )}
          </div>

          <span
            role="status"
            aria-live="polite"
            className={
              status
                ? 'mx-auto mt-1.5 block w-fit rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-blue-700 shadow-sm sm:mx-0'
                : 'sr-only'
            }
          >
            {status}
          </span>
          </div>
        </>
      )}
    </div>
  );
}
