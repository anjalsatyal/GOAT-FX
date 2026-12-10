#import <Foundation/Foundation.h>
#import <ImageIO/ImageIO.h>
#import <UniformTypeIdentifiers/UniformTypeIdentifiers.h>
#include <os/log.h>

#include <cstddef>
#include <cstdint>
#include <cstring>
#include <memory>
#include <vector>

#include "PrSDKPPixSuite.h"
#include "PrSDKTransmit.h"
#include "SPBasic.h"

namespace {

constexpr char deviceName[] = "GOAT FX Frame Probe";
constexpr char deviceID[] = "a66cef19-9f6f-434b-ac60-d6bc3d7a69a4";
constexpr size_t maxFrameBytes = 128 * 1024 * 1024;

os_log_t probeLog()
{
    static os_log_t log = os_log_create("com.goatfx.frame-probe", "transmit");
    return log;
}

struct Frame {
    size_t width;
    size_t height;
    std::vector<uint8_t> bgra;
};

struct Probe {
    SPBasicSuite* basic;
    const PrSDKPPixSuite* pixels;
    dispatch_queue_t writer;
    bool captureQueued = false;
    bool reportedInvalidFrame = false;
};

std::unique_ptr<Frame> copyFrame(const PrSDKPPixSuite& pixels, PPixHand handle)
{
    prRect bounds = {};
    PrPixelFormat format = PrPixelFormat_Invalid;
    csSDK_int32 stride = 0;
    char* source = nullptr;
    if (pixels.GetPixelFormat(handle, &format) != suiteError_NoError ||
        format != PrPixelFormat_BGRA_4444_8u ||
        pixels.GetBounds(handle, &bounds) != suiteError_NoError ||
        pixels.GetRowBytes(handle, &stride) != suiteError_NoError ||
        pixels.GetPixels(handle, PrPPixBufferAccess_ReadOnly, &source) != suiteError_NoError ||
        !source) {
        return nullptr;
    }

    const int64_t width = int64_t(bounds.right) - bounds.left;
    const int64_t height = int64_t(bounds.bottom) - bounds.top;
    const int64_t rowBytes = width * 4;
    const int64_t availableRowBytes = stride < 0 ? -int64_t(stride) : stride;
    if (width <= 0 || height <= 0 || rowBytes > availableRowBytes ||
        uint64_t(height) > maxFrameBytes / uint64_t(rowBytes)) {
        return nullptr;
    }

    auto frame = std::make_unique<Frame>();
    frame->width = size_t(width);
    frame->height = size_t(height);
    frame->bgra.resize(size_t(rowBytes * height));
    // Adobe's 8-bit BGRA PPix has a bottom-left origin. The signed stride
    // steps between its rows, and Image I/O expects rows from the top.
    for (std::ptrdiff_t y = 0; y < height; ++y) {
        const auto sourceRow = height - 1 - y;
        std::memcpy(frame->bgra.data() + y * rowBytes, source + sourceRow * stride, size_t(rowBytes));
    }
    return frame;
}

bool writeJPEG(const Frame& frame, NSURL* file)
{
    CGColorSpaceRef color = CGColorSpaceCreateWithName(kCGColorSpaceITUR_709);
    CGDataProviderRef data = CGDataProviderCreateWithData(
        nullptr, frame.bgra.data(), frame.bgra.size(), nullptr);
    CGImageRef image = color && data ? CGImageCreate(
        frame.width, frame.height, 8, 32, frame.width * 4, color,
        kCGBitmapByteOrder32Little | kCGImageAlphaNoneSkipFirst,
        data, nullptr, false, kCGRenderingIntentDefault) : nullptr;
    if (data) CGDataProviderRelease(data);
    if (color) CGColorSpaceRelease(color);
    if (!image) return false;

    NSMutableData* jpeg = [NSMutableData data];
    CGImageDestinationRef destination = CGImageDestinationCreateWithData(
        (__bridge CFMutableDataRef)jpeg, (__bridge CFStringRef)UTTypeJPEG.identifier, 1, nullptr);
    bool encoded = false;
    if (destination) {
        NSDictionary* options = @{(__bridge NSString*)kCGImageDestinationLossyCompressionQuality: @0.70};
        CGImageDestinationAddImage(destination, image, (__bridge CFDictionaryRef)options);
        encoded = CGImageDestinationFinalize(destination);
        CFRelease(destination);
    }
    CGImageRelease(image);
    if (!encoded) return false;

    NSError* error = nil;
    if (![jpeg writeToURL:file options:NSDataWritingAtomic error:&error]) {
        os_log_error(probeLog(), "JPEG write failed: %{public}@", error.localizedDescription);
        return false;
    }
    return true;
}

void writeFrame(void* context)
{
    @autoreleasepool {
        std::unique_ptr<Frame> frame(static_cast<Frame*>(context));
        NSURL* cache = [[NSFileManager defaultManager] URLsForDirectory:NSCachesDirectory
                                                               inDomains:NSUserDomainMask].firstObject;
        NSURL* file = [cache URLByAppendingPathComponent:@"GOAT FX Frame Probe.jpg"];
        if (file && writeJPEG(*frame, file)) {
            os_log(probeLog(), "Captured %zu × %zu to %{public}@", frame->width, frame->height, file.path);
        } else {
            os_log_error(probeLog(), "Could not save the captured frame.");
        }
    }
}

tmResult startup(tmStdParms* params, tmPluginInfo* info)
{
    auto* basic = params->piSuites->utilFuncs->getSPBasicSuite();
    const void* suite = nullptr;
    if (!basic || basic->AcquireSuite(kPrSDKPPixSuite, kPrSDKPPixSuiteVersion, &suite) != kSPNoError ||
        !suite) {
        os_log_error(probeLog(), "After Effects did not provide the PPix suite.");
        return tmResult_ErrorUnsupported;
    }
    auto* probe = new (std::nothrow) Probe{
        basic, static_cast<const PrSDKPPixSuite*>(suite),
        dispatch_queue_create("com.goatfx.frame-probe.writer", DISPATCH_QUEUE_SERIAL)
    };
    if (!probe) {
        basic->ReleaseSuite(kPrSDKPPixSuite, kPrSDKPPixSuiteVersion);
        return tmResult_ErrorMemory;
    }

    *info = {};
    std::memcpy(info->outIdentifier.mGUID, deviceID, sizeof(deviceID));
    for (size_t i = 0; i < sizeof(deviceName); ++i) {
        info->outDisplayName[i] = deviceName[i];
    }
    info->outVideoAvailable = kPrTrue;
    info->outInterfaceVersion = tmInterfaceVersion4;
    params->ioPrivatePluginData = probe;
    os_log(probeLog(), "GOAT FX Frame Probe registered.");
    return tmResult_Success;
}

tmResult shutdown(tmStdParms* params)
{
    std::unique_ptr<Probe> probe(static_cast<Probe*>(params->ioPrivatePluginData));
    if (probe) {
        // Drain the one outstanding write before the host can unload the bundle.
        dispatch_sync(probe->writer, ^{});
        probe->basic->ReleaseSuite(kPrSDKPPixSuite, kPrSDKPPixSuiteVersion);
        params->ioPrivatePluginData = nullptr;
    }
    return tmResult_Success;
}

tmResult queryVideoMode(const tmStdParms*, const tmInstance*, csSDK_int32 index, tmVideoMode* mode)
{
    if (index != 0) return tmResult_ErrorUnsupported;
    *mode = {};
    mode->outPixelFormat = PrPixelFormat_BGRA_4444_8u;
    mode->outFieldType = prFieldsAny;
    return tmResult_Success;
}

tmResult pushVideo(const tmStdParms* params, const tmInstance*, const tmPushVideo* video)
{
    auto& probe = *static_cast<Probe*>(params->ioPrivatePluginData);
    tmResult result = tmResult_Success;
    for (csSDK_size_t i = 0; i < video->inFrameCount; ++i) {
        const PPixHand handle = video->inFrames[i].inFrame;
        if (!handle) continue;

        if (!probe.captureQueued && result == tmResult_Success) {
            try {
                auto frame = copyFrame(*probe.pixels, handle);
                if (frame) {
                    probe.captureQueued = true;
                    dispatch_async_f(probe.writer, frame.release(), writeFrame);
                } else if (!probe.reportedInvalidFrame) {
                    probe.reportedInvalidFrame = true;
                    os_log_error(probeLog(), "PushVideo received a frame without readable 8-bit BGRA pixels in the supported size range.");
                }
            } catch (const std::bad_alloc&) {
                result = tmResult_ErrorMemory;
            }
        }
        probe.pixels->Dispose(handle);
    }
    return result;
}

} // namespace

extern "C" __attribute__((visibility("default")))
tmResult xTransmitEntry(csSDK_int32 version, prBool load, piSuitesPtr, tmModule* module)
{
    if (!load) return tmResult_Success;
    if (![NSBundle.mainBundle.bundleIdentifier isEqualToString:@"com.adobe.AfterEffects.application"]) {
        return tmResult_ErrorUnsupported;
    }
    if (version < tmInterfaceVersion4) {
        os_log_error(probeLog(), "After Effects offered Transmit interface %d. The probe requires interface 4.", version);
        return tmResult_ErrorUnsupported;
    }
    *module = {};
    module->Startup = startup;
    module->Shutdown = shutdown;
    module->CreateInstance = [](const tmStdParms*, tmInstance*) { return tmResult_Success; };
    module->DisposeInstance = [](const tmStdParms*, tmInstance*) { return tmResult_Success; };
    module->ActivateDeactivate = [](const tmStdParms*, const tmInstance*, PrActivationEvent, prBool, prBool) {
        return tmResult_Success;
    };
    module->QueryVideoMode = queryVideoMode;
    module->PushVideo = pushVideo;
    return tmResult_Success;
}
