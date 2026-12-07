import { ConfirmDialog } from '../../components/ConfirmDialog';
import { StateError } from '../../components/StateError';
import { StateLoading } from '../../components/StateLoading';
import { CARD_TEXT } from '../../services/reviewMissingView';
import { SubDialogSlots } from '../subscriptions/dialogs';
import { AskOneDialog } from './AskOneDialog';
import { MissingCard } from './MissingCard';
import { SuggestCard } from './SuggestCard';
import { useMissing } from './useMissing';

/** The cards under the category inbox: what is missing on subscriptions and rates (B to G), then same-price suggestions (H). Each card reads its own query. */
export function MissingSection() {
  const m = useMissing();
  const { t, groups, suggestions, walk, dialogs, notThis } = m;
  const cards = groups.data ?? [];
  // H goes after D and before E, F, G (the approved order).
  const at = cards.findIndex((g) => g.case > 'D');
  const hAt = at < 0 ? cards.length : at;
  const suggest = suggestions.data?.length ? (
    <SuggestCard
      key="H" items={suggestions.data} t={t} busy={m.busy} detail={m.detail}
      onConfirm={(s, k) => void m.confirm(s, k)} onNot={m.setNotThis} onCharges={m.openLinkCharges}
    />
  ) : null;
  const nodes = cards.map((g) => (
    <MissingCard
      key={g.case} kind={g.case} title={t(CARD_TEXT[g.case].title)} why={t(CARD_TEXT[g.case].why)} rows={m.rows(g)} t={t}
      onAsk={(k) => m.startWalk(g, k)} onCharges={m.openCharges}
    />
  ));
  nodes.splice(hAt, 0, ...(suggest ? [suggest] : []));

  return (
    <div data-review-missing className="mt-4 flex flex-col gap-4">
      {(groups.isPending || suggestions.isPending) && <StateLoading label={t('m_loading')} rows={2} />}
      {(groups.isError || suggestions.isError) && (
        <StateError title={t('m_err')} body={t('m_err_b')} retryLabel={t('retry')} onRetry={() => { void groups.refetch(); void suggestions.refetch(); }} />
      )}
      {nodes}
      {walk && !m.skipping && (
        <AskOneDialog
          key={`${walk.group.case}-${walk.k}`} view={m.askView(walk)} t={t}
          onSave={(v) => m.save(walk, v)} onSkip={() => m.skip(walk)} onClose={m.closeWalk}
        />
      )}
      {/* Mounted only while asking, in the commit the walk dialog unmounts: AppDialog allows one front dialog. */}
      {m.skipping !== null && <ConfirmDialog
        open title={t('ns_t')} body={t('ns_b', { n: m.skipping ?? '' })} confirmLabel={t('ns_ok')} cancelLabel={t('ns_back')} closeLabel={t('close')}
        onConfirm={() => void m.confirmSkip()} onCancel={m.cancelSkip} busy={m.skipBusy} danger={false}
      />}
      {notThis && (
        <AskOneDialog
          key={notThis.link.id} view={m.notThisView(notThis)} t={t}
          onSave={(v) => m.answerNotThis(notThis, v)} onClose={() => m.setNotThis(null)}
        />
      )}
      {dialogs.current && <SubDialogSlots current={dialogs.current} onClose={m.closeLink} onSaved={(id, name) => void m.created(id, name)} pick={m.pick} />}
    </div>
  );
}
