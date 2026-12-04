// Client video reviews. Each one shows our own poster photo with a play button; the video only loads
// when someone presses play, so visitors never see YouTube's title bar sitting over the poster.
// `file` = a video we host ourselves (public/video). `youtube` = a YouTube id, played in a privacy-enhanced embed.
export interface VideoReview {
  slug: string;
  name: string;
  role: string; // shown under the name
  poster: string; // public path, 16:9
  posterAlt: string;
  duration: string; // m:ss
  file?: string;
  youtube?: string;
}

export const videoReviews: VideoReview[] = [
  {
    slug: 'laurens',
    name: 'Laurens',
    role: 'Focus client, filmed in his workshop',
    poster: '/img/reviews/laurens-workshop.jpg',
    posterAlt: 'Laurens at his workbench in his workshop',
    duration: '1:21',
    file: '/video/laurens-review.mp4',
  },
  {
    slug: 'adam-padmore',
    name: 'Adam Padmore',
    role: 'Managing Director, Cotswold Transport Planning',
    poster: '/img/reviews/adam-padmore-poster.jpg',
    posterAlt: 'Adam Padmore outside the Cotswold Transport Planning office',
    duration: '',
    youtube: 'fXv0Kx4menw',
  },
  {
    // Name still to confirm with Barry: this is the older video on the Focus YouTube channel.
    slug: 'client-video-2',
    name: 'A Focus client',
    role: 'Client video review',
    poster: '/img/reviews/client-video-2-poster.jpg',
    posterAlt: 'A Focus Accountancy client talking about working with Focus',
    duration: '',
    youtube: 'D4uuqUkR6rk',
  },
];
