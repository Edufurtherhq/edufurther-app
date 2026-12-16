import { describe, expect, it, vi } from 'vitest';
import { linkSwitch, onboardingDestination } from './OnboardingEntry';

type Viewer = Parameters<typeof onboardingDestination>[0];
const member = (isMentor: boolean, isApprovedMentor = false, mentorApprovedSeen?: boolean) =>
  ({ kind: 'member', id: 'u1', isMentor, isApprovedMentor, mentorApprovedSeen }) as Viewer;
const q = (s = '') => new URLSearchParams(s);

describe('onboardingDestination', () => {
  it('sends a mentee to the mentee flow, keeping the query', () => {
    expect(onboardingDestination(member(false), q('for=ada&sid=s1&time=2026-10-20T10%3A00Z'))).toBe(
      '/onboarding/mentee?for=ada&sid=s1&time=2026-10-20T10%3A00Z',
    );
    expect(onboardingDestination(member(false), q())).toBe('/onboarding/mentee');
  });

  it('sends a mentor home until mentor onboarding ships', () => {
    expect(onboardingDestination(member(true), q())).toBe('/home');
  });

  it('a member’s path is the account’s, and role= is dropped from the address', () => {
    expect(onboardingDestination(member(false), q('role=mentor'))).toBe('/onboarding/mentee');
    expect(onboardingDestination(member(false), q('role=admin&for=ada'))).toBe(
      '/onboarding/mentee?for=ada',
    );
  });

  it('no link switch while mentor onboarding is off', () => {
    const fresh = { ...member(false), isMentee: false, onboardingStarted: false } as Viewer;
    expect(linkSwitch(fresh, q('role=mentor'))).toBeNull();
  });

  it('asks a guest to sign up first, coming back here', () => {
    expect(onboardingDestination({ kind: 'guest' }, q('for=ada'))).toBe(
      '/signup?next=%2Fonboarding%3Ffor%3Dada',
    );
  });

  it('a guest marked role=mentor signs up as a mentor (the sign-up flow sets the role)', () => {
    expect(onboardingDestination({ kind: 'guest' }, q('role=mentor'))).toBe(
      '/signup?role=mentor&next=%2Fonboarding%3Frole%3Dmentor',
    );
    // Only the literal value counts.
    expect(onboardingDestination({ kind: 'guest' }, q('role=admin'))).toBe(
      '/signup?next=%2Fonboarding%3Frole%3Dadmin',
    );
  });

  it('waits while the viewer loads', () => {
    expect(onboardingDestination({ kind: 'loading', signedIn: null }, q())).toBeNull();
  });
});

describe('onboardingDestination — mentor onboarding on (PRD F4)', () => {
  async function load() {
    vi.resetModules();
    vi.stubEnv('NEXT_PUBLIC_MENTOR_ONBOARDING_ENABLED', 'true');
    vi.stubEnv('NEXT_PUBLIC_ONBOARDING_ENABLED', 'true');
    return (await import('./OnboardingEntry')).onboardingDestination;
  }

  it('sends an applicant to their application, keeping the query', async () => {
    const dest = await load();
    expect(dest(member(true), q('utm=email'))).toBe('/mentor-application?utm=email');
    expect(dest(member(true), q())).toBe('/mentor-application');
  });

  it('a mentor sign-up remembered on the account continues as a mentor', async () => {
    const dest = await load();
    const signedUp = { ...member(false), signedUpAsMentor: true } as Viewer;
    expect(dest(signedUp, q())).toBe('/onboarding/mentor');
    expect(dest(signedUp, q('utm=email'))).toBe('/onboarding/mentor?utm=email');
  });

  it('a fresh mentee with role=mentor is switched first, then routed without the param', async () => {
    const dest = await load();
    const { linkSwitch: sw } = await import('./OnboardingEntry');
    const fresh = { ...member(false), isMentee: false, onboardingStarted: false } as Viewer;
    expect(sw(fresh, q('role=mentor'))).toBe('mentor');
    // After the switch the account is mentor-side: no second switch, the mentor steps.
    const switched = { ...fresh, signedUpAsMentor: true } as Viewer;
    expect(sw(switched, q('role=mentor'))).toBeNull();
    expect(dest(switched, q('role=mentor'))).toBe('/onboarding/mentor');
  });

  it('a fresh mentor sign-up with role=mentee is switched to mentee', async () => {
    await load();
    const { linkSwitch: sw } = await import('./OnboardingEntry');
    const signedUp = {
      ...member(false),
      signedUpAsMentor: true,
      isMentee: false,
      onboardingStarted: false,
    } as Viewer;
    expect(sw(signedUp, q('role=mentee'))).toBe('mentee');
  });

  it('never switches a started, settled or wrong-valued account', async () => {
    await load();
    const { linkSwitch: sw } = await import('./OnboardingEntry');
    const base = { ...member(false), isMentee: false, onboardingStarted: false } as Viewer;
    expect(sw({ ...base, onboardingStarted: true } as Viewer, q('role=mentor'))).toBeNull();
    expect(sw({ ...base, isMentee: true } as Viewer, q('role=mentor'))).toBeNull();
    expect(sw(member(true), q('role=mentee'))).toBeNull();
    expect(sw(base, q('role=admin'))).toBeNull();
    expect(sw(base, q('role=Mentor'))).toBeNull();
    // The account's own role: nothing to switch.
    expect(sw(base, q('role=mentee'))).toBeNull();
    expect(sw({ kind: 'guest' }, q('role=mentor'))).toBeNull();
  });

  it('sends an approved mentor to the dashboard, after the approved screen once', async () => {
    const dest = await load();
    expect(dest(member(true, true), q())).toBe('/dashboard');
    expect(dest(member(true, true, true), q())).toBe('/dashboard');
    expect(dest(member(true, true, false), q())).toBe('/mentor-application');
  });
});
