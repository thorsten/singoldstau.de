import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { MethodologyPage } from '../../pages/MethodologyPage';
import { Footer } from './Footer';

it('opens links to other sites in a new tab and keeps the own pages in this one', () => {
  render(
    <>
      <MethodologyPage />
      <Footer />
    </>,
  );
  const links = screen.getAllByRole('link');
  const external = links.filter((link) => link.getAttribute('href')?.startsWith('http'));
  expect(external).toHaveLength(3);
  external.forEach((link) => {
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link).toHaveAccessibleName(/\(öffnet in neuem Tab\)$/);
  });
  links.filter((link) => !external.includes(link)).forEach((link) => expect(link).not.toHaveAttribute('target'));
});

it('writes the sister project as SingoldTakt', () => {
  render(<Footer />);
  expect(screen.getByRole('link', { name: /^SingoldTakt/ })).toHaveAttribute('href', 'https://www.singoldtakt.de');
});
