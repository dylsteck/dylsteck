import { useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

export default function Viewport({ phone, children }: { phone: boolean; children: ReactNode }) {
  const [target, setTarget] = useState<HTMLElement | null>(null)
  if (!phone) return children
  return (
    <>
      <iframe
        className="device"
        title="Mobile preview"
        srcDoc={'<!doctype html><html><head><base target="_blank"></head><body></body></html>'}
        onLoad={(e) => {
          const doc = e.currentTarget.contentDocument
          if (!doc) return
          document
            .querySelectorAll('link[rel="stylesheet"],style')
            .forEach((node) => doc.head.appendChild(node.cloneNode(true)))
          setTarget(doc.body)
        }}
      />
      {target && createPortal(children, target)}
    </>
  )
}
