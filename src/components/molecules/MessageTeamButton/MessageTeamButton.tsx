import { ButtonAnchor, type ButtonSize } from '@/components/atoms/Button/Button';
import { newTabProps } from '@/components/atoms/ExternalLink/ExternalLink';
import { HELP_COPY, type HelpContact } from '@/lib/copy/help';

type Props = {
  /** The contact helper's answer for this viewer: the team call, or a mailto. */
  contact: HelpContact;
  size?: ButtonSize;
  onClick?: () => void;
};

/**
 * Help's outlined "Message the team" button (an article's "No", a search with
 * no result). A plain link: a new tab for the team call, the mail app for a
 * mailto.
 */
export function MessageTeamButton({ contact, size = 'medium', onClick }: Props) {
  const label = HELP_COPY.footer.message;
  return (
    <ButtonAnchor
      href={contact.href}
      variant="secondary-outlined"
      size={size}
      onClick={onClick}
      {...(contact.newTab ? newTabProps(label) : {})}
    >
      {label}
    </ButtonAnchor>
  );
}
