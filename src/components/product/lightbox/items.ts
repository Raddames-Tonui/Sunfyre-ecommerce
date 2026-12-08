export interface LightboxItem {
  type: 'image' | 'video'
  src: string
  alt: string
  poster?: string
}

const VIDEO_EXT = /\.(mp4|webm|mov|m4v|ogv)(\?.*)?$/i

export const isVideoUrl = (src: string) => VIDEO_EXT.test(src)

/** Product.images is a plain string[]. A URL ending in a video extension becomes a video slide. */
export function toLightboxItems(urls: string[], name: string): LightboxItem[] {
  return urls.map((src, i) => ({
    type: isVideoUrl(src) ? 'video' : 'image',
    src,
    alt: `${name}, image ${i + 1} of ${urls.length}`,
  }))
}
