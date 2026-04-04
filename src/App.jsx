import React, { useState } from 'react'
import StationDisplay from './components/StationDisplay'
import AvatarPanel from './components/AvatarPanel'

export default function App() {
  const [controller, setController] = useState(null)

  return (
    <div className="app-root">
      <StationDisplay
        onPlay={(text) => controller && controller.enqueueText(text)}
      />
      <AvatarPanel onReady={(ctrl) => setController(ctrl)} />
    </div>
  )
}
