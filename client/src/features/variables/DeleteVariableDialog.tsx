import type { VariableOwner } from '../../api/variables';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import { useToast } from '../../components/Toaster';
import { useDeleteVariable } from '../../hooks/useVariables';
import type { Variable } from '../../types';

interface DeleteVariableDialogProps {
  owner: VariableOwner;
  variable: Variable;
  onClose: () => void;
}

export function DeleteVariableDialog({ owner, variable, onClose }: DeleteVariableDialogProps) {
  const remove = useDeleteVariable(owner);
  const toast = useToast();

  const confirm = () =>
    remove.mutate(variable, {
      onSuccess: () => {
        toast(`${variable.key} deleted`);
        onClose();
      },
    });

  return (
    <Modal title="Delete variable?" busy={remove.isPending} onClose={onClose}>
      <p className="modal__text">
        <strong className="mono">{variable.key}</strong> in scope{' '}
        <strong className="mono">{variable.environmentScope}</strong> will be removed from GitLab. Pipelines that use it
        may fail. This cannot be undone.
      </p>
      <footer className="modal__footer">
        {remove.error && (
          <p className="form-error" role="alert">
            {remove.error.message}
          </p>
        )}
        <Button onClick={onClose} disabled={remove.isPending}>
          Cancel
        </Button>
        <Button variant="danger" busy={remove.isPending} onClick={confirm}>
          Delete variable
        </Button>
      </footer>
    </Modal>
  );
}
