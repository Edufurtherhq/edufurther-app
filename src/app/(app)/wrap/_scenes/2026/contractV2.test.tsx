import { fireEvent, render, screen } from '@testing-library/react';
import { activeLetterV2 } from '@/lib/api/mock/wrapsV2';
import { toWrapLetter } from '@/lib/api/data/wraps';
import { active, goodness, light, mockCtl, muhammad } from './sceneTestKit';
import { selectArchetype } from './archetype/archetypeFrame';
import { ArchetypeScene } from './archetype/ArchetypeScene';
import { calendarMonths, selectConsistency } from './consistency/consistencyFrame';
import { ConsistencyScene } from './consistency/ConsistencyScene';
import { selectMemberSince } from './member_since/memberSinceFrame';
import { MemberSinceScene } from './member_since/MemberSinceScene';
import { ANSWER_MS, selectMinutes } from './minutes/minutesFrame';
import { MinutesScene } from './minutes/MinutesScene';
import { selectReach } from './reach/reachFrame';
import { ReachScene } from './reach/ReachScene';
import { selectRhythm } from './rhythm/rhythmFrame';
import { RhythmScene } from './rhythm/RhythmScene';
import { selectStamp, stampGlyph } from './stamp/stampView';
import { selectTopics } from './topics/topicsFrame';
import { TopicsScene } from './topics/TopicsScene';
import { recapView } from './recap/recapView';
import { playsScene, REGISTRY_2026 } from './registry';
import { resolveScenes } from '../index';

/** Contract v2's variants, scene by scene, and the old letter playing as before. */

describe('minutes (v2)', () => {
  it('minutes_guess false: no question, the answer and the trip at once', () => {
    const ctl = mockCtl();
    render(<MinutesScene t={1} reduced view={selectMinutes(light())} ctl={ctl} />);
    expect(screen.queryByRole('slider')).toBeNull();
    expect(screen.queryByText(/You guessed/)).toBeNull();
    expect(ctl.setMode).toHaveBeenCalledWith('timeline', ANSWER_MS);
    expect(ctl.cueState).toHaveBeenCalledWith({ done: true });
    expect(ctl.answer).not.toHaveBeenCalled();
    expect(screen.getByText('The same time, in flights')).toBeInTheDocument();
    expect(screen.getByText("That's almost 3 flights from Lagos to Accra.")).toBeInTheDocument();
  });

  it('minutes_guess true still asks', () => {
    render(<MinutesScene t={1} reduced view={selectMinutes(active())} ctl={mockCtl()} />);
    expect(screen.getByRole('slider')).toBeInTheDocument();
  });

  it('travel null: minutes only, no ticket', () => {
    const w = activeLetterV2();
    w.rules!.travel = null;
    w.rules!.minutes_guess = false;
    const view = selectMinutes(toWrapLetter(w));
    expect(view.ticket).toBeNull();
    render(<MinutesScene t={1} reduced view={view} ctl={mockCtl()} />);
    expect(screen.queryByText(/The same time/)).toBeNull();
  });

  it('round trips, said without "almost" when the count is exact', () => {
    const w = activeLetterV2();
    w.rules!.travel = { route: 'round_trip', count: 2, almost: false };
    w.rules!.minutes_guess = false;
    render(<MinutesScene t={1} reduced view={selectMinutes(toWrapLetter(w))} ctl={mockCtl()} />);
    expect(screen.getByText("That's 2 round trips between Lagos and London.")).toBeInTheDocument();
  });

  it('an old letter keeps its comparison ticket', () => {
    expect(selectMinutes(goodness())).toMatchObject({ guess: true, ticket: 'comparison' });
  });
});

describe('member since (v2)', () => {
  it('both all-time figures hidden: the first-session date alone, no months', () => {
    const v = selectMemberSince(light());
    expect(v.stats).toEqual([]);
    expect(v.firstSession).toEqual({ weekday: 'Saturday', date: '9 May 2026' });
    render(<MemberSinceScene t={1} reduced view={v} ctl={mockCtl()} />);
    expect(screen.getByText('Your first session')).toBeInTheDocument();
    expect(screen.getByText('Saturday, 9 May 2026.')).toBeInTheDocument();
    expect(screen.queryByText('months on EduFurther')).toBeNull();
    expect(screen.queryByText('…and still counting.')).toBeNull();
  });

  it('honours each switch on its own', () => {
    const w = activeLetterV2();
    w.rules!.show_all_time_sessions = false;
    const v = selectMemberSince(toWrapLetter(w));
    expect(v.stats.map((s) => s.label)).toEqual([
      'months on EduFurther',
      'mentees mentored so far',
    ]);
    expect(v.firstSession).toBeNull();
  });

  it('an old letter shows all three', () => {
    expect(selectMemberSince(goodness()).stats).toHaveLength(3);
  });
});

