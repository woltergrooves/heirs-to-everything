// What the player can look up. `label` is shown in the game; documented and disputed facts carry a source.
const S = {
  tlc: ['The Low Countries, "To Boldly Go for Brabant"', 'https://www.the-low-countries.com/article/to-boldly-go-for-brabant/'],
  col: ['Columbia Encyclopedia, "Philip the Bold"', 'https://encyclopedia.com/people/history/french-history-biographies/philip-bold'],
  ht: ['History Today, on Philip the Bold', 'https://www.historytoday.com/node/51162'],
  eb: ['Encyclopaedia Britannica (1911), "John, duke of Burgundy"', 'https://www.studylight.org/encyclopedias/bri/j/john-of-burgundy.html'],
  kro: ['Flemish chronicle, DBNL', 'https://dbnl.org/tekst/_kro001kron02_01/_kro001kron02_01_0040.php'],
  whe: ['World History Encyclopedia, "Charles VI of France"', 'https://www.worldhistory.org/Charles_VI_of_France/'],
  bel: ['Flemish Heritage Inventory, Belfry and Halls', 'https://inventaris.onroerenderfgoed.be/erfgoedobjecten/29457'],
  mar: ['Flemish Heritage Inventory, Markt and Burg', 'https://inventaris.onroerenderfgoed.be/erfgoedobjecten/302911'],
  dec: ['Flemish heritage protection decree, 2016', 'https://besluiten.onroerenderfgoed.be/besluiten/5966/bestanden/16741'],
  ryc: ['Ryckaert, on the harbours of Bruges', 'https://www.vliz.be/imisdocs/publications/ocrd/239551.pdf'],
  fit: ['Fashion History Timeline, 1350–1399', 'https://fashionhistory.fitnyc.edu/1350-1399/'],
  wg: ['Wikipedia, "Revolt of Ghent (1379–1385)"', 'https://en.wikipedia.org/wiki/Revolt_of_Ghent_(1379%E2%80%931385)'],
  tm: ['Genealogy with chronicle extracts, "Margaret Dampierre" (weak)', 'https://www.twentytrees.co.uk/History/a1/Margaret-Dampierre-Duchess-Burgundy'],
  tt: ['Chronicle extracts on Agincourt', 'https://twentytrees.co.uk/History/o8/Battle-of-Agincourt'],
  cab: ['Encyclopedia.com, "Cabochiens"', 'https://encyclopedia.com/reference/encyclopedias-almanacs-transcripts-and-maps/cabochiens'],
  slu: ['Encyclopedia.com, "Claus Sluter"', 'https://encyclopedia.com/history/encyclopedias-almanacs-transcripts-and-maps/claus-sluter'],
  past: ['The Past, "1385 and all that"', 'https://www.the-past.com/feature/1385-and-all-that-the-failed-french-conquest-of-england/'],
  cli: ['Cliopatria and Natural Earth map data', 'https://github.com/Seshat-Global-History-Databank/cliopatria']
}
const D = 'documented', X = 'disputed', I = 'invented'
export const FACTS = {
  philip: { t: 'Philip the Bold', label: D, src: ['ht', 'col'], x: 'Duke of Burgundy since 1363, and the first of the Valois line there. The duchy itself was already centuries old. He held Flanders through his wife.' },
  nickname: { t: 'Why "the Bold"?', label: X, src: ['ht'], x: 'Tradition links the name to Poitiers in 1356, where he fought at fourteen. One modern account says he bore it by twenty-one. We found no document of the time to confirm that, so nobody here calls him that to his face.' },
  margaret: { t: 'Margaret of Male', label: D, src: ['ht', 'col', 'tlc'], x: 'Heiress of Flanders, Artois, the Free County, Nevers and Rethel. Most of what Philip gained in the north was hers by right.' },
  inheritance: { t: 'The inheritance of 1384', label: X, src: ['col', 'tm'], x: 'Louis of Male died at the start of 1384; one genealogy gives 30 January. Margaret and Philip took over his lands. The game opens in February, just after.' },
  revolt: { t: 'Ghent in revolt', label: D, src: ['kro', 'wg'], x: 'Ghent had been in open revolt since 1379 and had English support. It went on fighting after the death of Louis of Male.' },
  ackerman: { t: 'Frans Ackerman', label: X, src: ['kro', 'wg'], x: 'Captain of Ghent. A chronicle tells how he took Damme by night and slipped away at midnight. Sources differ on the year.' },
  tournai: { t: 'The Peace of Tournai', label: D, src: ['tlc', 'kro'], x: 'In 1385 Ghent accepted Philip as its lord. In return it kept its privileges and received a pardon. Two sources give two different days in December.' },
  cambrai: { t: 'The double wedding at Cambrai', label: D, src: ['tlc'], x: 'In 1385 two of Philip\'s children married two children of Albert of Bavaria, who governed Holland, Zeeland and Hainaut. The feast lasted a week.' },
  joanna: { t: 'Joanna of Brabant', label: D, src: ['tlc'], x: 'Duchess of Brabant, born in 1322 and a widow since 1383. Her sister had married Louis of Male, which made her the aunt of Margaret of Male. She had no child to follow her, so the succession was open. In 1390 she met Philip at Tournai to settle it.' },
  guelders: { t: 'William of Guelders', label: D, src: ['tlc'], x: 'He declared war on Brabant on 14 September 1386. Albert of Bavaria arbitrated within two weeks, but the fighting returned in the years after.' },
  limburg: { t: 'Limburg changes hands', label: D, src: ['tlc'], x: 'In 1396 Joanna gave Limburg to Philip for good.' },
  brabant: { t: 'How Brabant was won', label: D, src: ['tlc'], x: 'In 1404 Joanna passed her rights to her niece Margaret, who handed them to her second son, Anthony. He became duke of Brabant when Joanna died in 1406.' },
  madness: { t: 'The king\'s madness', label: D, src: ['whe', 'col'], x: 'In August 1392 Charles VI attacked his own knights near Le Mans. His illness returned for the rest of his life, and his uncles returned to power.' },
  uncles: { t: 'The uncles\' government', label: D, src: ['whe'], x: 'Charles VI became king as a boy. His uncles, Philip among them, ruled in his name until 1388.' },
  nicopolis: { t: 'Nicopolis', label: D, src: ['eb'], x: 'In September 1396 a crusading army was crushed by Sultan Bayezid. John of Nevers was captured and freed for a great ransom the next year.' },
  halle: { t: 'Death at Halle', label: D, src: ['tlc', 'ht'], x: 'Philip died in April 1404 at an inn in Halle. His body was taken to Dijon.' },
  john: { t: 'John of Nevers', label: D, src: ['eb'], x: 'Born in Dijon on 28 May 1371, Philip\'s eldest son. History calls him John the Fearless.' },
  anthony: { t: 'Anthony', label: D, src: ['tlc'], x: 'Philip and Margaret\'s second son. He became the first duke of Brabant from the house of Burgundy.' },
  orleans: { t: 'Louis of Orléans', label: D, src: ['whe', 'eb'], x: 'Brother of the king and rival of Burgundy. He was murdered in Paris on 23 November 1407, on the orders of John the Fearless.' },
  othee: { t: 'Othée', label: D, src: ['eb'], x: 'On 23 September 1408 John defeated the rebels of Liège. Older books call the battle Hasbain; it is now usually named after Othée.' },
  butchers: { t: 'The butchers of Paris', label: D, src: ['cab', 'eb'], x: 'In 1413 a faction from the butchers\' and skinners\' guilds, named after Simon Caboche, took over the government of Paris and forced through a reform ordinance. They were allies of John the Fearless, who left the city that August after the violence got out of hand.' },
  agincourt: { t: 'Agincourt', label: D, src: ['whe', 'eb', 'tt'], x: 'On 25 October 1415 an English army destroyed the French host, and John the Fearless was not there. His brother Anthony arrived late with few men, reportedly flying a pennon from a trumpet staff because his banners had not come, and was killed.' },
  fleet: { t: 'The fleet that never sailed', label: X, src: ['past'], x: 'Between 1385 and 1387 the French planned three invasions of England, and none succeeded. Ships gathered at Sluis. The painted mast is ours.' },
  sluter: { t: 'Claus Sluter', label: D, src: ['slu'], x: 'A carver from Haarlem who came to Dijon in 1385 at Philip\'s call and took over the workshop in 1389. He carved the prophets of the Well of Moses. Philip\'s tomb was finished by Claus de Werve in 1410.' },
  montereau: { t: 'The bridge at Montereau', label: X, src: ['whe', 'eb'], x: 'On 10 September 1419 John was killed on a bridge during talks with the dauphin. That he died there is certain. Who struck first, and whether it was planned, is not.' },
  belfry: { t: 'The Belfry in 1384', label: D, src: ['bel'], x: 'Two square brick tiers. The famous eight-sided top was only added in 1482–86, and the clock on the north side in 1449–50. The timber roof you see is our guess.' },
  halls: { t: 'The halls', label: D, src: ['bel'], x: 'Covered market and storehouse, with roof timbers from the late thirteenth century. New rules for the town were read out from the balcony on the belfry.' },
  waterhalle: { t: 'The Waterhalle', label: D, src: ['mar', 'dec', 'ryc'], x: 'A roofed harbour built over the canal on the east side of the square. Boats could unload inside it. It is gone, and no description of its front survives in the sources we read, so what you see is a reconstruction.' },
  chapel: { t: 'Saint Christopher\'s chapel', label: D, src: ['dec'], x: 'It stood on the north side, between the Markt and the Eiermarkt, and was pulled down in 1786. Its appearance here is a reconstruction.' },
  houses: { t: 'Timber and brick', label: D, src: ['dec'], x: 'Some houses on the square kept a timber front into the eighteenth century, while others were brick early on. Rows of stepped gables belong mostly to later times.' },
  cloth: { t: 'Clothes in 1384', label: D, src: ['fit'], x: 'Men wore a linen shirt and breeches under a wool tunic, shorter for work. Hoods were everywhere, and rich townsmen had begun to wear theirs as a hat.' },
  canal: { t: 'The Kraanrei', label: D, src: ['mar', 'ryc'], x: 'This canal ran under the Waterhalle and on to the town crane, which is why you will not find the crane on the Markt itself.' },
  coast: { t: 'The map', label: X, src: ['cli'], x: 'The relief is real. The coast is the modern one, except that the Zuiderzee is open water again. The coast of 1384 differed in many places, above all in Zeeland.' },
  market: { t: 'The stalls', label: I, src: [], x: 'We found no plan of the market in 1384. The stalls, their goods and the people behind them are our own.' },
  rival: { t: 'Your rival', label: I, src: [], x: 'This house never existed. It grows out of your choices, and it remembers them from one dynasty to the next.' },
  steward: { t: 'Your steward', label: I, src: [], x: 'Odet is invented. A duke\'s council was full of real men, but this one speaks for all of them.' },
  traits: { t: 'Characters', label: I, src: [], x: 'The sources say what these people did, rarely what they were like. Temperaments in the game are ours and change from run to run.' }
}
export const SOURCES = S
export const LABELS = { documented: 'Documented', disputed: 'Disputed', invented: 'Invented' }
// the real course of events, for the page that compares your story with history
export const HISTORY = [
  [1384, 'Philip and Margaret inherit Flanders.', 'inheritance'], [1385, 'Two of their children marry into the house of Bavaria at Cambrai.', 'cambrai'], [1385, 'Ghent makes peace at Tournai.', 'tournai'], [1386, 'Guelders declares war on Brabant.', 'guelders'], [1392, 'The king of France loses his reason.', 'madness'], [1396, 'John is captured at Nicopolis.', 'nicopolis'], [1404, 'Philip dies at Halle. John follows him.', 'halle'], [1406, 'Anthony becomes duke of Brabant.', 'brabant'], [1407, 'John has Louis of Orléans murdered.', 'orleans'], [1408, 'John defeats the rebels of Liège.', 'othee'], [1413, 'The butchers\' guild takes over Paris, and John leaves the city.', 'butchers'], [1415, 'France is beaten at Agincourt. Anthony dies there.', 'agincourt'], [1419, 'John is killed on the bridge at Montereau.', 'montereau']
]
