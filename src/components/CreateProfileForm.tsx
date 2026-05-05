import { createProfileAction } from '@/app/profiles/actions';
import { avatars } from '@/lib/avatars';

export function CreateProfileForm() {
  return (
    <form
      action={createProfileAction}
      className='mx-auto mt-10 w-full max-w-2xl space-y-7 rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-6 backdrop-blur md:p-8'
    >
      <div>
        <label className='mb-2 block text-sm font-medium text-zinc-300'>Nombre del perfil</label>
        <input
          name='name'
          required
          maxLength={30}
          placeholder='Ej: Familiar'
          className='h-11 w-full rounded-lg border-zinc-700 bg-zinc-950/80 px-4 text-base'
        />
      </div>

      <div>
        <p className='mb-3 text-sm font-medium text-zinc-300'>Elige un avatar</p>
        <div className='grid grid-cols-3 gap-4 sm:grid-cols-6'>
          {avatars.map((avatar, idx) => (
            <label key={avatar} className='cursor-pointer'>
              <input type='radio' name='avatar' value={avatar} required className='peer sr-only' />
              <div className='overflow-hidden rounded-md border-2 border-zinc-700 transition duration-300 peer-checked:scale-105 peer-checked:border-red-500 peer-checked:ring-2 peer-checked:ring-red-500/30'>
                <img src={avatar} alt={`Avatar ${idx + 1}`} className='h-20 w-20 object-cover' />
              </div>
            </label>
          ))}
        </div>
      </div>

      <button className='rounded-md bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-500'>
        Guardar perfil
      </button>
    </form>
  );
}
