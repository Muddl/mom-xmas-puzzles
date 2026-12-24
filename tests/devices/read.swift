// Reads the pretend photos with Apple's own barcode reader: swift tests/devices/read.swift photos
// Prints how many it read at each length and distance, and fails if one held at 25 cm or closer couldn't be read.
import Foundation
import Vision

let folder = URL(fileURLWithPath: CommandLine.arguments[1]), files = FileManager.default
var right: [String: Int] = [:], tried: [String: Int] = [:]
for photo in try files.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil) where photo.pathExtension == "png" {
  let parts = photo.deletingPathExtension().lastPathComponent.split(separator: "-"), kind = "\(parts[0]) letters, \(parts[1])"
  let request = VNDetectBarcodesRequest()
  request.symbologies = [.qr]
  try VNImageRequestHandler(url: photo).perform([request])
  let wanted = try String(contentsOf: folder.appendingPathComponent("\(parts[0]).txt"), encoding: .utf8)
  tried[kind, default: 0] += 1
  if (request.results ?? []).contains(where: { $0.payloadStringValue == wanted }) { right[kind, default: 0] += 1 }
}
var missed = false
for kind in tried.keys.sorted(by: { $0.compare($1, options: .numeric) == .orderedAscending }) {
  print("READ \(kind): \(right[kind] ?? 0) of \(tried[kind]!)")
  if !kind.hasSuffix("30cm"), right[kind] != tried[kind] { missed = true }
}
if tried.isEmpty || missed { exit(1) }
