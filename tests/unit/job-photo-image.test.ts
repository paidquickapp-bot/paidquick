// @polsia:user-owned — job photo downscale math and contract helpers.
import { describe, expect, it } from 'vitest';
import { fitWithin, jpegFileName } from '@/lib/business/job-photo-image';
import { MAX_JOB_PHOTOS, toJobPhotoLabel } from '@/lib/contracts/invoice-job-photos';

describe('fitWithin', () => {
  it('shrinks the longest edge to the limit and keeps the aspect ratio', () => {
    expect(fitWithin(4032, 3024, 1600)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(3024, 4032, 1600)).toEqual({ width: 1200, height: 1600 });
  });

  it('never enlarges small photos', () => {
    expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 });
  });

  it('rejects empty sizes', () => {
    expect(fitWithin(0, 600)).toEqual({ width: 0, height: 0 });
    expect(fitWithin(Number.NaN, 600)).toEqual({ width: 0, height: 0 });
  });
});

describe('job photo helpers', () => {
  it('renames uploads to .jpg', () => {
    expect(jpegFileName('IMG_1234.HEIC')).toBe('IMG_1234.jpg');
    expect(jpegFileName('front yard.png')).toBe('front yard.jpg');
    expect(jpegFileName('.png')).toBe('job-photo.jpg');
  });

  it('limits photos and normalizes labels', () => {
    expect(MAX_JOB_PHOTOS).toBe(4);
    expect(toJobPhotoLabel('before')).toBe('before');
    expect(toJobPhotoLabel('after')).toBe('after');
    expect(toJobPhotoLabel('during')).toBeNull();
    expect(toJobPhotoLabel(null)).toBeNull();
  });
});
