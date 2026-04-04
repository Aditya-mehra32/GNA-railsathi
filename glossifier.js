export function glossify(text){
  if(!text) return ''
  let s = text.toString().trim().toUpperCase()
  // basic replacements / normalization
  s = s.replace(/\bIS ARRIVING\b/g, 'ARRIVE')
  s = s.replace(/\bARRIVING\b/g, 'ARRIVE')
  s = s.replace(/\bDELAYED\b|\bDELAY\b/g, 'DELAY')
  s = s.replace(/\bPLATFORM\b|\bPF\b/g, 'PLATFORM')
  s = s.replace(/\bCOACH\b/g, 'COACH')

  // numbers: expand numeric tokens into DIGIT_N tokens
  s = s.replace(/\b(\d+)\b/g, (m)=> m.split('').map(d=> `DIGIT_${d}`).join(' '))

  // collapse punctuation to spaces
  s = s.replace(/[^A-Z0-9_\s]/g, ' ')
  // reduce multiple spaces
  s = s.replace(/\s+/g, ' ').trim()
  return s
}
