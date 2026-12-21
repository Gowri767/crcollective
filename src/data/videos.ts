/** Product clips supplied by CR Collective (AI-generated from product stills; see README). One per product, shown instead of the still where present. */
export type ProductClip = { src: string; poster: string; w: number; h: number };
const clips: Record<string, ProductClip> = {
  'bio-boxes': { src: '/products/bio-boxes/video.mp4', poster: '/products/bio-boxes/poster.webp', w: 720, h: 898 },
  'aluminum-cans': { src: '/products/aluminum-cans/video.mp4', poster: '/products/aluminum-cans/poster.webp', w: 720, h: 898 },
  tins: { src: '/products/tins/video.mp4', poster: '/products/tins/poster.webp', w: 720, h: 900 },
  ovals: { src: '/products/ovals/video.mp4', poster: '/products/ovals/poster.webp', w: 720, h: 898 },
  'airtight-hemp': { src: '/products/airtight-hemp/video.mp4', poster: '/products/airtight-hemp/poster.webp', w: 720, h: 900 },
  topicals: { src: '/products/topicals/video.mp4', poster: '/products/topicals/poster.webp', w: 720, h: 900 },
  'wine-caps': { src: '/products/wine-caps/video.mp4', poster: '/products/wine-caps/poster.webp', w: 720, h: 900 },
  'vacusnap-caps': { src: '/products/vacusnap-caps/video.mp4', poster: '/products/vacusnap-caps/poster.webp', w: 720, h: 898 },
};

/**
 * The animated clips are switched off for now: the site shows the product photos from the old crcollective.com
 * catalogue (public/products/<slug>/hero.webp and the variant images) everywhere instead.
 * Set this to true to bring the clips back on the home hero, product cards and product pages.
 */
export const SHOW_PRODUCT_CLIPS = false;
export const videos: Record<string, ProductClip> = SHOW_PRODUCT_CLIPS ? clips : {};

/** Videos hosted elsewhere and embedded on the product page (click to load, so nothing third-party loads until the visitor presses play). */
export type ExternalVideo = { provider: 'youtube'; id: string; title: string; eyebrow: string; heading: string };
export const externalVideos: Record<string, ExternalVideo> = {
  // The video shown under "See it in action" on canttop.solutions.
  'aluminum-cans': { provider: 'youtube', id: 'MNsijEqxCos', title: "Can'+ Tops in action", eyebrow: 'See it in action', heading: "Watch Can'+ Tops in action." },
};
