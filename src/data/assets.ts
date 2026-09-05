export interface BackgroundItem {
  id: string;
  name: string;
  category: string;
  src: string;
  thumbnail: string;
  previewGradient?: string;
}

export interface FrameItem {
  id: string;
  name: string;
  category: string;
  src: string | null; // null for no frame / borderless
  thumbnail: string;
  borderPreview: string;
}

export type PhotoFilter = 'original' | 'warm' | 'vintage' | 'bw' | 'soft';

export interface PhotoStyle {
  id: string;
  name: string;
  description: string;
  frameId: string;
  filter: PhotoFilter;
  badge?: string;
  borderPreview?: string;
}

export const backgrounds: BackgroundItem[] = [
  {
    id: 'bg-1',
    name: 'Studio Noir',
    category: 'Dark',
    src: '/backgrounds/bg-1.svg',
    thumbnail: '/backgrounds/bg-1.svg',
    previewGradient: 'radial-gradient(circle, #2a2e45 0%, #0a0b10 100%)',
  },
  {
    id: 'bg-2',
    name: 'Sunset Horizon',
    category: 'Vibrant',
    src: '/backgrounds/bg-2.svg',
    thumbnail: '/backgrounds/bg-2.svg',
    previewGradient: 'linear-gradient(135deg, #ff7e5f 0%, #feb47b 40%, #e85d75 100%)',
  },
  {
    id: 'bg-3',
    name: 'Cyber Neon',
    category: 'Cyber',
    src: '/backgrounds/bg-3.svg',
    thumbnail: '/backgrounds/bg-3.svg',
    previewGradient: 'linear-gradient(180deg, #090a1a 0%, #2d0b42 100%)',
  },
  {
    id: 'bg-4',
    name: 'Pastel Bloom',
    category: 'Soft',
    src: '/backgrounds/bg-4.svg',
    thumbnail: '/backgrounds/bg-4.svg',
    previewGradient: 'linear-gradient(135deg, #fbcfe8 0%, #ccfbf1 100%)',
  },
  {
    id: 'bg-5',
    name: 'Studio Cream',
    category: 'Editorial',
    src: '/backgrounds/bg-5.svg',
    thumbnail: '/backgrounds/bg-5.svg',
    previewGradient: 'radial-gradient(circle, #ffffff 0%, #e8e4dc 100%)',
  },
];

export const frames: FrameItem[] = [
  {
    id: 'frame-none',
    name: 'Borderless',
    category: 'Clean',
    src: null,
    thumbnail: '',
    borderPreview: 'border-2 border-dashed border-white/20',
  },
  {
    id: 'frame-1',
    name: '35mm Film Strip',
    category: 'Retro',
    src: '/frames/frame-1.svg',
    thumbnail: '/frames/frame-1.svg',
    borderPreview: 'border-4 border-zinc-900 border-x-8',
  },
  {
    id: 'frame-2',
    name: 'Instant Polaroid',
    category: 'Classic',
    src: '/frames/frame-2.svg',
    thumbnail: '/frames/frame-2.svg',
    borderPreview: 'border-4 border-amber-50 border-b-8',
  },
  {
    id: 'frame-3',
    name: 'Cyber Neon HUD',
    category: 'Sci-Fi',
    src: '/frames/frame-3.svg',
    thumbnail: '/frames/frame-3.svg',
    borderPreview: 'border-2 border-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.5)]',
  },
  {
    id: 'frame-4',
    name: 'Golden Elegance',
    category: 'Luxury',
    src: '/frames/frame-4.svg',
    thumbnail: '/frames/frame-4.svg',
    borderPreview: 'border-2 border-amber-400',
  },
];

export const photoStyles: PhotoStyle[] = [
  {
    id: 'frame-1',
    name: 'Classic Film',
    description: '35mm analog border with subtle warm tone',
    frameId: 'frame-1',
    filter: 'warm',
    borderPreview: 'border-4 border-zinc-900 border-x-8',
  },
  {
    id: 'frame-2',
    name: 'Instant',
    description: 'Authentic retro polaroid border',
    frameId: 'frame-2',
    filter: 'original',
    borderPreview: 'border-4 border-amber-50 border-b-8',
  },
  {
    id: 'style-vintage',
    name: 'Vintage',
    description: '35mm Film with sepia warmth',
    frameId: 'frame-1',
    filter: 'vintage',
    badge: 'Retro',
    borderPreview: 'border-4 border-amber-950 border-x-8',
  },
  {
    id: 'style-mono',
    name: 'Mono B&W',
    description: 'High contrast black & white portrait',
    frameId: 'frame-none',
    filter: 'bw',
    badge: 'Art',
    borderPreview: 'border-2 border-white/60',
  },
  {
    id: 'frame-4',
    name: 'Luxury Gold',
    description: 'Golden ornate frame with soft glow',
    frameId: 'frame-4',
    filter: 'soft',
    borderPreview: 'border-2 border-amber-400',
  },
  {
    id: 'frame-3',
    name: 'Cyber Neon',
    description: 'Vibrant cyberpunk neon styling',
    frameId: 'frame-3',
    filter: 'original',
    borderPreview: 'border-2 border-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.5)]',
  },
  {
    id: 'frame-none',
    name: 'Borderless',
    description: 'Clean modern edge-to-edge portrait',
    frameId: 'frame-none',
    filter: 'original',
    borderPreview: 'border-2 border-dashed border-white/20',
  },
];
