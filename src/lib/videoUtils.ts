export type VideoSource = 'youtube' | 'loom' | 'vimeo' | 'gdrive' | 'wistia' | 'direct';

/**
 * Detects the video source/platform from a URL
 */
export function detectVideoSource(url: string): VideoSource {
  if (!url) return 'direct';
  
  const lowerUrl = url.toLowerCase();
  
  if (lowerUrl.includes('youtube.com') || lowerUrl.includes('youtu.be')) {
    return 'youtube';
  }
  
  if (lowerUrl.includes('loom.com')) {
    return 'loom';
  }
  
  if (lowerUrl.includes('vimeo.com')) {
    return 'vimeo';
  }
  
  if (lowerUrl.includes('drive.google.com')) {
    return 'gdrive';
  }
  
  if (lowerUrl.includes('wistia.com') || lowerUrl.includes('wistia.net')) {
    return 'wistia';
  }
  
  return 'direct';
}

/**
 * Converts a sharing URL to an embeddable URL for various platforms
 */
export function getEmbedUrl(url: string, options?: { autoplay?: boolean; muted?: boolean }): string {
  const source = detectVideoSource(url);
  const autoplay = options?.autoplay ?? true;
  const muted = options?.muted ?? true;
  
  switch (source) {
    case 'youtube': {
      const videoId = extractYouTubeId(url);
      if (videoId) {
        return `https://www.youtube.com/embed/${videoId}?autoplay=${autoplay ? 1 : 0}&mute=${muted ? 1 : 0}&rel=0&playsinline=1`;
      }
      return url;
    }
    
    case 'loom': {
      // Loom share URL: https://www.loom.com/share/VIDEO_ID
      // Loom embed URL: https://www.loom.com/embed/VIDEO_ID
      const loomMatch = url.match(/loom\.com\/share\/([a-zA-Z0-9]+)/);
      if (loomMatch) {
        return `https://www.loom.com/embed/${loomMatch[1]}`;
      }
      // If it's already an embed URL, return as-is
      if (url.includes('/embed/')) {
        return url;
      }
      return url;
    }
    
    case 'vimeo': {
      // Vimeo URL: https://vimeo.com/VIDEO_ID
      // Vimeo embed: https://player.vimeo.com/video/VIDEO_ID
      const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
      if (vimeoMatch) {
        return `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=${autoplay ? 1 : 0}&muted=${muted ? 1 : 0}`;
      }
      // Check if it's already an embed URL
      if (url.includes('player.vimeo.com')) {
        return url;
      }
      return url;
    }
    
    case 'gdrive': {
      // Google Drive: https://drive.google.com/file/d/FILE_ID/view
      // Embed URL: https://drive.google.com/file/d/FILE_ID/preview
      const driveMatch = url.match(/drive\.google\.com\/file\/d\/([^\/]+)/);
      if (driveMatch) {
        return `https://drive.google.com/file/d/${driveMatch[1]}/preview`;
      }
      return url;
    }
    
    case 'wistia': {
      // Wistia: https://wistia.com/medias/VIDEO_ID or fast.wistia.net/embed/iframe/VIDEO_ID
      const wistiaMatch = url.match(/wistia\.com\/medias\/([a-zA-Z0-9]+)/) || 
                          url.match(/wistia\.net\/embed\/iframe\/([a-zA-Z0-9]+)/);
      if (wistiaMatch) {
        return `https://fast.wistia.net/embed/iframe/${wistiaMatch[1]}?autoPlay=${autoplay}`;
      }
      return url;
    }
    
    default:
      return url;
  }
}

/**
 * Extracts YouTube video ID from various URL formats
 */
export function extractYouTubeId(url: string): string | null {
  const match = url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/);
  return match?.[1] || null;
}

/**
 * Checks if the URL is a direct video file (mp4, webm, etc.)
 */
export function isDirectVideo(url: string): boolean {
  return detectVideoSource(url) === 'direct';
}

/**
 * Checks if the URL requires an iframe for embedding
 */
export function requiresIframe(url: string): boolean {
  const source = detectVideoSource(url);
  return source !== 'direct';
}

/**
 * Checks if the URL is an image
 */
export function isImageUrl(url: string): boolean {
  if (!url) return false;
  return /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(url) || 
         url.includes('unsplash.com') ||
         url.includes('images.');
}
