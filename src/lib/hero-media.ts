/** Add only the owner's selected, approved video. No third-party embed/tracking. */
export const heroMedia: {
  src: string | null;
  poster: string | null;
  /** Intrinsic poster size, so the LCP image reserves its box. */
  posterWidth: number;
  posterHeight: number;
  /** Smaller modern-format posters (generated from the JPEG). */
  posterSources: { type: string; srcSet: string }[];
} = {
  src: "/videos/premium-introduction-480.mp4",
  poster: "/images/premium-video-poster.jpg",
  posterWidth: 720,
  posterHeight: 1280,
  posterSources: [
    {
      type: "image/avif",
      srcSet: "/images/premium-video-poster-480.avif 480w, /images/premium-video-poster-720.avif 720w",
    },
    {
      type: "image/webp",
      srcSet: "/images/premium-video-poster-480.webp 480w, /images/premium-video-poster-720.webp 720w",
    },
  ],
};
