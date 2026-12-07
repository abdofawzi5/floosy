import { act, renderHook } from '@testing-library/react';
import { useToastStore } from '../../stores/toastStore';
import type { ReviewGroup } from '../../services/reviewMissingData';
import type { AmountSuggestion } from '../../services/subAmountSuggestCalc';
import { useMissing } from './useMissing';

const mocks = vi.hoisted(() => ({ relink: vi.fn(), fetchAutoChargeIds: vi.fn() }));
vi.mock('./missingHooks', () => ({
  useMissingGroups: () => ({ data: [] }), useAmountSuggestions: () => ({ data: [] }),
  usePatchLink: () => ({ mutateAsync: vi.fn() }), useSaveUsdRate: () => ({ mutateAsync: vi.fn() }),
  useRelink: () => ({ mutateAsync: mocks.relink, isPending: false }),
}));
vi.mock('../reference/hooks', () => ({ useMerchants: () => ({ data: [{ id: 'm-bill', display_name: 'Acme Billing' }] }) }));
vi.mock('../../services/reviewFixData', () => ({ fetchAutoChargeIds: mocks.fetchAutoChargeIds }));

const row = { id: 'm-bill', merchant_id: 'm-bill', currency: 'EGP', amount: 50, cycle: 'Monthly', next_renewal: null, link: null, differs: false, shared: false };
const groupD = { case: 'D', items: [{ row }] } as unknown as ReviewGroup;
const walk = { group: groupD, k: 0 };
const suggestion = {
  link: { id: 1, name: 'Alpha', amount: 120, currency: 'EGP', merchant_id: 'm-bill' }, txIds: ['tx-a', 'tx-b'], count: 2, first: '2026-01-03T10:00:00Z', last: '2026-02-03T10:00:00Z',
} as unknown as AmountSuggestion;
const toast = () => useToastStore.getState().current?.text;

beforeEach(() => {
  useToastStore.getState().hide();
  mocks.relink.mockReset().mockResolvedValue(2);
  mocks.fetchAutoChargeIds.mockReset().mockResolvedValue(['tx-1', 'tx-2']);
});

describe('Review D: Yes, then pick an existing app', () => {
  const sayYes = async () => {
    const hook = renderHook(() => useMissing());
    await act(() => hook.result.current.save(walk, ''));
    return hook;
  };

  test('Yes reads the merchant charge ids', async () => {
    // Arrange / Act
    await sayYes();
    // Assert
    expect(mocks.fetchAutoChargeIds).toHaveBeenCalledWith('m-bill');
  });

  test('Yes opens the link dialog on the detected row', async () => {
    // Arrange / Act
    const { result } = await sayYes();
    // Assert
    expect(result.current.dialogs.current).toEqual({ kind: 'link', rowId: 'm-bill' });
  });

  test('picking an app relinks those charge ids to the picked link', async () => {
    // Arrange
    const { result } = await sayYes();
    // Act
    await act(async () => result.current.pick?.onPick?.(9, 'Beta'));
    // Assert
    expect(mocks.relink).toHaveBeenCalledWith({ ids: ['tx-1', 'tx-2'], linkId: 9 });
  });

  test('picking shows the confirm toast with the app name', async () => {
    // Arrange
    const { result } = await sayYes();
    // Act
    await act(async () => result.current.pick?.onPick?.(9, 'Beta'));
    // Assert
    expect(toast()).toBe('Linked 2 charges to Beta.');
  });

  test('picking closes the dialog', async () => {
    // Arrange
    const { result } = await sayYes();
    // Act
    await act(async () => result.current.pick?.onPick?.(9, 'Beta'));
    // Assert
    expect(result.current.dialogs.current).toBeNull();
  });

  test('picking does not exclude any app', async () => {
    // Arrange / Act
    const { result } = await sayYes();
    // Assert
    expect(result.current.pick?.excludeLinkId).toBeUndefined();
  });

  test('a failed relink shows the failure toast', async () => {
    // Arrange
    const { result } = await sayYes();
    mocks.relink.mockRejectedValue(new Error('x'));
    // Act
    await act(async () => result.current.pick?.onPick?.(9, 'Beta'));
    // Assert
    expect(toast()).toBe('Couldn’t save. Try again.');
  });

  test('a relink that changed nothing says so', async () => {
    // Arrange
    const { result } = await sayYes();
    mocks.relink.mockResolvedValue(0);
    // Act
    await act(async () => result.current.pick?.onPick?.(9, 'Beta'));
    // Assert
    expect(toast()).toBe('Nothing was linked: those charges were already changed.');
  });

  test('"+ New subscription" (created) still relinks the same ids with the toast "Created"', async () => {
    // Arrange
    const { result } = await sayYes();
    // Act
    await act(async () => result.current.created(11, 'Gamma'));
    // Assert
    expect(toast()).toBe('Created Gamma and linked 2 charges.');
  });

  test('"+ New subscription" relinks the ids to the new link', async () => {
    // Arrange
    const { result } = await sayYes();
    // Act
    await act(async () => result.current.created(11, 'Gamma'));
    // Assert
    expect(mocks.relink).toHaveBeenCalledWith({ ids: ['tx-1', 'tx-2'], linkId: 11 });
  });

  test('closing the dialog without a pick drops the takeover', async () => {
    // Arrange
    const { result } = await sayYes();
    // Act
    act(() => result.current.closeLink());
    // Assert
    expect(result.current.pick).toBeUndefined();
  });

  test('with no charge ids the pick button is disabled', async () => {
    // Arrange
    mocks.fetchAutoChargeIds.mockResolvedValue([]);
    // Act
    const { result } = await sayYes();
    // Assert
    expect(result.current.pick?.pickText?.disabled).toBe(true);
  });

  test('no pick props before Yes', () => {
    // Arrange / Act
    const { result } = renderHook(() => useMissing());
    // Assert
    expect(result.current.pick).toBeUndefined();
  });
});

