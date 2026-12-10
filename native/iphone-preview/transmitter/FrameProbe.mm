#import <Foundation/Foundation.h>
#import <ImageIO/ImageIO.h>
#import <UniformTypeIdentifiers/UniformTypeIdentifiers.h>
#include <os/log.h>

#include <algorithm>
#include <atomic>
#include <cerrno>
#include <chrono>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <cstring>
#include <fstream>
#include <memory>
#include <mutex>
#include <optional>
#include <thread>
#include <fcntl.h>
#include <poll.h>
#include <sys/socket.h>
#include <sys/un.h>
#include <unistd.h>

#include "PrSDKPPixSuite.h"
#include "PrSDKTransmit.h"
#include "SPBasic.h"

namespace {

constexpr char deviceName[] = "GOAT FX iPhone Preview";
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
    std::unique_ptr<uint8_t[]> bgra;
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
    frame->bgra.reset(new uint8_t[rowBytes * height]);
    // Adobe's 8-bit BGRA PPix has a bottom-left origin. The signed stride
    // steps between its rows, and Image I/O expects rows from the top.
    for (std::ptrdiff_t y = 0; y < height; ++y) {
        const auto sourceRow = height - 1 - y;
        std::memcpy(frame->bgra.get() + y * rowBytes, source + sourceRow * stride, size_t(rowBytes));
    }
    return frame;
}

NSData* encodeJPEG(const Frame& frame, size_t longEdge, unsigned quality = 70)
{
    CGColorSpaceRef color = CGColorSpaceCreateWithName(kCGColorSpaceITUR_709);
    CGDataProviderRef data = CGDataProviderCreateWithData(
        nullptr, frame.bgra.get(), frame.width * frame.height * 4, nullptr);
    CGImageRef image = color && data ? CGImageCreate(
        frame.width, frame.height, 8, 32, frame.width * 4, color,
        kCGBitmapByteOrder32Little | kCGImageAlphaNoneSkipFirst,
        data, nullptr, false, kCGRenderingIntentDefault) : nullptr;
    if (image && std::max(frame.width, frame.height) > longEdge) {
        const double ratio = double(longEdge) / std::max(frame.width, frame.height);
        const size_t width = std::max<size_t>(1, std::lround(frame.width * ratio));
        const size_t height = std::max<size_t>(1, std::lround(frame.height * ratio));
        CGContextRef context = CGBitmapContextCreate(nullptr, width, height, 8, 0, color,
            kCGBitmapByteOrder32Little | kCGImageAlphaNoneSkipFirst);
        CGImageRef scaled = nullptr;
        if (context) {
            CGContextSetInterpolationQuality(context, kCGInterpolationMedium);
            CGContextDrawImage(context, CGRectMake(0, 0, width, height), image);
            scaled = CGBitmapContextCreateImage(context);
            CGContextRelease(context);
        }
        CGImageRelease(image);
        image = scaled;
    }
    if (data) CGDataProviderRelease(data);
    if (color) CGColorSpaceRelease(color);
    if (!image) return nil;

    NSMutableData* jpeg = [NSMutableData data];
    CGImageDestinationRef destination = CGImageDestinationCreateWithData(
        (__bridge CFMutableDataRef)jpeg, (__bridge CFStringRef)UTTypeJPEG.identifier, 1, nullptr);
    bool encoded = false;
    if (destination) {
        NSDictionary* options = @{(__bridge NSString*)kCGImageDestinationLossyCompressionQuality: @(quality / 100.0)};
        CGImageDestinationAddImage(destination, image, (__bridge CFDictionaryRef)options);
        encoded = CGImageDestinationFinalize(destination);
        CFRelease(destination);
    }
    CGImageRelease(image);
    return encoded ? jpeg : nil;
}

using Clock = std::chrono::steady_clock;
using namespace std::chrono_literals;

std::string frameSocketDirectory()
{
    char temporary[PATH_MAX];
    const auto size = confstr(_CS_DARWIN_USER_TEMP_DIR, temporary, sizeof(temporary));
    if (!size || size > sizeof(temporary)) return {};
    std::string directory(temporary);
    if (directory.back() != '/') directory += '/';
    return directory;
}

