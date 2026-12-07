import { useCallback, useState, type ReactNode } from 'react';
import { merchantsStrings } from '../../i18n/merchants';
import { useT } from '../../i18n/useT';
import { subscriptionsStrings } from '../../i18n/subscriptions';
import { rowName } from '../../services/subRowCalc';
import { MerchantEditDialog } from '../merchants/MerchantEditDialog';
import { useMerchantList } from '../merchants/hooks';
import { useListCard } from './hooks';
import { SubChargesDialog } from './SubChargesDialog';
import { SubLinkDialog, type FromTxn, type PickProps } from './SubLinkDialog';

// What a row asks for. Only ids: the dialogs read their data through the hooks.
export type SubDialog =
  | { kind: 'link'; rowId: string | null; fromTxn?: FromTxn } // null = "Add subscription"; fromTxn: from a transaction (merchant + currency)
  | { kind: 'charges'; rowId: string }
  | { kind: 'charges'; linkId: number } // the charges of one link (Review card H)
  | { kind: 'merchant'; merchantId: string };

export type SubDialogApi = { open: (d: SubDialog) => void };

/** UI state of the open dialog (not server data). */
export function useSubDialogs(): { api: SubDialogApi; current: SubDialog | null; close: () => void } {
  const [current, setCurrent] = useState<SubDialog | null>(null);
  const open = useCallback((d: SubDialog) => setCurrent(d), []);
  const close = useCallback(() => setCurrent(null), []);
  return { api: { open }, current, close };
}

function MerchantSlot({ merchantId, onClose }: { merchantId: string; onClose: () => void }) {
  const t = useT(subscriptionsStrings);
  const mt = useT(merchantsStrings);
  const merchant = useMerchantList().data?.find((m) => m.id === merchantId);
  // The rename dialog is the merchants feature's; Subscriptions asks for its app-domain field.
  return merchant ? <MerchantEditDialog merchant={merchant} t={mt} onClose={onClose} withDomain title={t('mr_title', { n: merchant.display_name?.trim() || merchantId })} doneText={t('mr_done')} /> : null;
}

/** The link, charges and merchant dialogs. One is open at a time; each is mounted only while open so its form starts fresh. */
export function SubDialogSlots({ current, onClose, onSaved, pick }: { current: SubDialog | null; onClose: () => void; onSaved?: (linkId: number, name: string) => void; pick?: PickProps }): ReactNode {
  const card = useListCard();
  const data = card.status === 'ready' ? card.data : null;
  if (!current) return null;
  if (current.kind === 'merchant') return <MerchantSlot merchantId={current.merchantId} onClose={onClose} />;
  if (current.kind === 'link' && current.rowId === null) {
    // From a transaction: edit the merchant's detected subscription when there is one, else add with the merchant prefilled.
    const found = current.fromTxn && current.fromTxn.amount === undefined && data?.every.find((r) => !r.orphan && (r.merchant_id ?? r.id) === current.fromTxn?.merchantId);
    return found ? <SubLinkDialog key={found.id} row={found} data={data} onClose={onClose} onSaved={onSaved} {...pick} /> : <SubLinkDialog row={null} data={data} onClose={onClose} fromTxn={current.fromTxn} onSaved={onSaved} {...pick} />;
  }
  const row = data?.every.find((r) => ('rowId' in current ? r.id === current.rowId : r.link?.id === current.linkId));
  if (!data || !row) return null;
  return current.kind === 'link'
    ? <SubLinkDialog key={row.id} row={row} data={data} onClose={onClose} {...pick} />
    : <SubChargesDialog key={row.id} row={row} data={data} name={rowName(row, data.ctx.merchants)} onClose={onClose} />;
}
