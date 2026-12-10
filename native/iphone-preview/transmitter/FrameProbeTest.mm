#include "FrameProbe.mm"

#include <array>
#include <cassert>
#include <cstdio>
#include <vector>

namespace {

constexpr int width = 64;
constexpr int height = 64;
constexpr int rowBytes = width * 4;
constexpr int paddedStride = rowBytes + 20;
using Pixel = std::array<uint8_t, 4>;
constexpr Pixel red = {0, 0, 255, 255};
constexpr Pixel blue = {255, 0, 0, 255};

struct MockPPix {
    char* origin;
    int stride;
};

MockPPix& mock(PPixHand handle)
{
    return *reinterpret_cast<MockPPix*>(handle);
}

PrSDKPPixSuite mockSuite()
{
    PrSDKPPixSuite suite = {};
    suite.GetPixelFormat = [](PPixHand, PrPixelFormat* format) {
        *format = PrPixelFormat_BGRA_4444_8u;
        return suiteError_NoError;
    };
    suite.GetBounds = [](PPixHand, prRect* bounds) {
        bounds->left = bounds->top = 0;
        bounds->right = width;
        bounds->bottom = height;
        return suiteError_NoError;
    };
    suite.GetRowBytes = [](PPixHand handle, csSDK_int32* stride) {
        *stride = mock(handle).stride;
        return suiteError_NoError;
    };
    suite.GetPixels = [](PPixHand handle, PrPPixBufferAccess, char** source) {
        *source = mock(handle).origin;
        return suiteError_NoError;
    };
    return suite;
}

Pixel sampleRGB(CGImageRef image, int y)
{
    CGImageRef crop = CGImageCreateWithImageInRect(image, CGRectMake(CGImageGetWidth(image) / 2, y, 1, 1));
    assert(crop);
    Pixel rgba = {};
    CGColorSpaceRef color = CGColorSpaceCreateWithName(kCGColorSpaceSRGB);
    CGContextRef context = CGBitmapContextCreate(rgba.data(), 1, 1, 8, rgba.size(), color,
                                                 kCGImageAlphaNoneSkipLast | kCGBitmapByteOrder32Big);
    assert(context);
    CGContextDrawImage(context, CGRectMake(0, 0, 1, 1), crop);
    CGContextRelease(context);
    CGColorSpaceRelease(color);
    CGImageRelease(crop);
    return rgba;
}

void checkJPEG(const Frame& frame, size_t edge)
{
    NSData* jpeg = encodeJPEG(frame, edge);
    assert(jpeg);
    CGImageSourceRef source = CGImageSourceCreateWithData((__bridge CFDataRef)jpeg, nullptr);
    assert(source);
    CGImageRef image = CGImageSourceCreateImageAtIndex(source, 0, nullptr);
    assert(image && CGImageGetWidth(image) == edge && CGImageGetHeight(image) == edge);
    const Pixel top = sampleRGB(image, int(edge / 4));
    const Pixel bottom = sampleRGB(image, int(edge * 3 / 4));
    assert(top[0] > 180 && top[2] < 70);
    assert(bottom[2] > 180 && bottom[0] < 70);
    CGImageRelease(image);
    CFRelease(source);
}

void checkOrientation(int stride)
{
    std::vector<char> storage(size_t(std::abs(stride)) * height, char(0x5a));
    MockPPix ppix = {storage.data(), stride};
    if (stride < 0) ppix.origin += (height - 1) * -stride;

    // Adobe BGRA_4444_8u starts at the bottom-left for either sign of stride.
    for (int row = 0; row < height; ++row) {
        const Pixel& color = row < height / 2 ? blue : red;
        for (int x = 0; x < width; ++x) {
            std::memcpy(ppix.origin + row * stride + x * 4, color.data(), color.size());
        }
    }

    const PrSDKPPixSuite suite = mockSuite();
    const PPixHand handle = reinterpret_cast<PPixHand>(&ppix);
    auto frame = copyFrame(suite, handle);
    assert(frame && frame->width == width && frame->height == height);
    for (int row = 0; row < height; ++row) {
        const Pixel& color = row < height / 2 ? red : blue;
        for (int x = 0; x < width; ++x) {
            assert(std::memcmp(frame->bgra.get() + row * rowBytes + x * 4,
                               color.data(), color.size()) == 0);
        }
    }

    checkJPEG(*frame, width);
    checkJPEG(*frame, width / 2);

    ppix.stride = rowBytes - 1;
    assert(!copyFrame(suite, handle));
}

void checkSettings()
{
    int sockets[2];
    assert(socketpair(AF_UNIX, SOCK_STREAM, 0, sockets) == 0);
    EncodingSettings settings;
    const uint8_t changed[] = {1, 3, 192, 85};
    assert(write(sockets[0], changed, 2) == 2);
    assert(settings.read(sockets[1]) && settings.edge == 1280 && settings.quality == 70);
    assert(write(sockets[0], changed + 2, 2) == 2);
    assert(settings.read(sockets[1]) && settings.edge == 960 && settings.quality == 85);
    close(sockets[0]);
    assert(!settings.read(sockets[1]));
    close(sockets[1]);
}

} // namespace

int main(int argc, char** argv)
{
    if (argc == 2) {
        FrameSender sender(std::string(argv[1]) + "/");
        const auto deadline = Clock::now() + 2s;
        while (!sender.connected() && Clock::now() < deadline) std::this_thread::sleep_for(5ms);
        assert(sender.connected());
        auto frame = std::make_unique<Frame>();
        frame->width = width;
        frame->height = height;
        frame->bgra.reset(new uint8_t[rowBytes * height]);
        std::memset(frame->bgra.get(), 160, rowBytes * height);
        sender.submit(std::move(frame));
        std::this_thread::sleep_for(250ms);
        sender.clear();
        std::this_thread::sleep_for(100ms);
        return 0;
    }
    @autoreleasepool {
        checkOrientation(rowBytes);
        checkOrientation(paddedStride);
        checkOrientation(-paddedStride);
        checkSettings();
    }
    std::puts("JPEG row order, scaling, and fragmented encoder settings passed.");
}
