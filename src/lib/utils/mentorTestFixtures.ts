/**
 * One sample mentor for tests and stories (a card, a result, the booking
 * modal), as `bookingTestFixtures` does for bookings. Override what a case is about.
 */
import type { Mentor } from '@/types/mentor';

export const sampleMentor = (over: Partial<Mentor> = {}): Mentor => ({
  id: 'm1',
  profileHref: '/mentors/m1',
  name: 'Olajuwon Samuel',
  firstName: 'Olajuwon',
  initials: 'OS',
  photoUrl: null,
  photoFocus: null,
  cover: 'sky',
  degreeLine: 'MSc, Computer Science',
  institution: 'University of London',
  completedSessions: 23,
  reviewCount: 11,
  rating: 4.9,
  label: 'top-rated',
  offer: 'free',
  nextAvailableAt: '2026-09-28T12:00:00Z',
  nextAvailableState: 'open',
  takingBookings: true,
  topics: [{ slug: 'application-documents', label: 'Application documents' }],
  ...over,
});
