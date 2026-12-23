import {
  Film, Award, BadgeIndianRupee, Download, Gem, Headphones, MousePointerClick, Palette, RefreshCw, UploadCloud,
  Wand2, Zap, Briefcase, Clapperboard, Heart, Image, Instagram, Megaphone, Mic, Smartphone, Sparkles, Youtube,
  Star, Clock, Shield, ShieldCheck, Camera, Video, Scissors, Layers, Music, Play, PlayCircle, MonitorPlay, Tv,
  Rocket, Target, ThumbsUp, Users, MessageCircle, CheckCircle2, Crown, Flame, Globe, Lightbulb, PenTool,
  Sun, Aperture, Clapperboard as ClapperboardIcon, Brush, Gift, TrendingUp, Timer, Send, Smile, Package,
} from 'lucide-react'

// Curated set (keeps bundle small vs. importing all lucide icons). Add names here as needed.
const ICONS = {
  Film, Award, BadgeIndianRupee, Download, Gem, Headphones, MousePointerClick, Palette, RefreshCw, UploadCloud,
  Wand2, Zap, Briefcase, Clapperboard: ClapperboardIcon || Clapperboard, Heart, Image, Instagram, Megaphone, Mic,
  Smartphone, Sparkles, Youtube, Star, Clock, Shield, ShieldCheck, Camera, Video, Scissors, Layers, Music, Play,
  PlayCircle, MonitorPlay, Tv, Rocket, Target, ThumbsUp, Users, MessageCircle, CheckCircle2, Crown, Flame, Globe,
  Lightbulb, PenTool, Sun, Aperture, Brush, Gift, TrendingUp, Timer, Send, Smile, Package,
}
export const ICON_NAMES = Object.keys(ICONS)

/** Render a lucide icon by name, e.g. <DynamicIcon name="Clapperboard" />. Falls back to Film. */
export default function DynamicIcon({ name, ...props }) {
  const pascal = String(name || '')
    .replace(/[-_\s]+(.)?/g, (_, c) => (c ? c.toUpperCase() : ''))
    .replace(/^(.)/, (c) => c.toUpperCase())
  const Icon = ICONS[pascal] || ICONS[name] || Film
  return <Icon aria-hidden="true" {...props} />
}
