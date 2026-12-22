import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StartStep, type StartStepProps } from './StartStep';

type Over = Partial<Omit<StartStepProps, 'context' | 'canSend'>>;
const base = { mode: 'login' as const, email: '', onEmailChange: vi.fn(), onGoogle: vi.fn() };
const props = (over: Over = {}): StartStepProps => ({ ...base, canSend: true, ...over });
const booking = (over: Over = {}): StartStepProps => ({ ...base, context: 'booking', ...over });

// The booking modal's guest step (BookingFlow's SignupStep) uses this shape.
describe('StartStep — the booking guest shape (context="booking", legal)', () => {
  it('no "Email me a code" (the host form submits), the terms line, no name field', () => {
    render(<StartStep {...booking({ legal: true })} />);
    expect(screen.queryByRole('button', { name: 'Email me a code' })).toBeNull();
    expect(screen.getByText(/By continuing, you agree/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Full name')).toBeNull();
    const email = screen.getByLabelText('Email');
    expect(email).toHaveAttribute('type', 'email');
    expect(email).toHaveAttribute('autocomplete', 'email');
  });

  it('googleDisabled holds Google without the native attribute', async () => {
    const onGoogle = vi.fn();
    render(<StartStep {...booking({ googleDisabled: true, onGoogle })} />);
    const google = screen.getByRole('button', { name: 'Continue with Google' });
    expect(google).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(google);
    expect(onGoogle).not.toHaveBeenCalled();
  });

  it('a send error is announced and described on the email field', () => {
    render(<StartStep {...booking({ error: 'sendFailed' })} />);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('We couldn’t send your code.');
    expect(screen.getByLabelText('Email').getAttribute('aria-describedby')).toContain(alert.id);
  });

  it('offers the typo fix', async () => {
    const onEmailChange = vi.fn();
    render(<StartStep {...booking({ email: 'ada@gmial.com', onEmailChange })} />);
    await userEvent.click(screen.getByRole('button', { name: 'ada@gmail.com' }));
    expect(onEmailChange).toHaveBeenCalledWith('ada@gmail.com');
  });
});

describe('StartStep — the sign-in page (defaults unchanged)', () => {
  it('log-in: the code button, no terms line', () => {
    render(<StartStep {...props()} />);
    expect(screen.getByRole('button', { name: 'Email me a code' })).toBeInTheDocument();
    expect(screen.queryByText(/By continuing, you agree/)).toBeNull();
  });

  it('sign-up: the name field and the terms line', () => {
    render(<StartStep {...props({ mode: 'signup', fullName: '', onFullNameChange: vi.fn() })} />);
    expect(screen.getByLabelText('Full name')).toBeInTheDocument();
    expect(screen.getByText(/By continuing, you agree/)).toBeInTheDocument();
  });
});
