// Scenes that step in when the person who should bring the news is dead.
import { has } from '../words.js'
import ghent from './20-ghent.js'
const tournai = ghent.find(e => e.id === 'tournai')
export default [
  { ...tournai, id: 'tournai2', who: 'steward', must: s => s.ghent.revolt && s.ghent.strength <= 22 && !has(s, 'ackerman'),
    t: () => 'Ghent is tired, my lord. The guilds will open the gates, and they have sent me the terms because they have run out of captains. They ask for a pardon for every man, and their old rights in writing. Give them that, and they will kneel. Give them less, and they will kneel until you turn your back.' }
]
