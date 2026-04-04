import * as THREE from 'https://unpkg.com/three@0.155.0/build/three.module.js'

export default class AnimationController {
  constructor(mixer, clipsMap, { crossFade = 0.12, gap = 0.06, logger = console } = {}) {
    this.mixer = mixer
    this.clips = clipsMap // name -> AnimationClip
    this.crossFade = crossFade
    this.gap = gap
    this.actions = {}
    this.queue = []
    this.currentAction = null
    this.busy = false
    this.logger = logger
  }

  preload() {
    for (const [name, clip] of Object.entries(this.clips)) {
      this.actions[name.toUpperCase()] = this.mixer.clipAction(clip)
      this.actions[name.toUpperCase()].clampWhenFinished = true
      this.actions[name.toUpperCase()].setLoop(THREE.LoopOnce, 0)
    }
  }

  enqueueText(text, { isGloss = false } = {}) {
    const tokens = isGloss ? this._tokenizeGloss(text) : this._glossifyAndTokenize(text)
    const seq = this._tokensToClipNames(tokens)
    if (!seq.length) return
    this.queue.push(...seq)
    if (!this.busy) this._playNext()
  }

  _tokenizeGloss(gloss) { return gloss.trim().split(/\s+/) }

  _glossifyAndTokenize(raw) {
    let s = (raw||'').toUpperCase()
    s = s.replace(/\b(\d+)\b/g, (m) => m.split('').join(' '))
    s = s.replace(/IS ARRIVING|ARRIVING/gi, 'ARRIVE')
    s = s.replace(/DELAYED|DELAY/gi, 'DELAY')
    return this._tokenizeGloss(s)
  }

  _tokensToClipNames(tokens) {
    const seq = []
    for (const t of tokens) {
      if (/^\d$/.test(t)) {
        const k = `DIGIT_${t}`
        if (this.actions[k]) seq.push(k)
        else this.logger.warn('Missing', k)
      } else {
        const key = t.toUpperCase()
        if (this.actions[key]) seq.push(key)
        else if (/^[A-Z]$/.test(t) && this.actions[`LETTER_${t}`]) seq.push(`LETTER_${t}`)
        else this.logger.warn('Missing clip for', t)
      }
    }
    return seq
  }

  _playNext() {
    if (!this.queue.length) { this.busy = false; return }
    this.busy = true
    const name = this.queue.shift()
    const action = this.actions[name]
    if (!action) { setTimeout(()=>this._playNext(), this.gap*1000); return }
    const prev = this.currentAction
    action.reset(); action.play()
    this.currentAction = action
    if (prev && prev !== action) {
      try { prev.crossFadeTo(action, this.crossFade, false) } catch(e){}
    }
    const dur = action.getClip().duration
    setTimeout(()=>this._onFinished(action), (dur + this.gap)*1000)
  }

  _onFinished(action) {
    try{ action.stop() }catch(e){}
    if (this.queue.length) this._playNext()
    else { this.busy = false; this.currentAction = null }
  }

  playTemplate(sequence){ this.queue = sequence.concat(this.queue); if(!this.busy) this._playNext() }

  dispose(){ for(const a of Object.values(this.actions||{})){ try{a.stop()}catch(e){} } this.queue=[]; this.busy=false }
}
