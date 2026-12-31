'use client';

import { HowThisWorks, showHowThisWorks } from '@/app/_shell/help/HowThisWorks';
import { useRef, useState } from 'react';
import { Skeleton } from '@/components/atoms/Skeleton/Skeleton';
import { InviteBanner } from '@/components/molecules/InviteBanner/InviteBanner';
import { MatchPill } from '@/components/molecules/MatchPill/MatchPill';
import { MatchPrompt } from '@/components/molecules/MatchPrompt/MatchPrompt';
import { Notice } from '@/components/molecules/Notice/Notice';
import { PageHero } from '@/components/molecules/PageHero/PageHero';
import { RemovableChip } from '@/components/molecules/RemovableChip/RemovableChip';
import { SearchField } from '@/components/molecules/SearchField/SearchField';
import { TopicFilter } from '@/components/molecules/TopicFilter/TopicFilter';
import { FeaturedMentor } from '@/components/organisms/FeaturedMentor/FeaturedMentor';
import { FeaturedMentorSkeleton } from '@/components/organisms/FeaturedMentor/FeaturedMentorSkeleton';
import { SignInBookingFlow } from '@/app/_shell/SignInBookingFlow';
import { MentorResults } from '@/components/organisms/MentorResults/MentorResults';
import { ModalShell } from '@/components/templates/ModalShell/ModalShell';
import {
  useRequestBooking,
  useSessionTypes,
  useSlots,
  useUploadIntakeFile,
} from '@/lib/api/data/booking';
import { useInviteLookup } from '@/lib/api/data/invite';
import { profileLinkSource } from '@/lib/analytics/profileSource';
import { useFeaturedMentor, useMentors, useTopics } from '@/lib/api/data/mentors';
import { INVITE_LANDING_COPY } from '@/lib/copy/invite';
import { inSentence, studiedInLabel, viewerZone } from '@/lib/utils/format';
import { FIRST_PAINT_ZONE, useDeviceTimeZone } from '@/lib/utils/useDeviceTimeZone';
import { storedInviteCode } from '@/lib/utils/inviteCode';
import { personCover } from '@/lib/utils/person';
import { useHydrated } from '@/lib/utils/useHydrated';
import { useIsNarrow } from '@/lib/utils/narrow';
import { useMediaQuery } from '@/lib/utils/useMediaQuery';
import { useOnline } from '@/lib/utils/useOnline';
import type { Mentor } from '@/types/mentor';
import { firstReasonsFor } from './firstReasons';
import styles from './ExploreScreen.module.css';
import { bookBlockedFor } from '@/app/_shell/bookBlocked';
import { MATCH_CALL_URL, teamCallUrl, useAppShell } from '@/app/_shell/useAppShell';
import { isMenteeSide } from '@/lib/utils/access';
import { pillLayout, useFloatingPrompt } from './useFloatingPrompt';
import { useExploreFilters } from './useExploreFilters';
import { useSearchEvent } from './useSearchEvent';
import { plural } from '@/lib/copy/common';

/**
 * Design matchPrompt, the team-call prompt: signed-in mentees with ≤ 2 sessions
 * only. Guests don't see it; they have "Get started free" instead.
 */
const MATCH_PROMPT_MAX_SESSIONS = 2;
const MATCH_PROMPT_BODY =
  'Book a free 1-on-1 call with someone from the EduFurther team. We’ll help you plan your next steps and suggest mentors to start with.';

function countLabel(
  q: string,
  topicCount: number,
  studiedIn: string | null,
  total: number | null,
): string {
  const topics = topicCount ? ` for ${plural(topicCount, 'topic')}` : '';
  // Design countMode=known when the API sends a total (backend reply #7, coming); unknown otherwise.
  if (total !== null) return `${plural(total, 'mentor')}${topics}`;
  if (q) return `Mentors matching “${q}”`;
  if (topicCount) return `Mentors for ${plural(topicCount, 'topic')}`;
  if (studiedIn) return `Mentors who ${inSentence(studiedIn)}`;
  return 'All mentors';
}

