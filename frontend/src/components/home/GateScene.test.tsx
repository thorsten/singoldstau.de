import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { forecast } from '../../test/api';
import { GateScene, trainOffset } from './GateScene';

const [north, , south] = forecast().closures;

it('shows a train only while one crosses', () => {
  const { rerender } = render(<GateScene state="down" closure={north!} t={north!.from} />);
  expect(screen.queryByTestId('train')).not.toBeInTheDocument();
  rerender(<GateScene state="down" closure={north!} t={north!.trains[0]!.crossesAt} />);
  expect(screen.getByTestId('train')).toBeInTheDocument();
});

it('runs the other way towards Buchloe', () => {
  const move = (closure: typeof north) => {
    const t = closure!.trains[0]!.crossesAt;
    return trainOffset('down', closure!, t + 5)!.x - trainOffset('down', closure!, t)!.x;
  };
  expect(move(north)).toBeGreaterThan(0);
  expect(move(south)).toBeLessThan(0);
});