describe('reach (v2)', () => {
  it('follows mentees_view', () => {
    expect(selectReach(light())).toMatchObject({ layout: 'cards', mentees: 3 });
    expect(selectReach(active())).toMatchObject({ layout: 'dots' });
  });

  it('leaves "came back" to the returning scene only when that scene plays', () => {
    expect(selectReach(active(), true).returning).toBe(0);
    expect(selectReach(active(), false).returning).toBe(6);
  });

  it('leaves "came back" to the returning scene when the letter plays it', () => {
    const l = active();
    expect(playsScene(l, 'returning')).toBe(true);
    const { container } = render(
      <>{REGISTRY_2026.reach!.render({ t: 1, reduced: true, letter: l, ctl: mockCtl() })}</>,
    );
    expect(container.textContent).not.toContain('came back');
  });

  it('keeps "came back" when the letter does not list the returning scene', () => {
    const l = active();
    l.scenes = l.scenes.filter((k) => k !== 'returning');
    expect(playsScene(l, 'returning')).toBe(false);
    const { container } = render(
      <>{REGISTRY_2026.reach!.render({ t: 1, reduced: true, letter: l, ctl: mockCtl() })}</>,
    );
    expect(container.textContent).toContain('came back');
  });

  it('six mentees as cards draws six', () => {
    const w = activeLetterV2();
    w.figures.mentees = 6;
    w.rules!.mentees_view = 'cards';
    const { container } = render(
      <ReachScene t={1} reduced view={selectReach(toWrapLetter(w))} ctl={mockCtl()} />,
    );
    expect(container.querySelectorAll('[data-tone]')).toHaveLength(6);
  });

  it('an old letter picks by count and keeps its returning', () => {
    expect(selectReach(goodness())).toMatchObject({ layout: 'dots', returning: 6 });
    expect(selectReach(muhammad()).layout).toBe('cards');
  });
});

describe('consistency (v2)', () => {
  it('month_view calendar: the active months, inked from session_dates', () => {
    const v = selectConsistency(light());
    expect(v.calendar?.map((m) => [m.month, m.inked])).toEqual([
      [5, [9]],
      [10, [5, 13]],
      [11, [19]],
    ]);
    render(<ConsistencyScene t={1} reduced view={v} ctl={mockCtl()} />);
    expect(
      screen.getByRole('img', { name: /May: sessions on 9\. October: sessions on 5, 13/ }),
    ).toBeInTheDocument();
    // The letter keeps its shared baseline; only the carousel top-aligns.
    expect(screen.getByRole('img', { name: /sessions on 9/ })).not.toHaveAttribute('data-align');
    // Stamp 2 stays.
    expect(screen.getAllByText('Stamp 2 of 3').length).toBeGreaterThan(0);
  });

  it('lays each month out Monday first', () => {
    // 1 May 2026 is a Friday: four blanks before it.
    expect(calendarMonths(2026, [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0], [])[0]).toMatchObject({
      month: 5,
      lead: 4,
      days: 31,
      inked: [],
    });
  });

  it('bars stay for bars, and for an old letter', () => {
    expect(selectConsistency(active()).calendar).toBeNull();
    expect(selectConsistency(goodness()).calendar).toBeNull();
  });
});

