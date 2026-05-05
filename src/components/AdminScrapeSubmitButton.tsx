'use client';

import { useFormStatus } from 'react-dom';

export function AdminScrapeSubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type='submit'
      disabled={pending}
      className='rounded-md bg-brand-600 px-4 py-2 text-sm font-medium hover:bg-brand-500 disabled:cursor-not-allowed disabled:opacity-50'
    >
      {pending ? 'Raspando...' : 'Raspar peliculas'}
    </button>
  );
}
