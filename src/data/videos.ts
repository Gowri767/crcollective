/** Product clips supplied by CR Collective (AI-generated from product stills; see README). One per product, shown instead of the still where present. */
export type ProductClip = { src: string; poster: string; w: number; h: number };
export const videos: Record<string, ProductClip> = {
  'bio-boxes': { src: '/products/bio-boxes/video.mp4', poster: '/products/bio-boxes/poster.webp', w: 720, h: 898 },
  'aluminum-cans': { src: '/products/aluminum-cans/video.mp4', poster: '/products/aluminum-cans/poster.webp', w: 720, h: 898 },
  tins: { src: '/products/tins/video.mp4', poster: '/products/tins/poster.webp', w: 720, h: 720 },
  ovals: { src: '/products/ovals/video.mp4', poster: '/products/ovals/poster.webp', w: 720, h: 898 },
  'airtight-hemp': { src: '/products/airtight-hemp/video.mp4', poster: '/products/airtight-hemp/poster.webp', w: 720, h: 898 },
  'vacusnap-caps': { src: '/products/vacusnap-caps/video.mp4', poster: '/products/vacusnap-caps/poster.webp', w: 720, h: 898 },
};
