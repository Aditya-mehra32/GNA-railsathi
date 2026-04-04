import React, { useState } from 'react'

export default function StationDisplay({ onPlay }) {
  const [text, setText] = useState('Train 123 arriving platform 5')

  return (
    <div className="station-display" role="region" aria-label="Station display">
      <header className="header">
        <h1>Station Display — ISL Avatar</h1>
      </header>

      <div className="controls">
        <label htmlFor="announce">Announcement</label>
        <input
          id="announce"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button onClick={() => onPlay && onPlay(text)}>Play</button>
      </div>

      <div className="caption" aria-live="polite">{text}</div>
    </div>
  )
}
