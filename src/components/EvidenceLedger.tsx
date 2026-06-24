import { ExternalLink, FileText } from "lucide-react"
import type { EvidenceData } from "../types"

export function EvidenceLedger({ evidence }: { evidence: EvidenceData }) {
  return (
    <section className="panel evidence-panel">
      <div className="panel__header">
        <div>
          <p className="eyebrow">Evidence</p>
          <h2>Source ledger</h2>
        </div>
        <FileText size={20} />
      </div>
      <div className="evidence-table">
        <div className="evidence-table__head">
          <span>Source</span>
          <span>Supports</span>
          <span>Reliability</span>
        </div>
        {evidence.sources.map((source) => (
          <article className="evidence-row" key={source.id}>
            <div>
              <a href={source.url} target="_blank" rel="noreferrer">
                {source.title}
                <ExternalLink size={13} />
              </a>
              <small>{source.publisher} · {source.published}</small>
            </div>
            <p>{source.supports}</p>
            <span className={`source-type source-type--${source.type.toLowerCase()}`}>
              {source.reliability}
            </span>
          </article>
        ))}
      </div>
    </section>
  )
}
