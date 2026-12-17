import { AudioLines, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Globe2, Heart, Info, LockKeyhole, Menu, Monitor, MoreHorizontal, Pause, Play, Radio, RadioTower, Search, Share2, Shuffle, SlidersHorizontal, Star, Tv, Video, Volume2, VolumeX, X } from "lucide-react";
import type { CSSProperties } from "react";

const icons = { audio: AudioLines, chevronDown: ChevronDown, chevronLeft: ChevronLeft, chevronRight: ChevronRight, help: CircleHelp, globe: Globe2, heart: Heart, info: Info, lock: LockKeyhole, menu: Menu, monitor: Monitor, more: MoreHorizontal, pause: Pause, play: Play, radio: Radio, search: Search, share: Share2, shuffle: Shuffle, filters: SlidersHorizontal, signal: RadioTower, star: Star, tv: Tv, webcam: Video, volume: Volume2, muted: VolumeX, close: X };

export default function Icon({ name, size = 22, className, style, fill }: { name: keyof typeof icons; size?: number; className?: string; style?: CSSProperties; fill?: boolean }) {
  const Component = icons[name];
  return <Component size={size} strokeWidth={1.8} className={className} style={style} fill={fill ? "currentColor" : "none"} aria-hidden="true" />;
}
