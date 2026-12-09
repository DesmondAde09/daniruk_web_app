import { act, render, screen, waitFor } from '@testing-library/react';
import { useAsync } from '@/hooks/useAsync';

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => { resolve = done; });
  return { promise, resolve };
}

function Resource({ id, requests }: { id: string; requests: Record<string, ReturnType<typeof deferred<string>>> }) {
  const { data, loading } = useAsync(() => requests[id].promise, id);
  return <p>{loading ? 'Loading' : data}</p>;
}

describe('async resource boundary', () => {
  it('invalidates an obsolete resource when the route key changes', async () => {
    const requests = { a: deferred<string>(), b: deferred<string>() };
    const { rerender } = render(<Resource id="a" requests={requests} />);
    await waitFor(() => expect(screen.getByText('Loading')).toBeInTheDocument());

    rerender(<Resource id="b" requests={requests} />);
    await act(async () => { requests.b.resolve('Resource B'); await requests.b.promise; });
    expect(await screen.findByText('Resource B')).toBeInTheDocument();

    await act(async () => { requests.a.resolve('Resource A'); await requests.a.promise; });
    expect(screen.getByText('Resource B')).toBeInTheDocument();
    expect(screen.queryByText('Resource A')).not.toBeInTheDocument();
  });
});
