import * as THREE from 'three'

export default class AnimationController {
  constructor(mixer, clipsMap, { crossFade = 0.12, gap = 0.06, logger = console } = {}) {
    this.mixer = mixer
    this.clips = clipsMap
    this.crossFade = crossFade
    this.gap = gap
    this.queue = []
    this.currentAction = null
    this.busy = false
    this.logger = logger
    this.actions = {}
  }

  preload() {
    for (const [name, clip] of Object.entries(this.clips)) {
      this.actions[name] = this.mixer.clipAction(clip)
      this.actions[name].clampWhenFinished = true
      this.actions[name].setLoop(THREE.LoopOnce, 0)
      this.actions[name].enabled = true
    }
  }

  enqueueText(text, { isGloss = false } = {}) {
    const tokens = isGloss ? this._tokenizeGloss(text) : this._glossifyAndTokenize(text)
    const sequence = this._tokensToClipNames(tokens)
    if (!sequence.length) return
    this.queue.push(...sequence)
    if (!this.busy) this._playNext()
  }

  _tokenizeGloss(gloss) {
    return gloss.trim().split(/\s+/)
  }

  _glossifyAndTokenize(raw) {
    let s = (raw || '').toUpperCase()
    s = s.replace(/\b(\d+)\b/g, (m) => m.split('').join(' '))
    s = s.replace(/IS ARRIVING|ARRIVING/gi, 'ARRIVE')
    s = s.replace(/DELAYED|DELAY/gi, 'DELAY')
    return this._tokenizeGloss(s)
  }

  _tokensToClipNames(tokens) {
    const seq = []
    for (let t of tokens) {
      if (/^\d$/.test(t)) {
        const key = `DIGIT_${t}`
        if (this.actions[key]) seq.push(key)
        else this.logger.warn('Missing digit clip', key)
      } else {
        const direct = t
        if (this.actions[direct]) seq.push(direct)
        else {
          if (/^[A-Z]$/.test(t) && this.actions[`LETTER_${t}`]) seq.push(`LETTER_${t}`)
          else this.logger.warn('Missing clip for token', t)
        }
      }
    }
    return seq
  }

  _playNext() {
    if (!this.queue.length) {
      this.busy = false
      return
    }
    this.busy = true
    const clipName = this.queue.shift()
    const action = this.actions[clipName]
    if (!action) {
      this.logger.warn('No action for', clipName)
      setTimeout(() => this._playNext(), this.gap * 1000)
      return
    }
    const prev = this.currentAction
    action.reset()
    action.play()
    this.currentAction = action
    const clipDuration = action.getClip().duration
    setTimeout(() => this._onFinished(action), (clipDuration + this.gap) * 1000)
    if (prev && prev !== action) {
      try { prev.crossFadeTo(action, this.crossFade, false) } catch (e) {}
    }
  }

  _onFinished(action) {
    try { action.stop() } catch (e) {}
    if (this.queue.length) this._playNext()
    else { this.busy = false; this.currentAction = null }
  }

  playTemplate(sequence) {
    this.queue = sequence.concat(this.queue)
    if (!this.busy) this._playNext()
  }

  dispose() {
    for (const a of Object.values(this.actions || {})) {
      try { a.stop() } catch (e) {}
    }
    this.queue = []
    this.busy = false
  }
}
