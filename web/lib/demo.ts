// The demo deal: fictional documents, checked by the real engine. Made by demo/build.mjs, never edited by hand.
import demoCase from "./demo-case.json"
import type { DealDocument } from "./documents"
import type { CheckResponse } from "./types"

export const DEMO = demoCase as unknown as {
  dealName: string
  /** What the scripted extraction returned, and the quotes the engine refused because nobody said them. */
  extraction: { returned: number; dropped: number; droppedQuotes: string[] }
  documents: DealDocument[]
  response: CheckResponse
}
