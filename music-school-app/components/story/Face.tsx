import Image from "next/image";

/** Where the face is in a photo: its centre across and down, and its radius as a share of the photo's height. */
export interface FaceSpot {
  x: number;
  y: number;
  r: number;
}

const spots: Record<string, FaceSpot> = {
  "/ceo1-img1.jpeg": { x: 0.53, y: 0.36, r: 0.34 },
  "/bass4-inst.jpeg": { x: 0.537, y: 0.38, r: 0.35 },
  "/guitar-instructor.jpeg": { x: 0.49, y: 0.3, r: 0.29 },
  "/instructor-img2.jpeg": { x: 0.527, y: 0.25, r: 0.22 },
  "/instructor-photo-coming.jpeg": { x: 0.5, y: 0.31, r: 0.17 },
  "/voice-img.jpeg": { x: 0.5, y: 0.37, r: 0.21 },
  "/piano2-inst.jpeg": { x: 0.46, y: 0.36, r: 0.3 },
  "/piano-inst.jpeg": { x: 0.517, y: 0.36, r: 0.25 },
};

/** A photo added later in the admin portal gets a typical head-and-shoulders guess. */
export const faceSpot = (image: string): FaceSpot => spots[image] ?? { x: 0.5, y: 0.32, r: 0.3 };

/** A round close-up of the face in a photo. Fills its parent. */
export default function Face({ image }: { image: string }) {
  const { x, y, r } = faceSpot(image);
  return (
    <span className="absolute inset-0 overflow-hidden rounded-full bg-card">
      <Image
        src={image}
        alt=""
        width={384}
        height={384}
        sizes="256px"
        loading="eager"
        draggable={false}
        className="absolute top-1/2 left-1/2 w-auto max-w-none"
        style={{ height: `${50 / r}%`, transform: `translate(${-x * 100}%, ${-y * 100}%)` }}
      />
    </span>
  );
}
