import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { Button, Modal, TextField } from '@/components/ui';

function DialogHarness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Open review</button>
      {open && (
        <Modal title="Review payment" onClose={() => setOpen(false)}>
          <Button onClick={() => setOpen(false)}>Confirm payment</Button>
        </Modal>
      )}
    </>
  );
}

describe('shared accessible controls', () => {
  it('reveals and conceals passwords without losing their value', async () => {
    const user = userEvent.setup();
    render(<TextField label="Password" type="password" defaultValue="correct-horse" />);
    const input = screen.getByLabelText('Password');
    expect(input).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(input).toHaveAttribute('type', 'text');
    expect(input).toHaveValue('correct-horse');
    await user.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(input).toHaveAttribute('type', 'password');
  });

  it('keeps focus inside dialogs, closes with Escape, and restores trigger focus', async () => {
    const user = userEvent.setup();
    render(<DialogHarness />);
    const trigger = screen.getByRole('button', { name: 'Open review' });
    await user.click(trigger);

    expect(screen.getByRole('dialog', { name: 'Review payment' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close dialog' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Confirm payment' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Close dialog' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('keeps focus in the dialog when submitting disables every control', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <Modal title="Review payment" onClose={() => undefined} closeDisabled={false}>
        <Button>Confirm payment</Button>
      </Modal>,
    );
    const dialog = screen.getByRole('dialog');
    await user.click(screen.getByRole('button', { name: 'Confirm payment' }));

    rerender(
      <Modal title="Review payment" onClose={() => undefined} closeDisabled>
        <Button disabled>Confirm payment</Button>
      </Modal>,
    );
    expect(dialog).toHaveFocus();

    rerender(
      <Modal title="Review payment" onClose={() => undefined} closeDisabled={false}>
        <Button>Confirm payment</Button>
      </Modal>,
    );
    expect(screen.getByRole('button', { name: 'Confirm payment' })).toHaveFocus();
  });
});
