import { ArrowsLeftRight } from '@phosphor-icons/react/dist/icons/ArrowsLeftRight';
import { BookOpen } from '@phosphor-icons/react/dist/icons/BookOpen';
import { CaretDown } from '@phosphor-icons/react/dist/icons/CaretDown';
import { ChartBar } from '@phosphor-icons/react/dist/icons/ChartBar';
import { ChatCircleText } from '@phosphor-icons/react/dist/icons/ChatCircleText';
import { Check } from '@phosphor-icons/react/dist/icons/Check';
import { CheckCircle } from '@phosphor-icons/react/dist/icons/CheckCircle';
import { FirstAidKit } from '@phosphor-icons/react/dist/icons/FirstAidKit';
import { Flame } from '@phosphor-icons/react/dist/icons/Flame';
import { House } from '@phosphor-icons/react/dist/icons/House';
import { Info } from '@phosphor-icons/react/dist/icons/Info';
import { List } from '@phosphor-icons/react/dist/icons/List';
import { MapPin } from '@phosphor-icons/react/dist/icons/MapPin';
import { Microphone } from '@phosphor-icons/react/dist/icons/Microphone';
import { Moon } from '@phosphor-icons/react/dist/icons/Moon';
import { PaperPlaneTilt } from '@phosphor-icons/react/dist/icons/PaperPlaneTilt';
import { Plant } from '@phosphor-icons/react/dist/icons/Plant';
import { Prohibit } from '@phosphor-icons/react/dist/icons/Prohibit';
import { ShareNetwork } from '@phosphor-icons/react/dist/icons/ShareNetwork';
import { ShieldCheck } from '@phosphor-icons/react/dist/icons/ShieldCheck';
import { SlidersHorizontal } from '@phosphor-icons/react/dist/icons/SlidersHorizontal';
import { Smiley } from '@phosphor-icons/react/dist/icons/Smiley';
import { SmileyMeh } from '@phosphor-icons/react/dist/icons/SmileyMeh';
import { SpeakerHigh } from '@phosphor-icons/react/dist/icons/SpeakerHigh';
import { Stop } from '@phosphor-icons/react/dist/icons/Stop';
import { Sun } from '@phosphor-icons/react/dist/icons/Sun';
import { Trash } from '@phosphor-icons/react/dist/icons/Trash';
import { UserCircle } from '@phosphor-icons/react/dist/icons/UserCircle';
import { UsersThree } from '@phosphor-icons/react/dist/icons/UsersThree';
import { Warning } from '@phosphor-icons/react/dist/icons/Warning';
import { WarningCircle } from '@phosphor-icons/react/dist/icons/WarningCircle';
import { WarningOctagon } from '@phosphor-icons/react/dist/icons/WarningOctagon';
import { Wind } from '@phosphor-icons/react/dist/icons/Wind';
import { X } from '@phosphor-icons/react/dist/icons/X';
import type { AqiCategoryId } from '../../domain/schemas';

export {
  ArrowsLeftRight,
  BookOpen,
  CaretDown,
  ChartBar,
  ChatCircleText,
  Check,
  CheckCircle,
  FirstAidKit,
  Flame,
  House,
  Info,
  List,
  MapPin,
  Microphone,
  Moon,
  PaperPlaneTilt,
  Plant,
  Prohibit,
  ShareNetwork,
  ShieldCheck,
  SlidersHorizontal,
  SpeakerHigh,
  Stop,
  Sun,
  Trash,
  UserCircle,
  UsersThree,
  Wind,
  X,
};

export function AqiCategoryIcon({
  category,
  size = 24,
  className = 'shrink-0',
}: {
  category: AqiCategoryId;
  size?: number;
  className?: string;
}) {
  switch (category) {
    case 'good':
      return <Smiley size={size} weight="regular" className={className} aria-hidden="true" />;
    case 'satisfactory':
      return <SmileyMeh size={size} weight="regular" className={className} aria-hidden="true" />;
    case 'moderate':
      return (
        <WarningCircle size={size} weight="regular" className={className} aria-hidden="true" />
      );
    case 'poor':
      return <Warning size={size} weight="regular" className={className} aria-hidden="true" />;
    case 'very_poor':
      return (
        <WarningOctagon size={size} weight="regular" className={className} aria-hidden="true" />
      );
    case 'severe':
      return <Prohibit size={size} weight="regular" className={className} aria-hidden="true" />;
  }
}

export function LandingBentoIcon({ kind }: { kind: 'home' | 'actions' | 'impact' }) {
  if (kind === 'home') {
    return (
      <House size={28} weight="duotone" className="text-[var(--saans-accent)]" aria-hidden="true" />
    );
  }
  if (kind === 'actions') {
    return (
      <ShieldCheck
        size={28}
        weight="duotone"
        className="text-[var(--saans-accent)]"
        aria-hidden="true"
      />
    );
  }
  return (
    <ChartBar
      size={28}
      weight="duotone"
      className="text-[var(--saans-accent)]"
      aria-hidden="true"
    />
  );
}

export function AqiStatusIcon({
  iconKey,
  className = 'shrink-0',
}: {
  iconKey: 'leaf' | 'check-circle' | 'cloud-haze' | 'mask' | 'alert-triangle' | 'shield-alert';
  className?: string;
}) {
  const categoryMap: Record<typeof iconKey, AqiCategoryId> = {
    leaf: 'good',
    'check-circle': 'satisfactory',
    'cloud-haze': 'moderate',
    mask: 'poor',
    'alert-triangle': 'very_poor',
    'shield-alert': 'severe',
  };
  return <AqiCategoryIcon category={categoryMap[iconKey]} size={24} className={className} />;
}

export function MicIcon({ className = '' }: { className?: string }) {
  return <Microphone size={20} weight="regular" className={className} aria-hidden="true" />;
}

export function SpeakerIcon({ className = '' }: { className?: string }) {
  return <SpeakerHigh size={20} weight="regular" className={className} aria-hidden="true" />;
}

export function PinIcon({ className = '' }: { className?: string }) {
  return <MapPin size={20} weight="regular" className={className} aria-hidden="true" />;
}

/** Lightweight decorative vector skyline fading through winter haze ribbons (<2 KB). */
export function HazeSkylineVector({ className = 'w-full h-24' }: { className?: string }) {
  return (
    <svg viewBox="0 0 420 96" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="saans-haze-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.03" />
          <stop offset="65%" stopColor="currentColor" stopOpacity="0.1" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.18" />
        </linearGradient>
      </defs>
      <path d="M0 70 Q95 58 210 66 T420 62 L420 96 L0 96 Z" fill="url(#saans-haze-sky)" />
      <path
        d="M0 54 Q130 42 260 50 T420 46 L420 96 L0 96 Z"
        fill="currentColor"
        fillOpacity="0.06"
      />
      <path
        d="M20 82 V52 H44 V82 M52 82 V40 H82 V82 M92 82 V58 H118 V82 M136 82 V32 H170 V82 M182 82 V48 H212 V82 M226 82 V36 H258 V82 M270 82 V54 H302 V82 M316 82 V44 H352 V82 M366 82 V60 H396 V82"
        stroke="currentColor"
        strokeOpacity="0.22"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
