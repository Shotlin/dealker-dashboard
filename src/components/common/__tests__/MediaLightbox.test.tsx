import { useState } from "react"
import { describe, expect, it } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import { MediaLightbox, type LightboxItem } from "../MediaLightbox"

const items: LightboxItem[] = [
  { src: "/a.jpg", type: "IMAGE", title: "a" },
  { src: "/b.mp4", type: "VIDEO", title: "b" },
]
function Harness() {
  const [i, setI] = useState<number | null>(0)
  return <MediaLightbox items={items} index={i} onIndexChange={setI} />
}

describe("MediaLightbox", () => {
  it("shows image, navigates to video, closes on Escape", () => {
    render(<Harness />)
    expect(screen.getByAltText("a")).toBeTruthy()
    fireEvent.click(screen.getByLabelText("Next"))
    expect(screen.getByTestId("lightbox-video")).toBeTruthy()
    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" })
    expect(screen.queryByTestId("lightbox-video")).toBeNull()
  })
})
