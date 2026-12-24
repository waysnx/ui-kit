import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Image } from '../src/components/Image';

afterEach(cleanup);

describe('Image', () => {
  it('updates the same image across selections without a key', () => {
    const { rerender } = render(<Image src="a.jpg" alt="First" />);
    const image = screen.getByRole('img');
    expect(image.getAttribute('src')).toBe('a.jpg');

    for (const src of ['b.jpg', 'c.jpg', 'a.jpg']) {
      rerender(<Image src={src} alt="Preview" />);
      expect(screen.getByRole('img')).toBe(image);
      expect(image.getAttribute('src')).toBe(src);
    }
  });

  it('updates alt text for records sharing a URL', () => {
    const { rerender } = render(<Image src="a.jpg" alt="First" />);
    const image = screen.getByRole('img');
    rerender(<Image src="a.jpg" alt="Second" />);
    expect(screen.getByRole('img', { name: 'Second' })).toBe(image);
    expect(image.getAttribute('src')).toBe('a.jpg');
  });

  it('keeps the fallback until the source changes and retries a reselected URL', () => {
    const props = { alt: 'Preview', fallback: 'fallback.jpg' };
    const { rerender } = render(<Image {...props} src="broken.jpg" />);
    const image = screen.getByRole('img');
    fireEvent.error(image);
    expect(image.getAttribute('src')).toBe('fallback.jpg');
    rerender(<Image {...props} src="broken.jpg" caption="Updated" />);
    expect(image.getAttribute('src')).toBe('fallback.jpg');
    rerender(<Image {...props} src="valid.jpg" />);
    expect(image.getAttribute('src')).toBe('valid.jpg');
    rerender(<Image {...props} src="broken.jpg" />);
    expect(image.getAttribute('src')).toBe('broken.jpg');
  });
});
