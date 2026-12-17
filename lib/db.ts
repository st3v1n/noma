import { createClient } from '@supabase/supabase-js'
import type { Database } from './db.types'

const supabaseUrl = 'https://iyplnxslvbjfekdiejzy.supabase.co'
const supabaseKey = 'sb_publishable_cKJLyna2_ziEa5t7NIkx3Q_ZAbwn6kZ'

export const supabase = createClient<Database>(supabaseUrl, supabaseKey)
