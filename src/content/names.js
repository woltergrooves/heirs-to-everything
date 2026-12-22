// Names for children who are born during a run, in order. A real child has an id: it gets the file with that id in content/people.
export const CHILDREN = {
  philip: { m: [['anthony', 'Anthony'], ['philipn', 'Philip of Nevers'], ['', 'Louis'], ['', 'Charles']], f: [['mary', 'Mary'], ['', 'Joan'], ['', 'Agnes']] },
  john: { m: [['grandson', 'Philip the Younger'], ['', 'Louis'], ['', 'Guy'], ['', 'Charles']], f: [['', 'Margaret'], ['', 'Catherine'], ['', 'Mary'], ['', 'Isabelle'], ['', 'Joan'], ['', 'Anne'], ['', 'Agnes']] }
}
export const NAMES = {
  m: ['Charles', 'Louis', 'Robert', 'Eudes', 'Hugh', 'Guy', 'William', 'Peter', 'Simon', 'Baldwin', 'Henry', 'Raoul', 'Thomas', 'Matthew', 'Otto', 'Roland', 'Stephen', 'Giles'],
  f: ['Isabelle', 'Joan', 'Agnes', 'Anne', 'Blanche', 'Yolande', 'Beatrice', 'Alix', 'Marie', 'Jacqueline', 'Philippa', 'Mahaut', 'Eleanor', 'Clemence', 'Adelaide', 'Cecile', 'Louise', 'Helen']
}
// Whom a real person married, and when. John and Margaret marry in the scene "cambrai". Everyone else marries into one of the invented houses below.
export const MATCHES = { catherine: ['leopold', 1393], mary: ['amadeus', 1401], anthony: ['saintpol', 1402], philipn: ['coucy', 1409], grandson: ['michelle', 1409] }
export const HOUSES = ['Aubrecourt', 'Montferrin', 'Hautmarais', 'Vaucelin', 'Grandpreau', 'Oisemare', 'Clervaune', 'Beaurenard', 'Tournefeu', 'Malaunoy', 'Sainterre', 'Roncevelle']
