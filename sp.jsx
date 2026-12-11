import { supabase } from './supabaseClient' // өөрийн файлын зам

export default function Login() {
  const signIn = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (error) alert(error.message)
  }

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#eef2f1' }}>
      <div style={{ background: '#fff', padding: 32, borderRadius: 16, width: '90%', maxWidth: 420 }}>
        <p style={{ color: '#35736e', fontWeight: 700 }}>БАГШИЙН ПОРТАЛ</p>
        <h1>Утасны хайрцаг</h1>
        <button
          onClick={signIn}
          style={{ width: '100%', padding: 14, border: 0, borderRadius: 10,
                   background: '#35736e', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
        >
          Gmail-ээр нэвтрэх
        </button>
      </div>
    </div>
  )
}