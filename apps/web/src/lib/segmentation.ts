export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

export type Nail = {
  id: number;
  confidence: number;
  box: [x: number, y: number, width: number, height: number];
};

/** Mirrors SegmentResponse in the Python service. */
export type Segmentation = {
  width: number;
  height: number;
  nails: Nail[];
  mask: string;
};