describe('Review H: Not this, then pick an existing app', () => {
  const startNew = async () => {
    const hook = renderHook(() => useMissing());
    await act(() => hook.result.current.answerNotThis(suggestion, 'new'));
    return hook;
  };

  test('"new" opens the link dialog from the suggestion merchant', async () => {
    // Arrange / Act
    const { result } = await startNew();
    // Assert
    expect(result.current.dialogs.current).toEqual({ kind: 'link', rowId: null, fromTxn: { merchantId: 'm-bill', currency: 'EGP', amount: 120 } });
  });

  test('the suggested app is excluded from the picker', async () => {
    // Arrange / Act
    const { result } = await startNew();
    // Assert
    expect(result.current.pick?.excludeLinkId).toBe(1);
  });

  test('picking relinks the suggestion charges to the picked link', async () => {
    // Arrange
    const { result } = await startNew();
    // Act
    await act(async () => result.current.pick?.onPick?.(2, 'Beta'));
    // Assert
    expect(mocks.relink).toHaveBeenCalledWith({ ids: ['tx-a', 'tx-b'], linkId: 2 });
  });

  test('picking shows the confirm toast with the picked app', async () => {
    // Arrange
    const { result } = await startNew();
    // Act
    await act(async () => result.current.pick?.onPick?.(2, 'Beta'));
    // Assert
    expect(toast()).toBe('Linked 2 charges to Beta.');
  });

  test('picking does not read charge ids for D', async () => {
    // Arrange
    const { result } = await startNew();
    // Act
    await act(async () => result.current.pick?.onPick?.(2, 'Beta'));
    // Assert
    expect(mocks.fetchAutoChargeIds).not.toHaveBeenCalled();
  });

  test('"+ New subscription" (created) keeps the "Created" toast', async () => {
    // Arrange
    const { result } = await startNew();
    // Act
    await act(async () => result.current.created(12, 'Gamma'));
    // Assert
    expect(toast()).toBe('Created Gamma and linked 2 charges.');
  });

  test('"Just a normal transaction" unlinks without opening a dialog', async () => {
    // Arrange
    const { result } = renderHook(() => useMissing());
    // Act
    await act(() => result.current.answerNotThis(suggestion, 'norm'));
    // Assert
    expect(result.current.dialogs.current).toBeNull();
  });

  test('"Just a normal transaction" relinks to null', async () => {
    // Arrange
    const { result } = renderHook(() => useMissing());
    // Act
    await act(() => result.current.answerNotThis(suggestion, 'norm'));
    // Assert
    expect(mocks.relink).toHaveBeenCalledWith({ ids: ['tx-a', 'tx-b'], linkId: null });
  });
});
