import { TEAM_EMAIL_BODY, TEAM_EMAIL_SUBJECT, helpEnabled, teamContact } from './help';

afterEach(() => vi.unstubAllEnvs());

describe('helpEnabled', () => {
  it('only "true" turns Help on', () => {
    for (const v of ['', 'false', '1', 'TRUE']) {
      vi.stubEnv('NEXT_PUBLIC_HELP_ENABLED', v);
      expect(helpEnabled(), v).toBe(false);
    }
    vi.stubEnv('NEXT_PUBLIC_HELP_ENABLED', 'true');
    expect(helpEnabled()).toBe(true);
  });
});

describe('teamContact', () => {
  it('mentees: the free call with the team', () => {
    expect(teamContact('mentee')).toEqual({ kind: 'call' });
  });

  it('mentors: an email to support, subject and template written', () => {
    vi.stubEnv('NEXT_PUBLIC_SUPPORT_EMAIL', 'help@edufurther.test');
    const c = teamContact('mentor');
    expect(c.kind).toBe('email');
    const href = c.kind === 'email' ? c.href : '';
    expect(href.startsWith('mailto:help@edufurther.test?')).toBe(true);
    const q = new URLSearchParams(href.split('?')[1]);
    expect(q.get('subject')).toBe('Help with EduFurther');
    expect(q.get('body')).toBe(TEAM_EMAIL_BODY);
    expect(TEAM_EMAIL_SUBJECT).toBe('Help with EduFurther');
    expect(TEAM_EMAIL_BODY).toContain('What I was trying to do:');
    expect(TEAM_EMAIL_BODY).toContain('What happened:');
  });

  it('mentors: support@edufurther.org when the address is unset', () => {
    vi.stubEnv('NEXT_PUBLIC_SUPPORT_EMAIL', '');
    const c = teamContact('mentor');
    expect(c.kind === 'email' && c.href.startsWith('mailto:support@edufurther.org?')).toBe(true);
  });
});
