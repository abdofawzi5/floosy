import { fireEvent, screen } from '@testing-library/react';
import { AppDialog } from './AppDialog';
import { ConfirmDialog } from './ConfirmDialog';
import { renderThemed } from './a.test-utils';

const base = { title: 'Edit rule', closeLabel: 'Close dialog', cancelLabel: 'Cancel' };
const noop = () => undefined;
const dlg = (over: Partial<Parameters<typeof AppDialog>[0]> = {}) => (
  <AppDialog open {...base} onClose={noop} primary={{ label: 'Save', onClick: noop }} {...over}>Body text</AppDialog>
);

describe('AppDialog', () => {
  it('shows nothing when closed', () => {
    // Arrange
    renderThemed(dlg({ open: false }));
    // Act
    const found = screen.queryByRole('dialog');
    // Assert
    expect(found).toBeNull();
  });

  it('names the dialog by its title', async () => {
    // Arrange
    renderThemed(dlg());
    // Act
    const found = await screen.findByRole('dialog', { name: 'Edit rule' });
    // Assert
    expect(found).toBeInTheDocument();
  });

  it('renders the body children', async () => {
    // Arrange
    renderThemed(dlg());
    // Act
    const body = await screen.findByText('Body text');
    // Assert
    expect(body).toBeInTheDocument();
  });

  it('fires the primary action', async () => {
    // Arrange
    const onClick = vi.fn();
    renderThemed(dlg({ primary: { label: 'Save', onClick } }));
    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Save' }));
    // Assert
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('disables the primary action when told to', async () => {
    // Arrange
    renderThemed(dlg({ primary: { label: 'Save', onClick: noop, disabled: true } }));
    // Act
    const button = await screen.findByRole('button', { name: 'Save' });
    // Assert
    expect(button).toBeDisabled();
  });

  it('Cancel calls onClose', async () => {
    // Arrange
    const onClose = vi.fn();
    renderThemed(dlg({ onClose }));
    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }));
    // Assert
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('the close icon (named by prop) calls onClose', async () => {
    // Arrange
    const onClose = vi.fn();
    renderThemed(dlg({ onClose }));
    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Close dialog' }));
    // Assert
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('Escape calls onClose', async () => {
    // Arrange
    const onClose = vi.fn();
    renderThemed(dlg({ onClose }));
    const dialog = await screen.findByRole('dialog');
    // Act
    fireEvent.keyDown(dialog, { key: 'Escape' });
    // Assert
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows the lead action and fires it', async () => {
    // Arrange
    const onClick = vi.fn();
    renderThemed(dlg({ lead: { label: 'Delete', onClick } }));
    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    // Assert
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('has no lead button when lead is not given', async () => {
    // Arrange
    renderThemed(dlg());
    await screen.findByRole('dialog');
    // Act
    const found = screen.queryByRole('button', { name: 'Delete' });
    // Assert
    expect(found).toBeNull();
  });

  it('opens only one dialog at a time', async () => {
    // Arrange
    renderThemed(<>{dlg({ title: 'First' })}{dlg({ title: 'Second' })}</>);
    // Act
    await screen.findByRole('dialog', { name: 'First' });
    // Assert
    expect(screen.queryByRole('dialog', { name: 'Second' })).toBeNull();
  });

  it('renders in RTL with Arabic labels', async () => {
    // Arrange
    renderThemed(dlg({ title: 'تعديل القاعدة', closeLabel: 'إغلاق' }), 'rtl');
    // Act
    const close = await screen.findByRole('button', { name: 'إغلاق' });
    // Assert
    expect(close).toBeInTheDocument();
  });
});

describe('ConfirmDialog', () => {
  const props = { title: 'Delete rule?', body: 'This cannot be undone.', confirmLabel: 'Delete rule', cancelLabel: 'Keep rule', closeLabel: 'Close' };
  const ui = (over: Partial<Parameters<typeof ConfirmDialog>[0]> = {}) => (
    <ConfirmDialog open {...props} onConfirm={noop} onCancel={noop} {...over} />
  );

  it('shows the body text', async () => {
    // Arrange
    renderThemed(ui());
    // Act
    const body = await screen.findByText('This cannot be undone.');
    // Assert
    expect(body).toBeInTheDocument();
  });

  it('confirm button carries the caller label and fires onConfirm', async () => {
    // Arrange
    const onConfirm = vi.fn();
    renderThemed(ui({ onConfirm }));
    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Delete rule' }));
    // Assert
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('the back-out button carries the caller label and fires onCancel', async () => {
    // Arrange
    const onCancel = vi.fn();
    renderThemed(ui({ onCancel }));
    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Keep rule' }));
    // Assert
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('Escape fires onCancel', async () => {
    // Arrange
    const onCancel = vi.fn();
    renderThemed(ui({ onCancel }));
    const dialog = await screen.findByRole('dialog');
    // Act
    fireEvent.keyDown(dialog, { key: 'Escape' });
    // Assert
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('busy disables the confirm button', async () => {
    // Arrange
    renderThemed(ui({ busy: true }));
    // Act
    const button = await screen.findByRole('button', { name: 'Delete rule' });
    // Assert
    expect(button).toBeDisabled();
  });

  it('renders the detail node under the body', async () => {
    // Arrange
    renderThemed(ui({ detail: <p>Amount 10</p> }));
    // Act
    const detail = await screen.findByText('Amount 10');
    // Assert
    expect(detail).toBeInTheDocument();
  });
});
