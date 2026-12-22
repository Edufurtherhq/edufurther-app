import { DEFAULT_SUPPORT_EMAIL } from '@/lib/config/support';
import { mailtoHref, roleWord, supportMailBody, supportMailto } from './mailto';

describe('supportMailto', () => {
  afterEach(() => vi.unstubAllEnvs());
  it('goes to the configured support address', () => {
    vi.stubEnv('NEXT_PUBLIC_SUPPORT_EMAIL', ' help@example.org ');
    expect(supportMailto()).toBe('mailto:help@example.org');
  });
  it('falls back to the default when the config is unset or not an address', () => {
    expect(DEFAULT_SUPPORT_EMAIL).toBe('support@edufurther.org');
    vi.stubEnv('NEXT_PUBLIC_SUPPORT_EMAIL', '');
    expect(supportMailto()).toBe('mailto:support@edufurther.org');
    vi.stubEnv('NEXT_PUBLIC_SUPPORT_EMAIL', 'not an address');
    expect(supportMailto()).toBe('mailto:support@edufurther.org');
    // Anything that would add a header or a second recipient to the mailto.
    for (const v of ['a@b.co?cc=x@y.zz', 'a@b.co&bcc=x', 'a@b.co#x', 'a,e@x.yz', 'a%40@b.co'])
      expect((vi.stubEnv('NEXT_PUBLIC_SUPPORT_EMAIL', v), supportMailto())).toBe(
        'mailto:support@edufurther.org',
      );
  });
  it('prefills the subject and body, encoded', () => {
    expect(supportMailto('A & B', 'Hi,\nthanks')).toBe(
      'mailto:support@edufurther.org?subject=A%20%26%20B&body=Hi%2C%0Athanks',
    );
    expect(supportMailto(undefined, 'Body only')).toBe(
      'mailto:support@edufurther.org?body=Body%20only',
    );
  });
});

describe('mailtoHref', () => {
  it('encodes the address so it cannot add fields of its own', () => {
    expect(mailtoHref('amara.okafor@example.com')).toBe('mailto:amara.okafor@example.com');
    expect(mailtoHref('a?cc=x@evil.com&b@example.com')).toBe(
      'mailto:a%3Fcc%3Dx%40evil.com%26b@example.com',
    );
  });
});

describe('supportMailBody', () => {
  it('greets, says the request, lists the details and signs with the first name, in CRLF', () => {
    expect(
      supportMailBody(
        ['I had a problem.', '', 'What happened:', '- '],
        ['Name: Amara Okafor', 'Role: Mentee'],
        {
          firstName: 'Amara',
        },
      ),
    ).toBe(
      [
        'Hi EduFurther team,',
        '',
        'I had a problem.',
        '',
        'What happened:',
        '- ',
        '',
        'Name: Amara Okafor',
        'Role: Mentee',
        '',
        'Thanks,',
        'Amara',
      ].join('\r\n'),
    );
  });

  it('leaves out the details block when there are none, and the name when there is no sender', () => {
    expect(supportMailBody(['Please help.'])).toBe(
      'Hi EduFurther team,\r\n\r\nPlease help.\r\n\r\nThanks,',
    );
    expect(supportMailBody(['Please help.'], [], { firstName: 'Ade' })).toBe(
      'Hi EduFurther team,\r\n\r\nPlease help.\r\n\r\nThanks,\r\nAde',
    );
  });
});

describe('roleWord', () => {
  it('names the role as support reads it', () => {
    expect(roleWord(true)).toBe('Mentor');
    expect(roleWord(false)).toBe('Mentee');
  });
});
