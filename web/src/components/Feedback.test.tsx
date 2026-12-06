import { act, fireEvent, screen } from '@testing-library/react';
import { Toast } from './Toast';
import { Notice } from './Notice';
import { StateEmpty } from './StateEmpty';
import { StateError } from './StateError';
import { StateLoading } from './StateLoading';
import { useToastStore } from '../stores/toastStore';
import { renderThemed } from './a.test-utils';

afterEach(() => act(() => useToastStore.getState().hide()));

describe('Toast', () => {
  it('keeps an empty live region mounted before any toast', () => {
    // Arrange
    renderThemed(<Toast />);
    // Act
    const found = screen.getByRole('status');
    // Assert
    expect(found).toBeEmptyDOMElement();
  });

  it('shows the text with role=status', async () => {
    // Arrange
    renderThemed(<Toast />);
    // Act
    act(() => useToastStore.getState().show('Saved'));
    // Assert
    expect(await screen.findByRole('status')).toHaveTextContent('Saved');
  });

  it('a new toast replaces the old one', async () => {
    // Arrange
    renderThemed(<Toast />);
    act(() => useToastStore.getState().show('First'));
    await screen.findByRole('status');
    // Act
    act(() => useToastStore.getState().show('Second'));
    // Assert
    expect(await screen.findByRole('status')).toHaveTextContent('Second');
  });

  it('action button runs its callback', async () => {
    // Arrange
    const onClick = vi.fn();
    renderThemed(<Toast />);
    act(() => useToastStore.getState().show('Deleted', { label: 'Undo', onClick }));
    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    // Assert
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('action button clears the toast from the store', async () => {
    // Arrange
    renderThemed(<Toast />);
    act(() => useToastStore.getState().show('Deleted', { label: 'Undo', onClick: () => undefined }));
    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    // Assert
    expect(useToastStore.getState().current).toBeNull();
  });

  it('has no action button without an action', async () => {
    // Arrange
    renderThemed(<Toast />);
    act(() => useToastStore.getState().show('Plain'));
    await screen.findByRole('status');
    // Act
    const button = screen.queryByRole('button');
    // Assert
    expect(button).toBeNull();
  });
});

describe('Notice', () => {
  it('info is a polite status', () => {
    // Arrange / Act
    renderThemed(<Notice body="Heads up" />);
    // Assert
    expect(screen.getByRole('status')).toHaveTextContent('Heads up');
  });

  it('warn is a polite status', () => {
    // Arrange / Act
    renderThemed(<Notice kind="warn" body="Careful" />);
    // Assert
    expect(screen.getByRole('status')).toHaveTextContent('Careful');
  });

  it('err is announced at once (role=alert)', () => {
    // Arrange / Act
    renderThemed(<Notice kind="err" body="Broke" />);
    // Assert
    expect(screen.getByRole('alert')).toHaveTextContent('Broke');
  });

  it('shows the title when given', () => {
    // Arrange / Act
    renderThemed(<Notice title="Title here" body="Body" />);
    // Assert
    expect(screen.getByText('Title here')).toBeInTheDocument();
  });

  it('renders the actions', () => {
    // Arrange / Act
    renderThemed(<Notice body="Body" actions={<button>Go</button>} />);
    // Assert
    expect(screen.getByRole('button', { name: 'Go' })).toBeInTheDocument();
  });

  it('renders in RTL', () => {
    // Arrange / Act
    renderThemed(<Notice body="نص" />, 'rtl');
    // Assert
    expect(screen.getByRole('status')).toHaveTextContent('نص');
  });
});

describe('StateEmpty', () => {
  it('shows title as an h2', () => {
    // Arrange / Act
    renderThemed(<StateEmpty title="Nothing yet" />);
    // Assert
    expect(screen.getByRole('heading', { level: 2, name: 'Nothing yet' })).toBeInTheDocument();
  });

  it('shows the body', () => {
    // Arrange / Act
    renderThemed(<StateEmpty title="T" body="Add one to start" />);
    // Assert
    expect(screen.getByText('Add one to start')).toBeInTheDocument();
  });

  it('shows the action', () => {
    // Arrange / Act
    renderThemed(<StateEmpty title="T" action={<button>Add</button>} />);
    // Assert
    expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument();
  });

  it('shows the icon node', () => {
    // Arrange / Act
    renderThemed(<StateEmpty title="T" icon={<span data-testid="ic" />} />);
    // Assert
    expect(screen.getByTestId('ic')).toBeInTheDocument();
  });
});

describe('StateError', () => {
  it('shows title and body in an alert', () => {
    // Arrange / Act
    renderThemed(<StateError title="Oops" body="Could not load" retryLabel="Retry" onRetry={() => undefined} />);
    // Assert
    expect(screen.getByRole('alert')).toHaveTextContent('Could not load');
  });

  it('retry button calls onRetry', () => {
    // Arrange
    const onRetry = vi.fn();
    renderThemed(<StateError title="Oops" body="b" retryLabel="Try again" onRetry={onRetry} />);
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    // Assert
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('stale adds spacing so the last data can sit below', () => {
    // Arrange / Act
    const { container } = renderThemed(<StateError title="Oops" body="b" retryLabel="Retry" onRetry={() => undefined} stale />);
    // Assert
    expect(container.querySelector('.mb-3')).not.toBeNull();
  });

  it('not stale has no extra spacing', () => {
    // Arrange / Act
    const { container } = renderThemed(<StateError title="Oops" body="b" retryLabel="Retry" onRetry={() => undefined} />);
    // Assert
    expect(container.querySelector('.mb-3')).toBeNull();
  });
});

describe('StateLoading', () => {
  it('is a status named by the label', () => {
    // Arrange / Act
    renderThemed(<StateLoading label="Loading" />);
    // Assert
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
  });

  it('rows shape draws 3 skeletons by default', () => {
    // Arrange / Act
    renderThemed(<StateLoading label="Loading" />);
    // Assert
    expect(screen.getByRole('status').children).toHaveLength(3);
  });

  it('rows prop sets the count', () => {
    // Arrange / Act
    renderThemed(<StateLoading label="Loading" rows={5} />);
    // Assert
    expect(screen.getByRole('status').children).toHaveLength(5);
  });

  it('cards shape draws 2 skeletons', () => {
    // Arrange / Act
    renderThemed(<StateLoading label="Loading" shape="cards" rows={9} />);
    // Assert
    expect(screen.getByRole('status').children).toHaveLength(2);
  });
});
