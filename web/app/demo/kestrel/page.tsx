import type { Metadata } from "next"

import { DEMO } from "@/lib/demo"
import { Deal } from "@/components/workspace/deal"

export const metadata: Metadata = {
  title: "Full deal",
  description: "A fictional management call, checked claim by claim against the company's finance report and contracts.",
}

export default function DemoPage() {
  return (
    <Deal
      name={DEMO.dealName}
      response={DEMO.response}
      documents={DEMO.documents}
      mocksExplained
      shareable
      notes={[
        <span key="dropped">
          <strong className="font-semibold text-foreground">Caught before it got here:</strong> the claim list also
          contained “{DEMO.extraction.droppedQuotes[0]}”. Nobody says that on the call, so the engine threw it out.
        </span>,
        "The company is fictional and the list of claims is scripted, so this page needs no AI keys. Every answer comes from the real engine.",
      ]}
    />
  )
}
