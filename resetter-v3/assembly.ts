// Assembly drawing of the TSX placements. Units are mm. Body graphics are illustrative.
import { Resvg } from "@resvg/resvg-js"
import { packages } from "./components"
import { bodies, patterns } from "./patterns"
import type { AnyCircuitElement } from "circuit-json"

type Point = { x: number; y: number }
const center = (p: Point) => `translate(${p.x},${-p.y})`
const rect = (x: number, y: number, w: number, h: number, fill: string, r = 0) =>
  `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`
const dot = (x: number, y: number, r: number, color: string) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`
const text = (x: number, y: number, size: number, label: string, fill = "#faf6e8") =>
  `<text x="${x}" y="${y + size * 0.345}" font-size="${size}" fill="${fill}" text-anchor="middle">${label}</text>`

function component(name: string, mpn: string) {
  const key = packages[mpn]
  const [width, height] = bodies[key]
  const silver = "url(#metal)"
  const black = "#1a2027"
  if (key === "USB4105") {
    let shell =
      rect(0, 0, width, height, silver, 0.19) +
      rect(0, 3.37, 8.6, 0.12, "#8a939a") +
      rect(0, -3.39, 8.7, 0.24, "#fafaf9") +
      rect(0, -3.6, 8, 0.12, "#70777c")
    for (const sign of [-1, 1]) {
      for (const y of [-1.13, 1.42]) {
        shell += rect(sign * 2.63, y, 0.92, 0.55, "#546069", 0.09) + rect(sign * 2.56, y, 0.64, 0.37, silver, 0.04)
      }
      shell += rect(sign * 4.2, 0, 0.12, 6.0, "#969da3")
    }
    return shell + text(0, 0, 0.94, "GCT", "#69747c")
  }
  if (name === "K1")
    return (
      rect(0, 0, 8.8, 10, "#edece4", 0.32) +
      rect(0, -4.3, 7.95, 0.42, "#969991", 0.12) +
      text(0, -1.75, 1, "OMRON", "#4f5b62") +
      text(0, -0.35, 0.86, "G6K-2F-Y", "#383b40") +
      text(0, 1.25, 0.69, "DC 5V", "#4f5b62") +
      text(0, 3.64, 0.62, "K1", "#737c82")
    )
  if (key === "TACT_2P")
    return (
      rect(0, 0, width, height, silver, 0.26) +
      dot(0, 0, 1.4, "#41474b") +
      dot(0, 0, 1.15, black) +
      dot(0, 0.1, 0.95, "#373e44")
    )
  if (key === "ABM8_3225")
    return (
      rect(0, 0, width, height, "#4a4d54", 0.29) +
      rect(0, 0, 2.96, 2.21, silver, 0.43) +
      text(0, 0, 0.66, "12.0", "#515c60")
    )
  if (name.startsWith("C") || name.startsWith("R") || key === "LED0603") {
    const fill = name.startsWith("C") ? "#af8a61" : key === "LED0603" ? "#dfdacc" : "#303134"
    return (
      rect(0, 0, width, height, silver, 0.05) +
      rect(0, 0, width * 0.68, height, fill, 0.025) +
      (key === "2512" ? text(0, 0, 1.0, "6800") : key === "LED0603" ? dot(0, 0, 0.26, "#e3c567") : "")
    )
  }
  const w = key === "VSSOP10" ? 3 : key === "SOT23" ? 1.45 : width
  const body = rect(0, 0, w, height, black, 0.1) + rect(0, 0, w - 0.12, height - 0.12, "#2d3238", 0.05)
  if (key === "SOD323" || key === "SMB") return body + rect(-w * 0.32, 0, w * 0.15, height - 0.05, "#c4c4b7")
  const [pinX, pinY] = patterns[key][0]
  const r = w > 4 ? 0.22 : 0.11
  return (
    body +
    dot(Math.sign(pinX) * (w / 2 - 2 * r), -Math.sign(pinY) * (height / 2 - 2 * r), r, "#929294") +
    (name === "U3"
      ? text(0, -0.42, 1.08, "RP2040", "#cbcecf") + text(0, 0.92, 0.63, "U3", "#999fa1")
      : text(0, 0, Math.min(w * 0.3, 0.65), name, "#b1b9ba"))
  )
}

export async function drawAssembly(circuit: AnyCircuitElement[], prefix: string) {
  const source = new Map(circuit.filter((e) => e.type === "source_component").map((e) => [e.source_component_id, e]))
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="1560" height="1560" viewBox="-26 -26 52 52">
    <defs>
    <linearGradient id="metal"><stop stop-color="#909aa2"/><stop offset=".14" stop-color="#f4f7fa"/>
      <stop offset=".55" stop-color="#bfc7ca"/><stop offset=".83" stop-color="#e2e7e7"/><stop offset="1" stop-color="#939ca3"/></linearGradient>
    <linearGradient id="mask" x2=".84" y2="1"><stop stop-color="#155559"/><stop offset="1" stop-color="#0a353b"/></linearGradient>
    </defs><g font-family="Arial, sans-serif" font-weight="bold">`,
    rect(0, 0, 52, 52, "#e7edec"),
    rect(0.2, 0.36, 46, 46, "#b7c8c7"),
    rect(0.06, 0.13, 46, 46, "#947e4c"),
    rect(0, 0, 46, 46, "url(#mask)"),
  ]
  for (const e of circuit) {
    if (e.type === "pcb_trace") {
      const line = e.route.filter((p) => p.route_type === "wire" && p.layer === "top")
      for (let i = 1; i < line.length; i++) {
        const a = line[i - 1],
          b = line[i]
        if (a.route_type !== "wire" || b.route_type !== "wire") continue
        svg.push(
          `<path d="M${a.x},${-a.y} L${b.x},${-b.y}" stroke="#246366" stroke-linecap="round" stroke-width="${a.width}"/>`,
        )
      }
    }
  }
  for (const e of circuit) {
    if (e.type === "pcb_via")
      svg.push(dot(e.x, -e.y, e.outer_diameter / 2, "#2c686a"), dot(e.x, -e.y, e.hole_diameter / 2, "#0c2930"))
    if (e.type === "pcb_hole" && e.hole_shape === "circle")
      svg.push(dot(e.x, -e.y, e.hole_diameter / 2 + 0.1, "#10292a"), dot(e.x, -e.y, e.hole_diameter / 2, "#e7edec"))
    if (e.type === "pcb_smtpad") {
      if (e.shape === "rect") svg.push(rect(e.x, -e.y, e.width, e.height, "url(#metal)", 0.03))
      if (e.shape === "circle") svg.push(dot(e.x, -e.y, e.radius, "#e8be68"))
    }
    if (e.type === "pcb_plated_hole" && e.shape === "pill") {
      svg.push(
        `<g transform="${center(e)} rotate(${-Number(e.ccw_rotation ?? 0)})">` +
          rect(0, 0, e.outer_width, e.outer_height, "url(#metal)", 0.45) +
          "</g>",
      )
    }
    if (e.type === "pcb_silkscreen_text" && e.layer === "top")
      svg.push(text(e.anchor_position.x, -e.anchor_position.y, e.font_size * 1.18, e.text))
    if (e.type === "pcb_silkscreen_circle" && e.layer === "top")
      svg.push(dot(e.center.x, -e.center.y, e.radius, "#faf6e8"))
    if (e.type === "pcb_silkscreen_path" && e.layer === "top")
      svg.push(
        `<polyline fill="none" stroke="#faf6e8" stroke-width="${e.stroke_width}" points="${e.route.map((p) => p.x + "," + -p.y).join(" ")}"/>`,
      )
  }
  for (const e of circuit) {
    if (e.type !== "pcb_component") continue
    const part = source.get(e.source_component_id)
    if (!part || !part.manufacturer_part_number) continue
    svg.push(
      `<g transform="${center(e.footprint_origin ?? e.center)} rotate(${-Number(e.rotation ?? 0)})"><title>${part.name} · ${part.manufacturer_part_number}</title>` +
        component(part.name, part.manufacturer_part_number) +
        "</g>",
    )
  }
  svg.push("</g></svg>")
  await Bun.write(prefix + ".assembly.png", new Resvg(svg.join("\n")).render().asPng())
}