export function ExploreScreen() {
  const { viewer, member, chrome, canBook } = useAppShell();
  const online = useOnline();
  // One card per row under 768px, two above — the match prompt goes after the first row.
  const cardsPerRow = useIsNarrow() ? 1 : 2;
  const guest = viewer.kind === 'guest';
  // Booking waits until the account is known; the Book buttons say why (bookBlocked.ts).
  const bookBlocked = bookBlockedFor(viewer);
  // "Invited by {First}" (PRD Invite Landing, founder 2 Nov): a guest holding
  // a live invite sees who invited them until they sign up. Read each render,
  // after hydration (the device's storage): a claim or a clear removes it.
  // The lookup is the one the landing and sign-up share, cached by code.
  const hydrated = useHydrated();
  const heldCode = hydrated && guest ? storedInviteCode() : null;
  const inviter = useInviteLookup(heldCode).data;

  const filters = useExploreFilters(online);
  const { q, offerings, country, checkingCountry, hasFilters, clearAll } = filters;
  const studiedIn = country && studiedInLabel(country.name);
  const filtersRef = useRef<HTMLDivElement>(null);
  const [booking, setBookingState] = useState<Mentor | null>(null);
  // Mentors can't book (product, 2026-09-29): nothing opens the flow for them.
  const setBooking = (m: Mentor | null) => setBookingState(canBook ? m : null);
  const [bookingTypeId, setBookingTypeId] = useState<string | null>(null);
  const timeZone = useDeviceTimeZone() ?? FIRST_PAINT_ZONE;

  const topics = useTopics();
  const search = { q, offerings, country: country?.code ?? null };
  const results = useMentors(search, !checkingCountry);
  useSearchEvent({ ...search, source: filters.source }, results);
  const sessionTypes = useSessionTypes(booking?.id ?? null);
  // The offering being booked: the one picked in the modal, else the first.
  const typeId = bookingTypeId ?? sessionTypes.data?.[0]?.id ?? null;
  // Booking opens in the account's saved zone, as from every other entry point.
  const bookingZone = viewerZone(member?.timeZone, timeZone);
  const slots = useSlots(booking?.id ?? null, typeId, bookingZone);
  const request = useRequestBooking();
  const uploadIntakeFile = useUploadIntakeFile();

  // Hidden while searching and on the no-mentors / error states (Design decisions: featured).
  const noSupply =
    !results.isLoading && !results.error && results.mentors.length === 0 && !hasFilters;
  const featuredOn = !q && !country && !checkingCountry && !results.error && !noSupply;
  const featuredQuery = useFeaturedMentor(featuredOn);
  const featured = featuredQuery.featured;

  // isMenteeSide: mentees and new members, never a mentor (pending included).
  const showMatchPrompt =
    !!MATCH_CALL_URL &&
    isMenteeSide(member) &&
    member.completedSessions <= MATCH_PROMPT_MAX_SESSIONS;
  const matchPrompt = showMatchPrompt ? (
    <MatchPrompt href={teamCallUrl(member)} external body={MATCH_PROMPT_BODY} />
  ) : null;

  // Floating pill once the in-page prompt scrolls away (design promptSticky=on).
  // × minimises it for the session; it hides while a booking is open.
  const [pillMinimised, setPillMinimised] = useState(false);
  const floating = useFloatingPrompt(showMatchPrompt, chrome === 'member');
  const showPill = showMatchPrompt && floating.passed && !booking;
  const pill = pillLayout(floating, pillMinimised);

  const closeBooking = () => {
    setBooking(null);
    setBookingTypeId(null);
    request.reset();
  };

  return (
    <>
      {heldCode && inviter && (
        <InviteBanner
          className={styles.inviteBanner}
          initial={inviter.firstName.charAt(0).toUpperCase()}
          tone={personCover(heldCode)}
          photoUrl={inviter.photoUrl}
          lead={INVITE_LANDING_COPY.banner.lead(inviter.firstName)}
          rest={INVITE_LANDING_COPY.banner.rest}
        />
      )}
      <div
        className={styles.page}
        // A profile opened from the results or the featured card (PRD 30).
        onClickCapture={profileLinkSource('explore')}
      >
        {viewer.kind === 'error' && (
          // PROVISIONAL copy: /me failed. The page still works as a public list.
          <Notice tone="neutral" icon="error" title="We couldn’t load your account.">
            Mentors below still work.{' '}
            <button
              type="button"
              className={styles.inlineAction}
              onClick={viewer.retry}
              disabled={viewer.retrying}
              aria-busy={viewer.retrying || undefined}
            >
              {viewer.retrying ? 'Trying again…' : 'Try again'}
            </button>
          </Notice>
        )}
        {viewer.kind === 'accountExists' && (
          // PROVISIONAL copy (backend PR #238). No support channel is defined yet,
          // so there is no link: design request #27.
          <Notice tone="info" icon="error" title="This email already has an EduFurther account.">
            It isn’t linked to this sign-in yet. Please contact EduFurther support to connect them.
            You can still browse mentors.
          </Notice>
        )}
        {viewer.kind === 'unlinked' && (
          // PROVISIONAL (backend auth reply 2026-09-27): no self-signup yet, so a new
          // email signs in to no account. Copy until the product decides the flow.
          <Notice tone="info" icon="new_releases" title="Your account isn’t ready yet.">
            You can browse mentors now. Booking opens once your account is set up.
          </Notice>
        )}
        <PageHero
          title="Find a mentor for your grad school applications"
          subtitle="Get guidance from mentors who have been through the process. Explore free 1:1 mentorship sessions."
        />

        {featuredOn && featuredQuery.isLoading && <FeaturedMentorSkeleton />}
        {featuredOn && featured && (
          <FeaturedMentor
            mentor={featured}
            onBook={setBooking}
            timeZone={timeZone}
            offline={!online}
            bookBlocked={bookBlocked}
            canBook={canBook}
          />
        )}

        <div
          ref={filtersRef}
          role="group"
          aria-label="Filter mentors"
          tabIndex={-1}
          className={styles.filters}
        >
          {/* Topics that fail to load leave search working; chips are hidden, not faked. */}
          {!topics.error && (
            <TopicFilter
              heading="What do you need help with?"
              topics={topics.topics}
              selected={offerings}
              onToggle={filters.toggleOffering}
              showClear={hasFilters || filters.input.length > 0}
              onClear={clearAll}
              isLoading={topics.isLoading}
              disabled={!online}
            />
          )}
          <SearchField
            label="Search mentors"
            placeholder="Search mentors by name, school or program"
            value={filters.input}
            onChange={filters.setInput}
            onSubmit={(v) => filters.setQ(v.trim())}
            onClear={filters.clearSearch}
            disabled={!online}
          />
          {/* Its line is held while a linked country is checked, so nothing jumps. */}
          {checkingCountry && <Skeleton width="180px" height="32px" radius="md" />}
          {studiedIn && (
            <div className={styles.applied}>
              <RemovableChip
                removeLabel={`Remove ${studiedIn}`}
                busy={!online}
                onRemove={() => {
                  filters.clearCountry();
                  // The × goes with the chip. The group, not the field: a phone's
                  // keyboard would open over the results.
                  filtersRef.current?.focus({ preventScroll: true });
                }}
              >
                {studiedIn}
              </RemovableChip>
            </div>
          )}
        </div>

        <MentorResults
          mentors={results.mentors}
          isLoading={results.isLoading}
          isRefreshing={results.isRefreshing}
          error={results.error}
          onRetry={results.retry}
          countLabel={countLabel(q, offerings.length, studiedIn, results.total)}
          total={results.total}
          timeZone={timeZone}
          hasFilters={hasFilters}
          query={q}
          studiedIn={studiedIn}
          hasTopics={offerings.length > 0}
          onClearSearch={clearAll}
          onBook={setBooking}
          bookBlocked={bookBlocked}
          canBook={canBook}
          selfId={member?.isApprovedMentor ? member.id : null}
          offline={!online}
          restarted={results.restarted}
          onDismissRestarted={results.dismissRestarted}
          hasMore={results.hasMore}
          loadingMore={results.loadingMore}
          loadMoreError={results.loadMoreError}
          onLoadMore={results.loadMore}
          // Design default cardTopics=hide; topics show on the profile and when booking.
          showTopics={false}
          interstitial={matchPrompt}
          interstitialAfter={cardsPerRow}
        />
      </div>

      {showPill && (
        <MatchPill
          href={teamCallUrl(member)}
          external
          size={pill.size}
          dock={pill.dock}
          bottom={pill.bottom}
          tracking={pill.tracking}
          // Phones: the icon explains itself in a popover. Desktop: it only exists after
          // ×, and restores the full pill.
          miniAction={floating.isMobile ? 'popover' : 'restore'}
          body={MATCH_PROMPT_BODY}
          onMinimise={() => setPillMinimised(true)}
          onRestore={() => setPillMinimised(false)}
        />
      )}

      {/* Also closes an open booking if /me turns the viewer into a mentor (review of #52). */}
      {booking && canBook && (
        <SignInBookingFlow
          key={booking.id}
          mentor={booking}
          entryPoint="explore"
          sessionTypes={sessionTypes}
          sessionTypeId={typeId}
          onSessionTypeChange={setBookingTypeId}
          slots={slots}
          isGuest={viewer.kind === 'loading' ? null : guest}
          onRequest={request.request}
          requestPending={request.isPending}
          requestDone={request.isDone}
          requestConfirmed={request.isConfirmed}
          requestError={request.error}
          onUpload={uploadIntakeFile}
          onClose={closeBooking}
          deviceZone={timeZone}
          initialZone={bookingZone}
          firstReasons={firstReasonsFor(booking)}
          helpLink={showHowThisWorks('booking', member) && <HowThisWorks place="booking" />}
          renderShell={(shell, body) => (
            <ModalShell
              title={shell.title}
              subtitle={shell.subtitle}
              size="xl"
              onClose={closeBooking}
              sheet={shell.sheet}
              footer={shell.footer}
            >
              {body}
            </ModalShell>
          )}
        />
      )}
    </>
  );
}
