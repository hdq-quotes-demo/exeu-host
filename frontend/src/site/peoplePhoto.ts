// Home "people" section. To go live: drop the licensed/original photo at
// public/people/hero-woman.jpg (landscape 3:2, min 1600x1067, subject in the right/left third),
// set PEOPLE_PHOTO.ready = true, set credit if the licence needs it, rebuild.
export const PEOPLE_PHOTO = {
  ready: false,
  src: '/people/hero-woman.jpg',
  // focal point: desktop crop (wide card) and phone crop (4:3 top image), CSS object-position
  focalDesktop: '50% 30%',
  focalPhone: '50% 25%',
  credit: '', // e.g. 'Photo: Name / Pexels' (shown small under the card when set)
  altAr: 'سيدة محجبة بزي عمل وسترة سلامة داخل مصنع',
  altEn: 'A woman in a hijab wearing a work vest on a factory floor',
};
