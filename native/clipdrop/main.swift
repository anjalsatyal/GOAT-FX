import AppKit
import ImageIO
import CoreImage
import Vision

func fail(_ message: String) -> Never {
    FileHandle.standardError.write(Data(message.utf8))
    exit(1)
}

func reply(_ key: String, _ value: String) {
    FileHandle.standardOutput.write(try! JSONSerialization.data(withJSONObject: [key:value]))
}

func export(_ source: CGImageSource) {
    guard let info = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [CFString:Any],
          let w = info[kCGImagePropertyPixelWidth] as? Int,
          let h = info[kCGImagePropertyPixelHeight] as? Int,
          w > 0, h > 0, w <= 30000, h <= 30000, w*h <= 100000000 else {
        fail("Invalid or oversized image.")
    }
    let options: [CFString:Any] = [kCGImageSourceCreateThumbnailFromImageAlways:true,
        kCGImageSourceCreateThumbnailWithTransform:true, kCGImageSourceThumbnailMaxPixelSize:max(w,h)]
    guard let image = CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary) else {
        fail("Can't read image.")
    }
    var result = image
    if args[1] == "mask" {
        guard #available(macOS 14.0, *) else { fail("Remove BG needs macOS 14+.") }
        result = foreground(image)
    }
    let output = URL(fileURLWithPath: args[2])
    guard let dest = CGImageDestinationCreateWithURL(output as CFURL, "public.png" as CFString, 1, nil)
        else { fail("Can't create PNG.") }
    CGImageDestinationAddImage(dest, result, nil)
    guard CGImageDestinationFinalize(dest) else { fail("Can't save PNG.") }
    reply("image", "png")
}

func readFile(_ url: URL) {
    guard let source = CGImageSourceCreateWithURL(url as CFURL, nil) else { fail("Copy a still image.") }
    export(source)
}

let args = CommandLine.arguments
guard args.count >= 3 else { fail("Missing output.") }
let board = NSPasteboard.general
if args[1] == "clipboard" {
    if let files = board.readObjects(forClasses:[NSURL.self], options:[.urlReadingFileURLsOnly:true]) as? [URL],
       let file = files.first {
        readFile(file)
    } else if let data = board.data(forType:.png) ?? board.data(forType:.tiff),
              let source = CGImageSourceCreateWithData(data as CFData, nil) {
        export(source)
    } else if let text = board.string(forType:.string) ?? board.string(forType:.URL) {
        reply("text", text)
    } else { fail("Copy an image or text.") }
} else if ["decode","mask"].contains(args[1]), args.count == 4 {
    readFile(URL(fileURLWithPath:args[3]))
} else { fail("Unknown operation.") }

@available(macOS 14.0, *)
func foreground(_ image: CGImage) -> CGImage {
    let request = VNGenerateForegroundInstanceMaskRequest()
    let handler = VNImageRequestHandler(cgImage:image)
    do {
        try handler.perform([request])
        guard let observation = request.results?.first, !observation.allInstances.isEmpty else {
            fail("No foreground found.")
        }
        let pixels = try observation.generateMaskedImage(ofInstances:observation.allInstances,
            from:handler, croppedToInstancesExtent:false)
        let result = CIImage(cvPixelBuffer:pixels)
        guard let output = CIContext().createCGImage(result, from:result.extent),
              output.width == image.width, output.height == image.height else { fail("Invalid mask size.") }
        return output
    } catch { fail("Vision could not mask this image.") }
}
