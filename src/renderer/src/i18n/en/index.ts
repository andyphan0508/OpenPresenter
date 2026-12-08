import { en as common } from './common'
import { en as layout } from './layout'
import { en as show } from './show'
import { en as library } from './library'
import { en as live } from './live'
import { en as media } from './media'
import { en as settings } from './settings'
import { en as store } from './store'
import { en as importing } from './importing'
import { en as stream } from './stream'
import { en as updates } from './updates'

// One fragment per area so parallel work never edits the same file.
export const EN: Record<string, string> = { ...common, ...layout, ...show, ...library, ...live, ...media, ...settings, ...store, ...importing, ...stream, ...updates }
