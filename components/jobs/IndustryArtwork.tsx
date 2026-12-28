import type { ComponentType } from 'react';
import {
  AirplaneTilt,
  Briefcase,
  Broadcast,
  Buildings,
  Car,
  FirstAidKit,
  Gavel,
  GlobeHemisphereWest,
  GraduationCap,
  Handshake,
  Lightning,
  Megaphone,
  Plant,
  ShoppingBag,
  Truck,
  UsersThree,
} from '@phosphor-icons/react';
import {
  INDUSTRY_ASSETS_BASE,
  resolveIndustryVisual,
  type IndustryOverlayIconId,
} from '@/components/jobs/industryVisuals';

interface IconComponentProps {
  size?: number | string;
  weight?: 'thin' | 'light' | 'regular' | 'bold' | 'fill' | 'duotone';
  className?: string;
}

const OVERLAY_ICONS: Record<
  IndustryOverlayIconId,
  ComponentType<IconComponentProps>
> = {
  retail: ShoppingBag,
  healthcare: FirstAidKit,
  education: GraduationCap,
  logistics: Truck,
  aviation: AirplaneTilt,
  realestate: Buildings,
  legal: Gavel,
  hr: UsersThree,
  energy: Lightning,
  telecom: Broadcast,
  media: Megaphone,
  agriculture: Plant,
  public: GlobeHemisphereWest,
  sales: Handshake,
  automotive: Car,
  default: Briefcase,
};

const SIZE_CLASSES = {
  xs: { frame: 'h-8 w-8 rounded-md', width: 32, height: 32, icon: 12 },
  sm: { frame: 'h-10 w-10 rounded-lg', width: 40, height: 40, icon: 15 },
  md: { frame: 'h-12 w-12 rounded-xl', width: 48, height: 48, icon: 18 },
  lg: { frame: 'h-14 w-14 rounded-xl', width: 56, height: 56, icon: 21 },
} as const;

interface IndustryArtworkProps {
  department?: string;
  title?: string;
  size?: keyof typeof SIZE_CLASSES;
  className?: string;
  imgClassName?: string;
  lazy?: boolean;
}

export default function IndustryArtwork({
  department,
  title,
  size = 'lg',
  className = '',
  imgClassName = '',
  lazy = false,
}: IndustryArtworkProps) {
  const visual = resolveIndustryVisual(department, title);
  const OverlayIcon = visual.overlayIcon
    ? OVERLAY_ICONS[visual.overlayIcon]
    : null;
  const spec = SIZE_CLASSES[size];

  return (
    <span
      aria-hidden="true"
      className={`relative block ${spec.frame} shrink-0 overflow-hidden ${className}`}
    >
      <img
        src={`${INDUSTRY_ASSETS_BASE}${visual.svg}.svg`}
        alt=""
        width={spec.width}
        height={spec.height}
        loading={lazy ? 'lazy' : undefined}
        decoding="async"
        className={`absolute inset-0 h-full w-full object-cover object-center ${imgClassName}`}
      />
      {OverlayIcon && (
        <OverlayIcon
          size={spec.icon}
          weight="regular"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-white"
        />
      )}
    </span>
  );
}