int connectFrameSocket(const std::string& directory)
{
    if (directory.empty()) return -1;
    std::ifstream endpoint(directory + "goatfx-iphone-preview.endpoint");
    sockaddr_un address = {};
    endpoint.read(address.sun_path, sizeof(address.sun_path) - 1);
    if (!endpoint.gcount()) return -1;
    const std::string socketPath(address.sun_path, endpoint.gcount());
    if (endpoint.peek() != EOF || socketPath.find('\0') != std::string::npos ||
        socketPath.compare(0, directory.size() + 7, directory + "goatfx-") != 0) return -1;

    const int fd = socket(AF_UNIX, SOCK_STREAM, 0);
    if (fd < 0) return -1;
    address.sun_family = AF_UNIX;
    address.sun_len = SUN_LEN(&address);
    const int yes = 1;
    uid_t owner;
    gid_t group;
    if (fcntl(fd, F_SETFL, O_NONBLOCK) == -1 ||
        setsockopt(fd, SOL_SOCKET, SO_NOSIGPIPE, &yes, sizeof(yes)) == -1 ||
        connect(fd, reinterpret_cast<sockaddr*>(&address), address.sun_len) == -1 ||
        getpeereid(fd, &owner, &group) == -1 || owner != geteuid()) {
        close(fd);
        return -1;
    }
    return fd;
}

bool sendBytes(int fd, const void* buffer, size_t length, Clock::time_point deadline)
{
    const auto* bytes = static_cast<const uint8_t*>(buffer);
    while (length) {
        const auto sent = send(fd, bytes, length, 0);
        if (sent > 0) {
            bytes += sent;
            length -= size_t(sent);
            continue;
        }
        if (sent == 0 || (errno != EAGAIN && errno != EINTR)) return false;
        const auto remaining = std::chrono::ceil<std::chrono::milliseconds>(deadline - Clock::now());
        if (remaining <= 0ms) return false;
        pollfd writable = {fd, POLLOUT, 0};
        if (poll(&writable, 1, int(remaining.count())) <= 0 || !(writable.revents & POLLOUT)) return false;
    }
    return true;
}

bool sendJPEG(int fd, NSData* jpeg)
{
    if (jpeg.length > 4 * 1024 * 1024) return false;
    const uint32_t size = htonl(uint32_t(jpeg.length));
    const auto deadline = Clock::now() + 25ms;
    return sendBytes(fd, &size, sizeof(size), deadline) &&
           sendBytes(fd, jpeg.bytes, jpeg.length, deadline);
}

struct EncodingSettings {
    size_t edge = 1280;
    unsigned quality = 70;
    uint8_t packet[4] = {};
    size_t used = 0;

    bool read(int fd)
    {
        // The back channel carries only a version byte, a big-endian long edge and JPEG quality.
        for (int count = 0; count < 8; ++count) {
            const auto received = recv(fd, packet + used, sizeof(packet) - used, MSG_DONTWAIT);
            if (received < 0) return errno == EAGAIN || errno == EINTR;
            if (received == 0) return false;
            used += size_t(received);
            if (used < sizeof(packet)) continue;
            used = 0;
            const auto nextEdge = size_t(packet[1]) * 256 + packet[2];
            if (packet[0] != 1 || nextEdge < 640 || nextEdge > 1920 || packet[3] < 40 || packet[3] > 95) {
                return false;
            }
            edge = nextEdge;
            quality = packet[3];
        }
        return true;
    }
};

class FrameSender {
public:
    explicit FrameSender(std::string folder = frameSocketDirectory())
        : directory(std::move(folder)), worker(&FrameSender::run, this) {}
    ~FrameSender()
    {
        stopping = true;
        worker.join();
    }

    bool connected() const { return attached.load(); }

    void submit(std::unique_ptr<Frame> frame)
    {
        std::unique_lock<std::mutex> lock(mutex, std::try_to_lock);
        if (!lock || !attached) return;
        pending = std::move(frame);
        pendingGeneration = generation;
    }

    void clear() { ++generation; }

private:
    void detach(int& fd)
    {
        attached = false;
        if (fd >= 0) close(fd);
        fd = -1;
        std::lock_guard<std::mutex> lock(mutex);
        pending.reset();
    }