describe('rhythm (v2)', () => {
  it('day_guess false: states the day, with no guess, and stamp 3 stays', () => {
    const ctl = mockCtl();
    render(<RhythmScene t={1} reduced view={selectRhythm(light())} ctl={ctl} />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(ctl.setMode).toHaveBeenCalledWith('timeline', 12000);
    expect(screen.getByText('You mentored most on Thursday.')).toBeInTheDocument();
    expect(screen.queryByText(/You guessed/)).toBeNull();
    expect(screen.getAllByText('Stamp 3 of 3').length).toBeGreaterThan(0);
  });
});

describe('topics (v2)', () => {
  it('active: asks from topic_options, then ranks every topic by percentage', () => {
    const ctl = mockCtl();
    const view = selectTopics(active());
    const { rerender } = render(<TopicsScene t={1} reduced view={view} ctl={ctl} />);
    expect(screen.getAllByRole('button')).toHaveLength(5);
    fireEvent.click(screen.getByRole('button', { name: 'Test preparation' }));
    expect(ctl.answer).toHaveBeenCalledWith('test-preparation', { correct: false });
    expect(ctl.cueState).toHaveBeenCalledWith({ done: true, wrong: true });
    rerender(<TopicsScene t={1} reduced view={view} ctl={ctl} />);
    const rows = screen.getAllByRole('listitem');
    expect(rows.map((r) => r.textContent)).toEqual([
      expect.stringMatching(/^#1 topic.*Document preparation42%$/),
      '02Scholarships & funding23%',
      '03School & program selection17%',
      '04Interview prep11%',
      '05Test prepYour guess7%',
    ]);
    expect(screen.queryByText(/session/)).toBeNull();
  });

  it('light: the same ranking; fewer than five topics, fewer rows', () => {
    const ctl = mockCtl();
    const view = selectTopics(light());
    const { rerender } = render(<TopicsScene t={1} reduced view={view} ctl={ctl} />);
    // The canonical key matches the offering slug it gathers.
    fireEvent.click(screen.getByRole('button', { name: 'School and program selection' }));
    rerender(<TopicsScene t={1} reduced view={view} ctl={ctl} />);
    expect(screen.getByText('Not quite. You guessed school and program selection.')).toHaveFocus();
    const rows = screen.getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent('Document preparation75%');
    expect(screen.getByText('Your guess').closest('li')).toHaveTextContent(
      '02School & program selection',
    );
  });

  it('one topic: the #1 card alone, the guess on it', () => {
    const l = light();
    l.figures.topics = [
      { slug: 'document-preparation', displayName: 'Document preparation', pct: 100 },
    ];
    const ctl = mockCtl();
    const view = selectTopics(l);
    const { rerender } = render(<TopicsScene t={1} reduced view={view} ctl={ctl} />);
    fireEvent.click(screen.getByRole('button', { name: 'Document preparation' }));
    rerender(<TopicsScene t={1} reduced view={view} ctl={ctl} />);
    expect(screen.getByText('You knew it.')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByText('Your guess').closest('li')).toHaveTextContent('100%');
  });

  it('a guess outside the ranking: no row marked', () => {
    const ctl = mockCtl();
    const view = selectTopics(light());
    const { rerender } = render(<TopicsScene t={1} reduced view={view} ctl={ctl} />);
    fireEvent.click(screen.getByRole('button', { name: 'Interview preparation' }));
    rerender(<TopicsScene t={1} reduced view={view} ctl={ctl} />);
    expect(screen.getByText('Not quite. You guessed interview preparation.')).toBeInTheDocument();
    expect(screen.queryByText('Your guess')).toBeNull();
  });

  it('no shares sent: the top topic alone, no percentage', () => {
    const l = light();
    l.figures.topics = [];
    const ctl = mockCtl();
    const view = selectTopics(l);
    const { rerender } = render(<TopicsScene t={1} reduced view={view} ctl={ctl} />);
    fireEvent.click(screen.getByRole('button', { name: 'Document preparation' }));
    rerender(<TopicsScene t={1} reduced view={view} ctl={ctl} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByText('Your guess').closest('li')).toHaveTextContent('Document preparation');
    expect(screen.queryByText(/%/)).toBeNull();
  });

  it('no top topic: no reveal, the scene dwells empty', () => {
    const l = light();
    l.figures.topTopic = null;
    const ctl = mockCtl();
    const { container } = render(<TopicsScene t={1} reduced view={selectTopics(l)} ctl={ctl} />);
    expect(container).toBeEmptyDOMElement();
    expect(ctl.setMode).toHaveBeenCalledWith('dwell');
  });

  it('the top topic is always an option, even when the server left it out', () => {
    const l = active();
    l.figures.topicOptions = l.figures.topicOptions!.filter(
      (o) => o.key !== 'document-preparation',
    );
    const view = selectTopics(l);
    expect(view.options.map((o) => o.key)).toContain('document-preparation');
    const ctl = mockCtl();
    render(<TopicsScene t={1} reduced view={view} ctl={ctl} />);
    fireEvent.click(screen.getByRole('button', { name: 'Document preparation' }));
    expect(ctl.cueState).toHaveBeenCalledWith({ done: true, wrong: false });
  });

  it('no options sent: the top topic alone', () => {
    const l = light();
    l.figures.topicOptions = null;
    expect(selectTopics(l).options).toEqual([
      { key: 'document-preparation', displayName: 'Document preparation' },
    ]);
  });

  it('the right pick', () => {
    const ctl = mockCtl();
    render(<TopicsScene t={1} reduced view={selectTopics(light())} ctl={ctl} />);
    fireEvent.click(screen.getByRole('button', { name: 'Document preparation' }));
    expect(ctl.cueState).toHaveBeenCalledWith({ done: true, wrong: false });
  });
});

describe('archetype and stamps (v2)', () => {
  it('a null archetype is guarded: no view, no scene', () => {
    const l = light();
    l.content.archetype = null;
    expect(selectArchetype(l)).toBeNull();
    const { container } = render(<ArchetypeScene t={1} reduced view={null} ctl={mockCtl()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('a stamp draws its server glyph; an unknown name falls back to the generic art', () => {
    expect(selectStamp(active(), 2)?.icon).toBe('wb_twilight');
    expect(stampGlyph('not_a_glyph')).toBeNull();
    expect(selectStamp(goodness(), 2)?.icon).toBeNull();
  });

  it('recap: the top topic by sessions, and the stamps in the middle with no archetype', () => {
    const l = light();
    expect(recapView(l).tiles[7]).toMatchObject({
      stat: '3',
      label: 'sessions on document preparation',
    });
    l.content.archetype = null;
    const tiles = recapView(l).tiles;
    expect(tiles[4]).toMatchObject({ label: 'stamps earned', tone: 'gold' });
    expect(tiles.filter((x) => x.label === 'stamps earned')).toHaveLength(1);
  });
});

describe('scene list', () => {
  it('plays every v2 scene the server sends, in its order', () => {
    expect(resolveScenes(REGISTRY_2026, active().scenes).map((s) => s.key)).toEqual(
      active().scenes,
    );
  });
});
