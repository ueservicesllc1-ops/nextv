import { createProfileAction } from '@/app/profiles/actions';
import { avatars } from '@/lib/avatars';

export function CreateProfileForm() {
  return (
    <form action={createProfileAction} className='mx-auto mt-8 w-full max-w-xl space-y-6 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6'>
      <div>
        <label className='mb-2 block text-sm text-zinc-300'>Nombre del perfil</label>
        <input name='name' required maxLength={30} placeholder='Ej: Familiar' className='w-full' />
      </div>

      <div>
        <p className='mb-3 text-sm text-zinc-300'>Elige un avatar</p>
        <div className='grid grid-cols-3 gap-3 sm:grid-cols-6'>
          {avatars.map((avatar, idx) => (
            <label key={avatar} className='cursor-pointer'>
              <input type='radio' name='avatar' value={avatar} required className='peer sr-only' />
              <div className='overflow-hidden rounded-full border-2 border-zinc-700 transition peer-checked:border-red-500 peer-checked:ring-2 peer-checked:ring-red-500/40'>
                <img src={avatar} alt={`Avatar ${idx + 1}`} className='h-16 w-16 object-cover' />
              </div>
            </label>
          ))}
        </div>
      </div>

      <button className='rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500'>Guardar perfil</button>
    </form>
  );
}
