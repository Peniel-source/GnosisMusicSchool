/**
 * The photos on the walls, all from the school's Children in Worship & Carols
 * Service. Files are public/gallery/<id>-s.webp (on the wall) and <id>-l.webp
 * (up close). To swap one, add both sizes and change its line here.
 */
export type Photo = { id: string; ratio: number; alt: string };

export const EVENT = "Children in Worship & Carols Service";

const wide = 1.5;

/** The hall, in walking order. Each group fills both walls. */
export const walls: { title: string; photos: Photo[] }[] = [
  {
    title: "At the keys",
    photos: [
      { id: "1961", ratio: wide, alt: "Two students playing keyboards side by side, with a drummer behind them" },
      { id: "1835", ratio: wide, alt: "A boy in red carnival glasses playing a keyboard on stage" },
      { id: "1852", ratio: 0.667, alt: "A keyboard player in white, seen from the side" },
      { id: "1716", ratio: 1.647, alt: "Three keyboard players accompanying the service" },
      { id: "1692", ratio: 1.459, alt: "A row of keyboard players in front of the drums" },
      { id: "1865", ratio: wide, alt: "A singer leading a song with the band behind him" },
    ],
  },
  {
    title: "In full voice",
    photos: [
      { id: "1911", ratio: wide, alt: "Three students sharing a microphone in front of the drum kit" },
      { id: "1899", ratio: wide, alt: "A group of students singing together on stage" },
      { id: "1803", ratio: 0.793, alt: "A girl in green singing into an orange microphone" },
      { id: "1826", ratio: 0.667, alt: "A girl singing into a red microphone" },
      { id: "1703", ratio: 1.98, alt: "Two students singing a duet beside the keyboards" },
      { id: "1910", ratio: wide, alt: "Students taking turns at the microphone under stage lights" },
    ],
  },
  {
    title: "On the move",
    photos: [
      { id: "1736", ratio: wide, alt: "A boy dancing at the front of the stage" },
      { id: "1744", ratio: wide, alt: "A girl smiling with her arms open during a dance" },
      { id: "1751", ratio: 1.206, alt: "Students dancing together, some crouching low" },
      { id: "1746", ratio: wide, alt: "Young dancers moving in step" },
      { id: "1761", ratio: wide, alt: "Students dancing under green stage light" },
      { id: "1741", ratio: wide, alt: "A group dance seen from the stage" },
    ],
  },
  {
    title: "All together",
    photos: [
      { id: "1953", ratio: wide, alt: "Students celebrating on stage with their hands in the air" },
      { id: "1922", ratio: wide, alt: "Children laughing and cheering beside the stage" },
      { id: "1891", ratio: wide, alt: "Students in school shirts clapping from their seats" },
      { id: "1881", ratio: wide, alt: "Younger students clapping along at a table" },
      { id: "1830", ratio: wide, alt: "Rows of students singing from their seats" },
      { id: "1952", ratio: wide, alt: "The whole group on stage together" },
    ],
  },
];

/** The big one on the end wall. */
export const finale: Photo = { id: "1930", ratio: wide, alt: "Students lifting a trophy together, surrounded by friends" };

/** In walking order: down the hall, then the end wall. */
export const hall: Photo[] = [...walls.flatMap((w) => w.photos), finale];

/** The frames above the piano. */
export const studioPhotos: Photo[] = [
  { id: "1960", ratio: wide, alt: "Two keyboard players and a drummer mid-song" },
  { id: "1900", ratio: wide, alt: "Students singing in front of the service banner" },
  { id: "1735", ratio: wide, alt: "Students dancing in front of the drums" },
  { id: "1685", ratio: wide, alt: "A singer with the band behind her" },
];
