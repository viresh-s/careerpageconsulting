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
  xs: { frame: 'h-8 w-6 rounded', width: 24, height: 32, icon: 11 },
  sm: { frame: 'h-10 w-8 rounded-md', width: 32, height: 40, icon: 13 },
  md: { frame: 'h-12 w-9 rounded-lg', width: 36, height: 48, icon: 15 },
  lg: { frame: 'h-14 w-11 rounded-lg', width: 44, height: 56, icon: 18 },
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
      className={`relative grid ${spec.frame} shrink-0 place-items-center overflow-hidden ${className}`}
    >
      <img
        src={`${INDUSTRY_ASSETS_BASE}${visual.svg}.svg`}
        alt=""
        width={spec.width}
        height={spec.height}
        loading={lazy ? 'lazy' : undefined}
        decoding="async"
        className={`h-full w-full object-cover ${imgClassName}`}
      />
      {OverlayIcon && (
        <OverlayIcon
          size={spec.icon}
          weight="regular"
          className="absolute text-white"
        />
      )}
    </span>
  );
}
