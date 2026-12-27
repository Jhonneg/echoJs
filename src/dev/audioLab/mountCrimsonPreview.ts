import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import type { MusicFeatureReader } from '../../audio/musicFeatures'
import CrimsonPreview from './CrimsonPreview'
export function mountCrimsonPreview(container: HTMLElement, reader: MusicFeatureReader) {
  const root = createRoot(container)
  root.render(createElement(CrimsonPreview, { reader }))
  return () => root.unmount()
}
