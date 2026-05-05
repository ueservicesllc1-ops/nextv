'use client';

import { useFormStatus } from 'react-dom';

export function AdminManualImportSubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type='submit'
      disabled={pending}
      className='rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50'
    >
      {pending ? 'Importando...' : 'Importar y subir video'}
    </button>
  );
}
