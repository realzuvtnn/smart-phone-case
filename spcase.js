import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
})

const { data: { session } } = await supabase.auth.getSession()

if (session) {
  window.location.href = '/dashboard'  // өөрийн үндсэн хуудасны зам
}
const { data: userId, error } = await supabase.rpc('enter_by_name', { p_name: 'Бат багш' });