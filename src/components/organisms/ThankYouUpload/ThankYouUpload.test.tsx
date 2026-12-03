import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThankYouUpload, type ThankYouPeople, type ThankYouStep } from './ThankYouUpload';

const people: ThankYouPeople = {
  mentee: 'Chiamaka',
  mentor: 'Mariam',
  mentorSlug: 'mariam-alamata',
  sendBy: '2026-12-20',
};
const nobody: ThankYouPeople = { mentee: null, mentor: null, mentorSlug: null, sendBy: null };
const video = { url: 'blob:local/1', seconds: 48, problem: null, checking: false };

function draw(step: ThankYouStep, who = people) {
  const props = {
    onFile: vi.fn(),
    onConsent: vi.fn(),
    onSend: vi.fn(),
    onCancel: vi.fn(),
  };
  const view = render(<ThankYouUpload step={step} people={who} {...props} />);
  return { ...view, ...props };
}

describe('ThankYouUpload (Thank You Video.dc.html)', () => {
  it('loading: placeholders, announced as loading', () => {
    draw({ kind: 'loading' });
    expect(screen.getByRole('status', { name: 'Loading' })).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByRole('heading')).toBeNull();
  });

  it('ask: who to thank, the tips, one button, the hint and the send-by date', () => {
    draw({ kind: 'ask', refusal: null });
    expect(
      screen.getByRole('heading', { level: 1, name: 'Say thank you to Mariam' }),
    ).toBeVisible();
    expect(screen.getByText(/^Hi Chiamaka, record a short video, up to 60 seconds/)).toBeVisible();
    expect(screen.getByRole('region', { name: 'Tips' })).toHaveTextContent(
      'Say your name and what Mariam helped you with.',
    );
    expect(screen.getByRole('button', { name: 'Record or choose a video' })).toBeVisible();
    expect(
      screen.getByText('Easier on your phone? Open the email there to record one.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Please send it by December 20.')).toBeVisible();
  });

  it('ask without names or a date: no gap, no date line', () => {
    draw({ kind: 'ask', refusal: null }, nobody);
    expect(screen.getByRole('heading', { name: 'Say thank you to your mentor' })).toBeVisible();
    expect(screen.queryByText(/Hi ,/)).toBeNull();
    expect(screen.queryByText(/Please send it by/)).toBeNull();
  });

  it.each([
    [
      'tooLong',
      'That video is too long.',
      'Please record or choose one that’s 60 seconds or shorter, then send it again.',
    ],
    [
      'failed',
      'We couldn’t use that video.',
      'We couldn’t get it ready to play. Please try again, or record a new one.',
    ],
  ] as const)(
    'a refused clip (%s): the reason above the button, said politely',
    (r, title, body) => {
      draw({ kind: 'ask', refusal: r });
      const button = screen.getByRole('button', { name: 'Record or choose a video' });
      const notice = document.getElementById('ty-refusal')!;
      expect(notice).toHaveTextContent(`${title} ${body}`);
      // Before the button in the page's order, and the button's description.
      expect(
        notice.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(button).toHaveAccessibleDescription(`${title} ${body}`);
      // Said once, through the always-present polite region, never as an alert.
      expect(screen.queryByRole('alert')).toBeNull();
      const live = screen.getAllByRole('status').filter((s) => s.textContent);
      expect(live).toHaveLength(1);
      expect(live[0]).toHaveTextContent(`${title} ${body}`);
    },
  );

  it('no refusal: no notice and nothing said', () => {
    draw({ kind: 'ask', refusal: null });
    expect(document.getElementById('ty-refusal')).toBeNull();
    expect(screen.getByRole('button', { name: 'Record or choose a video' })).not.toHaveAttribute(
      'aria-describedby',
    );
    expect(screen.getAllByRole('status').filter((s) => s.textContent)).toHaveLength(0);
  });

  it('processing → refused: focus on the title, and Tab reaches the button next', async () => {
    const p = { onFile: vi.fn(), onConsent: vi.fn(), onSend: vi.fn(), onCancel: vi.fn() };
    const { rerender } = render(
      <ThankYouUpload step={{ kind: 'processing', slow: false }} people={people} {...p} />,
    );
    rerender(<ThankYouUpload step={{ kind: 'ask', refusal: 'tooLong' }} people={people} {...p} />);
    expect(screen.getByRole('heading', { name: 'Say thank you to Mariam' })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Record or choose a video' })).toHaveFocus();
  });

  it('the button opens a video picker with no capture, and hands over the file', async () => {
    const { container, onFile } = draw({ kind: 'ask', refusal: null });
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input).toHaveAttribute('accept', 'video/*');
    expect(input).not.toHaveAttribute('capture');
    const click = vi.spyOn(input, 'click');
    await userEvent.click(screen.getByRole('button', { name: 'Record or choose a video' }));
    expect(click).toHaveBeenCalled();
    const file = new File(['v'], 'a.mp4', { type: 'video/mp4' });
    await userEvent.upload(input, file);
    expect(onFile).toHaveBeenCalledWith(file);
  });

  it('review: the preview with its length, the consent, Send and Choose a different video', async () => {
    const { onConsent, onSend } = draw({
      kind: 'review',
      video,
      consent: false,
      consentMissing: false,
      problem: null,
    });
    expect(screen.getByRole('heading', { level: 1, name: 'Ready to send?' })).toBeVisible();
    expect(screen.getByRole('group', { name: 'Your video' })).toHaveTextContent('0:48');
    expect(screen.getByRole('button', { name: 'Play your video' })).toBeVisible();
    const box = screen.getByRole('checkbox', {
      name: /I agree that EduFurther can show this video/,
    });
    expect(box).not.toBeChecked();
    expect(screen.getByRole('link', { name: 'support@edufurther.org' })).toHaveAttribute(
      'href',
      'mailto:support@edufurther.org',
    );
    await userEvent.click(box);
    expect(onConsent).toHaveBeenCalledWith(true);
    await userEvent.click(screen.getByRole('button', { name: 'Send my video' }));
    expect(onSend).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Choose a different video' })).toBeVisible();
  });

  it('consent missing: the line under the box, tied to it', () => {
    draw({ kind: 'review', video, consent: false, consentMissing: true, problem: null });
    const box = screen.getByRole('checkbox');
    expect(box).toHaveAttribute('aria-invalid', 'true');
    expect(box).toHaveAccessibleDescription('To send your video, tick the box above.');
    expect(screen.getByRole('alert')).toHaveTextContent('To send your video, tick the box above.');
  });

  it('too long or not a video: the reason and Choose another video, no consent or Send', () => {
    const { unmount } = draw({
      kind: 'review',
      video: { url: 'blob:local/1', seconds: 102, problem: 'tooLong', checking: false },
      consent: false,
      consentMissing: false,
      problem: null,
    });
    expect(screen.getByRole('alert')).toHaveTextContent(
      'This video is 1:42 long. Please choose one that’s 60 seconds or shorter.',
    );
    expect(screen.getByRole('button', { name: 'Choose another video' })).toBeVisible();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Send my video' })).toBeNull();
    unmount();
    draw({
      kind: 'review',
      video: { url: null, seconds: null, problem: 'notVideo', checking: false },
      consent: false,
      consentMissing: false,
      problem: null,
    });
    expect(screen.getByRole('alert')).toHaveTextContent('That file isn’t a video.');
    expect(screen.queryByRole('button', { name: /Play/ })).toBeNull();
  });

  it('a failed send: Try again, the reason under it', () => {
    draw({
      kind: 'review',
      video,
      consent: true,
      consentMissing: false,
      problem: { kind: 'failed' },
    });
    expect(screen.getByRole('button', { name: 'Try again' })).toBeEnabled();
    expect(screen.getByRole('alert')).toHaveTextContent('Your video didn’t upload.');
  });

  it('rate limited or unavailable: Send is off, the wait said, another video can still be chosen', () => {
    const { unmount } = draw({
      kind: 'review',
      video,
      consent: true,
      consentMissing: false,
      problem: { kind: 'rateLimited', minutes: 10 },
    });
    expect(screen.getByRole('button', { name: 'Send my video' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Please wait 10 minutes, then try again.');
    expect(screen.getByRole('button', { name: 'Choose a different video' })).toBeVisible();
    unmount();
    draw({
      kind: 'review',
      video,
      consent: true,
      consentMissing: false,
      problem: { kind: 'unavailable' },
    });
    expect(screen.getByRole('alert')).toHaveTextContent('Video uploads aren’t working right now.');
  });

  it('uploading: the bar and its percent, keep open, Cancel upload; milestones announced', async () => {
    const { onCancel, rerender } = draw({ kind: 'uploading', video, pct: 42 });
    expect(screen.getByRole('heading', { name: 'Sending your video' })).toBeVisible();
    expect(screen.getByRole('progressbar', { name: 'Uploading your video' })).toHaveAttribute(
      'aria-valuenow',
      '42',
    );
    expect(screen.getByText('42%')).toBeVisible();
    expect(screen.getByText('Keep this page open until it’s done.')).toBeVisible();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent('Uploaded 25%');
    rerender(
      <ThankYouUpload
        step={{ kind: 'uploading', video, pct: 77 }}
        people={people}
        onFile={vi.fn()}
        onConsent={vi.fn()}
        onSend={vi.fn()}
        onCancel={onCancel}
      />,
    );
    expect(screen.getAllByRole('status')[0]).toHaveTextContent('Uploaded 75%');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel upload' }));
    expect(onCancel).toHaveBeenCalled();
  });

  it('processing: the normal line, then the slow one', () => {
    const { rerender } = draw({ kind: 'processing', slow: false });
    expect(screen.getByRole('heading', { name: 'Uploaded. Getting it ready…' })).toBeVisible();
    expect(screen.getByText('This usually takes less than a minute.')).toBeVisible();
    rerender(
      <ThankYouUpload
        step={{ kind: 'processing', slow: true }}
        people={people}
        onFile={vi.fn()}
        onConsent={vi.fn()}
        onSend={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByText(/This is taking longer than usual\./)).toBeVisible();
  });

  it('done: thanks by name, book again with the mentor, and the dashboard', () => {
    draw({ kind: 'done' });
    expect(screen.getByRole('heading', { level: 1, name: 'Thank you, Chiamaka' })).toBeVisible();
    expect(
      screen.getByText(/Our team watches every video before sharing it with Mariam\./),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'Book another session with Mariam' })).toHaveAttribute(
      'href',
      '/mentors/mariam-alamata',
    );
    expect(screen.getByRole('link', { name: 'Go to my dashboard' })).toHaveAttribute('href', '/');
  });

  it('already: its own words; no profile link without a slug', () => {
    draw({ kind: 'already' }, nobody);
    expect(screen.getByRole('heading', { name: 'We already have your video' })).toBeVisible();
    expect(screen.getByText(/saying thank you to your mentor/)).toBeVisible();
    expect(screen.queryByRole('link', { name: /Book another session/ })).toBeNull();
    expect(screen.getByRole('link', { name: 'Go to my dashboard' })).toBeVisible();
  });

  it('the length is announced as a length', () => {
    draw({ kind: 'review', video, consent: false, consentMissing: false, problem: null });
    expect(screen.getByRole('group', { name: 'Your video' })).toHaveTextContent('Length 0:48');
  });

  it('while the length is read: Send is off and says why; pressing it sends nothing', async () => {
    const { onSend } = draw({
      kind: 'review',
      video: { url: 'blob:local/1', seconds: null, problem: null, checking: true },
      consent: true,
      consentMissing: false,
      problem: null,
    });
    const send = screen.getByRole('button', { name: 'Send my video' });
    expect(send).toHaveAttribute('aria-disabled', 'true');
    expect(send).toHaveAccessibleDescription('Checking your video…');
    await userEvent.click(send);
    expect(onSend).not.toHaveBeenCalled();
  });

  it('uploading wins over a file problem that arrives late', () => {
    draw({
      kind: 'uploading',
      video: { url: 'blob:local/1', seconds: 120, problem: 'tooLong', checking: false },
      pct: 30,
    });
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('the outcome is not a live region (its title takes focus); processing keeps only its line live', () => {
    const { unmount } = draw({ kind: 'done' });
    expect(
      screen.queryAllByRole('status').every((s) => !s.textContent?.includes('Thank you')),
    ).toBe(true);
    unmount();
    draw({ kind: 'processing', slow: false });
    const live = screen.getAllByRole('status').filter((s) => s.textContent);
    expect(live).toHaveLength(1);
    expect(live[0]).toHaveTextContent(/^This usually takes less than a minute\.$/);
  });

  it('the first data arriving (loading → ask) doesn’t move focus', () => {
    const p = { onFile: vi.fn(), onConsent: vi.fn(), onSend: vi.fn(), onCancel: vi.fn() };
    const { rerender } = render(
      <ThankYouUpload step={{ kind: 'loading' }} people={people} {...p} />,
    );
    rerender(<ThankYouUpload step={{ kind: 'ask', refusal: null }} people={people} {...p} />);
    expect(document.activeElement).toBe(document.body);
  });

  it('focus moves to the new step’s title', () => {
    const p = { onFile: vi.fn(), onConsent: vi.fn(), onSend: vi.fn(), onCancel: vi.fn() };
    const { rerender } = render(
      <ThankYouUpload step={{ kind: 'ask', refusal: null }} people={people} {...p} />,
    );
    expect(document.activeElement).toBe(document.body);
    rerender(
      <ThankYouUpload
        step={{ kind: 'review', video, consent: false, consentMissing: false, problem: null }}
        people={people}
        {...p}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Ready to send?' })).toHaveFocus();
  });

  it('never renders anything but what it is given (no token anywhere)', () => {
    const { container } = draw({ kind: 'ask', refusal: null });
    expect(container.innerHTML).not.toMatch(/token|tyt_/i);
  });
});
