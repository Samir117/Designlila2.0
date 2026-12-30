import { cloudinaryImageSrcset, cloudinaryImageUrl } from './cloudinary-image-url';

describe('Cloudinary image URL optimization', () => {
  const source = 'https://res.cloudinary.com/designlila/image/upload/v1797396522/producto.jpg';

  it('requests automatic format, quality and a bounded responsive width', () => {
    expect(cloudinaryImageUrl(source, 640)).toBe(
      'https://res.cloudinary.com/designlila/image/upload/f_auto,q_auto,w_640,c_limit/v1797396522/producto.jpg',
    );
    expect(cloudinaryImageSrcset(source, [320, 640])).toBe(
      'https://res.cloudinary.com/designlila/image/upload/f_auto,q_auto,w_320,c_limit/v1797396522/producto.jpg 320w, https://res.cloudinary.com/designlila/image/upload/f_auto,q_auto,w_640,c_limit/v1797396522/producto.jpg 640w',
    );
  });

  it('leaves non-Cloudinary and already-transformed images unchanged', () => {
    const external = 'https://images.example.com/producto.jpg';
    const transformed =
      'https://res.cloudinary.com/designlila/image/upload/f_auto,q_auto,w_800,c_limit/v1797396522/producto.jpg';

    expect(cloudinaryImageUrl(external, 640)).toBe(external);
    expect(cloudinaryImageSrcset(external, [320, 640])).toBeNull();
    expect(cloudinaryImageUrl(transformed, 320)).toBe(transformed);
    expect(cloudinaryImageSrcset(transformed, [320, 640])).toBeNull();
  });
});
