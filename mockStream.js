const templates = [
  'Train 123 arriving platform 5',
  'Train 456 delayed by 15 minutes platform 2',
  'Coaches 1 to 8 stop at platform 4',
  'Attention please: platform change for train 789 to platform 3',
  'Safety announcement: do not cross the tracks'
]

let intervals = {}

export function startMockStream(onMessage, intervalMs = 15000){
  const id = Math.random().toString(36).slice(2,9)
  intervals[id] = setInterval(()=>{
    const msg = templates[Math.floor(Math.random()*templates.length)]
    if(onMessage) onMessage(msg)
  }, intervalMs)
  // send first immediately
  setTimeout(()=> onMessage(templates[Math.floor(Math.random()*templates.length)]), 50)
  return id
}

export function stopMockStream(id){
  if(intervals[id]){ clearInterval(intervals[id]); delete intervals[id] }
}
