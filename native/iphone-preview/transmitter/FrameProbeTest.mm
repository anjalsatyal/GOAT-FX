#include "FrameProbe.mm"

#include <array>
#include <cassert>
#include <cstdio>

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
    CGImageRef crop = CGImageCreateWithImageInRect(image, CGRectMake(width / 2, y, 1, 1));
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

void checkOrientation(int stride, NSURL* file)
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
    assert(frame->bgra.size() == rowBytes * height);
    for (int row = 0; row < height; ++row) {
        const Pixel& color = row < height / 2 ? red : blue;
        for (int x = 0; x < width; ++x) {
            assert(std::memcmp(frame->bgra.data() + row * rowBytes + x * 4,
                               color.data(), color.size()) == 0);
        }
    }

    assert(writeJPEG(*frame, file));
    CGImageSourceRef source = CGImageSourceCreateWithURL((__bridge CFURLRef)file, nullptr);
    assert(source);
    CGImageRef image = CGImageSourceCreateImageAtIndex(source, 0, nullptr);
    assert(image && CGImageGetWidth(image) == width && CGImageGetHeight(image) == height);
    const Pixel top = sampleRGB(image, height / 4);
    const Pixel bottom = sampleRGB(image, height * 3 / 4);
    assert(top[0] > 180 && top[2] < 70);
    assert(bottom[2] > 180 && bottom[0] < 70);
    CGImageRelease(image);
    CFRelease(source);

    ppix.stride = rowBytes - 1;
    assert(!copyFrame(suite, handle));
}

} // namespace

int main(int argc, char** argv)
{
    assert(argc == 2);
    @autoreleasepool {
        NSURL* file = [NSURL fileURLWithPath:[NSString stringWithUTF8String:argv[1]]];
        checkOrientation(rowBytes, file);
        checkOrientation(paddedStride, file);
        checkOrientation(-paddedStride, file);
    }
    std::puts("JPEG row order passed for packed, padded, and negative padded strides.");
}
