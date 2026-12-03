import { Button } from '@/components/atoms/Button/Button';
import { ADMIN_BULK as B } from '@/lib/copy/admin';
import styles from './AdminBulkBar.module.css';

/**
 * An admin list's bulk bar, with any row checked (Admin.dc.html `bulkOn`,
 * Admin Thank-you videos.dc.html): "{n} selected", Clear, then the one action
 * ("Approve 3", "Send reminder to 3 mentees").
 */
export function AdminBulkBar({
  count,
  actionLabel,
  onClear,
  onAction,
}: {
  count: number;
  actionLabel: string;
  onClear: () => void;
  onAction: () => void;
}) {
  return (
    <div role="region" aria-label={B.region} className={styles.bar}>
      <span className={styles.count}>{B.selected(count)}</span>
      <Button variant="text" size="small" onClick={onClear}>
        {B.clear}
      </Button>
      <Button size="small" onClick={onAction}>
        {actionLabel}
      </Button>
    </div>
  );
}
