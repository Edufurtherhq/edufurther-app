import { mockParty } from './parties';

describe('mockParty', () => {
  it('builds a live PartyRead with nothing settled yet', () => {
    expect(mockParty('u1', 'Amara', 'Okafor', 'Europe/London', { degree: 'MSc' })).toMatchObject({
      id: 'u1',
      deleted: false,
      first_name: 'Amara',
      last_name: 'Okafor',
      timezone: 'Europe/London',
      joined_at: null,
      attendance_status: 'pending',
      degree: 'MSc',
      institution: null,
    });
  });
});
