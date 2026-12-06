import Typography from '@mui/material/Typography';
import { AppDialog } from '../../components/AppDialog';
import { Chip } from '../../components/Chip';
import { Combobox } from '../../components/Combobox';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Field } from '../../components/Field';
import { Money } from '../../components/Money';
import { Notice } from '../../components/Notice';
import { money } from '../../services/format';
import { nameOf } from '../../services/merchantsCalc';
import type { Merchant } from '../../types/domain';
import { count, type MerchantsT } from './count';
import { iso, type useMergeFlow } from './useMergeFlow';

type Props = { flow: ReturnType<typeof useMergeFlow>; t: MerchantsT; lang: 'en' | 'ar' };

const comboText = (t: MerchantsT) => ({ noOptionsText: t('noMatch'), clearText: t('clearList'), openText: t('open'), closeText: t('closeList') });
const option = (m: Merchant) => ({ value: m.id ?? '', label: nameOf(m) });

/** Merge in two steps: choose (what to merge, which to keep), then a ConfirmDialog that says it is permanent. Only the confirm calls the RPC. */
export function MergeDialog({ flow, t, lang }: Props) {
  const { picked, kept, dead } = flow;
  const keptName = kept ? iso(nameOf(kept)) : '';
  return (
    <>
      <AppDialog
        open={flow.step === 'choose'} title={t('m_title')} closeLabel={t('close')} cancelLabel={t('cancel')} onClose={flow.close}
        primary={{ label: t('m_review'), onClick: () => void flow.review(), disabled: !flow.canReview || flow.busy }}
      >
        <div className="flex flex-col gap-4">
          <Typography>{t('m_intro')}</Typography>
          <Field
            id="mm-sel" label={t('m_sel')}
            control={() => (
              <div className="flex flex-wrap gap-2">
                {picked.map((m) => (
                  <Chip key={m.id} label={nameOf(m)} onRemove={picked.length > 1 ? () => flow.remove(m.id ?? '') : undefined} removeLabel={t('m_remove', { f: nameOf(m) })} />
                ))}
              </div>
            )}
          />
          <Combobox key={picked.length} label={t('m_add')} placeholder={t('m_add')} options={flow.candidates.map(option)} value={null}
            onChange={(v) => v && flow.add(v)} {...comboText(t)} />
          <Field
            id="mm-keep" label={t('m_keep')} help={t('m_keep_h')}
            control={() => <Combobox label={t('m_keep')} options={picked.map(option)} value={flow.keep} onChange={(v) => v && flow.setKeep(v)} {...comboText(t)} />}
          />
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {picked.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-2">
                <span><bdi>{nameOf(m)}</bdi> {m.id === flow.keep && <Chip label={t('m_kept')} tone="success" />}</span>
                <Typography variant="body2" color="text.secondary">{count(t, lang, 'tx', m.tx_count ?? 0)} · <Money amount={Number(m.spent_egp)} lang={lang} /></Typography>
              </li>
            ))}
          </ul>
          {kept && <Typography sx={{ fontWeight: 600 }}>{t('m_after', { n: nameOf(kept), tx: count(t, lang, 'tx', flow.txTotal), m: money(flow.spentTotal, 'EGP', lang) })}</Typography>}
          {!flow.canReview && <Typography role="status" variant="body2" color="text.secondary">{t('m_min')}</Typography>}
          {flow.error && <Notice kind="err" body={flow.error} />}
        </div>
      </AppDialog>
      <ConfirmDialog
        open={flow.step === 'confirm'} title={t('c_title', { n: count(t, lang, 'mc', dead.length + 1), k: keptName })} body={t('c_head')}
        confirmLabel={t('c_go', { k: count(t, lang, 'mc', dead.length) })} cancelLabel={t('c_back')} closeLabel={t('close')}
        onConfirm={flow.confirm} onCancel={flow.back} busy={flow.busy}
        detail={
          <>
            <ul className="mt-2 ps-5">
              <li>{t('c_move', { tx: count(t, lang, 'tx', flow.txTotal), k: keptName })}</li>
              <li>{t('c_del', { n: count(t, lang, 'mc', dead.length), names: dead.map((m) => iso(nameOf(m))).join(', ') })}</li>
              {flow.links > 0 && <li>{t('c_links', { n: count(t, lang, 'ln', flow.links), k: keptName })}</li>}
            </ul>
            {flow.error && <Notice kind="err" body={flow.error} />}
          </>
        }
      />
    </>
  );
}
