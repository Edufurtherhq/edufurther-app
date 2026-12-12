import { act, fireEvent, render, screen } from '@testing-library/react';
import { goodness, mockCtl } from '../sceneTestKit';
import { GoalsScene } from './GoalsScene';
import { goalsView } from './goalsView';

function setup(outcome: 'ok' | 'off' | 'sealed') {
  const l = goodness();
  const view = goalsView({ ...l, state: { ...l.state, goals: null } });
  const ctl = mockCtl();
  ctl.saveGoals.mockResolvedValue(outcome);
  render(<GoalsScene t={0.6} reduced view={view} ctl={ctl} />);
  return ctl;
}

describe('GoalsScene', () => {
  it('after a save, focus moves to the locked-in answer and the goals are announced', async () => {
    setup('ok');
    const set = screen.getByRole('button', { name: /Set my 2027 goals/ });
    set.focus();
    await act(async () => fireEvent.click(set));
    expect(screen.getByRole('status')).toHaveTextContent(/Your goals are locked in:/);
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement?.textContent).toMatch(/Locked/);
  });

  it('goals switched off (404): says so, hides Set, keeps Skip', async () => {
    const ctl = setup('off');
    const set = screen.getByRole('button', { name: /Set my 2027 goals/ });
    set.focus();
    await act(async () => fireEvent.click(set));
    expect(ctl.toast).toHaveBeenCalledWith(expect.stringMatching(/aren't available/));
    expect(screen.queryByRole('button', { name: /Set my 2027 goals/ })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /Skip/ }));
  });

  it('sealed mid-visit (409): focus goes to the line saying the goals stay as they are', async () => {
    setup('sealed');
    const set = screen.getByRole('button', { name: /Set my 2027 goals/ });
    set.focus();
    await act(async () => fireEvent.click(set));
    expect(document.activeElement?.textContent).toMatch(/sealed/);
  });
});
