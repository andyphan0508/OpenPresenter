import { createContext, useContext } from 'react'

// The document the current React subtree is drawn into. Defaults to the main window; the settings window
// provides its own so portals, outside-click and key listeners target the right window.
export const OwnerDocumentContext = createContext<Document>(document)

export const useOwnerDocument = (): Document => useContext(OwnerDocumentContext)
export const useOwnerWindow = (): Window => useOwnerDocument().defaultView ?? window
