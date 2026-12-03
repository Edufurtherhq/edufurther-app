import { render, screen } from '@testing-library/react';
import { BrandLogo } from './BrandLogo';

describe('BrandLogo', () => {
  it('serves the pre-sized wordmark as-is, not through the image optimizer', () => {
    render(<BrandLogo width={180} height={24} alt="EduFurther" />);
    const img = screen.getByRole('img', { name: 'EduFurther' });
    expect(img).toHaveAttribute('src', '/brand/edufurther-logo-630.png');
    expect(img).not.toHaveAttribute('srcset');
    expect(img).toHaveAttribute('width', '180');
    expect(img).toHaveAttribute('height', '24');
    expect(img).toHaveAttribute('decoding', 'async');
  });

  it('draws the swoosh mark, decorative by default', () => {
    const { container } = render(<BrandLogo variant="mark" width={48} height={20} />);
    const img = container.querySelector('img')!;
    expect(img).toHaveAttribute('src', '/brand/edufurther-mark-swoosh.png');
    expect(img).toHaveAttribute('alt', '');
  });

  it('loads lazily unless it is a priority logo', () => {
    const { container } = render(<BrandLogo width={180} height={24} />);
    const img = container.querySelector('img')!;
    expect(img).toHaveAttribute('loading', 'lazy');
    expect(img).not.toHaveAttribute('fetchpriority');
  });

  it('fetches a priority logo first and never lazily', () => {
    const { container } = render(<BrandLogo width={180} height={24} priority />);
    const img = container.querySelector('img')!;
    expect(img).toHaveAttribute('loading', 'eager');
    expect(img).toHaveAttribute('fetchpriority', 'high');
  });

  it('passes the class through for the frame to size it', () => {
    const { container } = render(<BrandLogo width={210} height={28} className="logo" />);
    expect(container.querySelector('img')).toHaveClass('logo');
  });
});