    void run()
    {
        int fd = -1;
        uint64_t sentGeneration = 0;
        EncodingSettings settings;
        while (!stopping) {
            const auto tick = Clock::now();
            if (fd < 0) {
                fd = connectFrameSocket(directory);
                attached = fd >= 0;
                settings = {};
            }
            if (fd >= 0) {
                if (!settings.read(fd)) {
                    detach(fd);
                } else {
                    @autoreleasepool {
                        std::unique_ptr<Frame> frame;
                        uint64_t frameGeneration;
                        {
                            std::lock_guard<std::mutex> lock(mutex);
                            frame = std::move(pending);
                            frameGeneration = pendingGeneration;
                        }
                        const uint64_t currentGeneration = generation;
                        if (sentGeneration != currentGeneration) {
                            if (!sendJPEG(fd, nil)) detach(fd);
                            sentGeneration = currentGeneration;
                        }
                        if (fd >= 0 && frame && frameGeneration == currentGeneration) {
                            NSData* jpeg = encodeJPEG(*frame, settings.edge, settings.quality);
                            if (jpeg && generation == currentGeneration && !sendJPEG(fd, jpeg)) detach(fd);
                        }
                    }
                }
            }
            std::this_thread::sleep_until(tick + (fd >= 0 ? 33334us : 200ms));
        }
        detach(fd);
    }

    std::mutex mutex;
    std::unique_ptr<Frame> pending;
    uint64_t pendingGeneration = 0;
    std::atomic<uint64_t> generation{0};
    std::atomic<bool> attached{false};
    std::atomic<bool> stopping{false};
    const std::string directory;
    std::thread worker;
};

struct Probe {
    SPBasicSuite* basic;
    const PrSDKPPixSuite* pixels;
    FrameSender sender;
    std::optional<csSDK_int32> latestInstance;
    bool reportedInvalidFrame = false;
};

tmResult startup(tmStdParms* params, tmPluginInfo* info)
{
    auto* basic = params->piSuites->utilFuncs->getSPBasicSuite();
    const void* suite = nullptr;
    if (!basic || basic->AcquireSuite(kPrSDKPPixSuite, kPrSDKPPixSuiteVersion, &suite) != kSPNoError ||
        !suite) {
        os_log_error(probeLog(), "After Effects did not provide the PPix suite.");
        return tmResult_ErrorUnsupported;
    }
    Probe* probe;
    try {
        probe = new Probe{basic, static_cast<const PrSDKPPixSuite*>(suite), FrameSender(), {}};
    } catch (const std::exception&) {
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
    os_log(probeLog(), "GOAT FX iPhone Preview registered.");
    return tmResult_Success;
}

tmResult shutdown(tmStdParms* params)
{
    std::unique_ptr<Probe> probe(static_cast<Probe*>(params->ioPrivatePluginData));
    if (probe) {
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

tmResult clearVideo(const tmStdParms* params, const tmInstance* instance)
{
    auto& probe = *static_cast<Probe*>(params->ioPrivatePluginData);
    if (probe.latestInstance == instance->inInstanceID) {
        probe.latestInstance.reset();
        probe.sender.clear();
    }
    return tmResult_Success;
}

tmResult pushVideo(const tmStdParms* params, const tmInstance* instance, const tmPushVideo* video)
{
    auto& probe = *static_cast<Probe*>(params->ioPrivatePluginData);
    tmResult result = tmResult_Success;
    for (csSDK_size_t i = 0; i < video->inFrameCount; ++i) {
        const PPixHand handle = video->inFrames[i].inFrame;
        if (!handle) continue;

        if (probe.sender.connected() && result == tmResult_Success) {
            try {
                auto frame = copyFrame(*probe.pixels, handle);
                if (frame) {
                    probe.latestInstance = instance->inInstanceID;
                    probe.sender.submit(std::move(frame));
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
    module->DisposeInstance = [](const tmStdParms* params, tmInstance* instance) {
        return clearVideo(params, instance);
    };
    module->ActivateDeactivate = [](const tmStdParms* params, const tmInstance* instance, PrActivationEvent,
                                  prBool, prBool videoActive) {
        return videoActive ? tmResult_Success : clearVideo(params, instance);
    };
    module->QueryVideoMode = queryVideoMode;
    module->PushVideo = pushVideo;
    return tmResult_Success;
}
