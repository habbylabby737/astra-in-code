// Offline host for the Metal particle camera. Writes tightly packed RGBA to stdout.
#import <Foundation/Foundation.h>
#import <Metal/Metal.h>
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <vector>
#include <algorithm>
#include <cmath>
using namespace std;

constexpr unsigned N = 6300000, FACE = 3520000;
constexpr int levels = 7;
struct Scene {
    unsigned w, h;
    float time, shutter;
    unsigned count;
    float jaw, music;
};
using Texture = id<MTLTexture>;
using Buffer = id<MTLBuffer>;
using Program = id<MTLComputePipelineState>;
static void check(bool ok, NSString *msg) {
    if (!ok) {
        fprintf(stderr, "%s\n", msg.UTF8String);
        exit(1);
    }
}
int main(int argc, const char *argv[]) {
    @autoreleasepool {
        if (argc < 5) {
            fprintf(
                stderr,
                "render WIDTH FIRST_FRAME EXCLUSIVE_END STEP [shutter_in_frames] [number_of_points]\n");
            return 2;
        }
        unsigned w = atoi(argv[1]), h = w * 5 / 4;
        int first = atoi(argv[2]), end = atoi(argv[3]), step = atoi(argv[4]);
        float shutter = (argc > 5 ? atof(argv[5]) : .62) / 30;
        unsigned count = argc > 6 ? atoi(argv[6]) : N;
        if (w < 64 || w > 4320 || w % 4 || step < 1 || end <= first || first < 0 || count > N ||
            count < 10000)
            return 2;
        id<MTLDevice> gpu = MTLCreateSystemDefaultDevice();
        check(gpu != nil, @"This renderer needs a Metal-capable Mac.");
        id<MTLCommandQueue> queue = [gpu newCommandQueue];
        NSError *err = nil;
        NSString *code = [NSString stringWithContentsOfFile:@"src/stars.metal"
                                                   encoding:NSUTF8StringEncoding
                                                      error:&err];
        check(code != nil, err.localizedDescription);
        auto lib = [gpu newLibraryWithSource:code options:nil error:&err];
        check(lib != nil, err.localizedDescription);
        auto kernel = [&](NSString *name) {
            NSError *problem = nil;
            Program p = [gpu newComputePipelineStateWithFunction:[lib newFunctionWithName:name]
                                                           error:&problem];
            check(p != nil, problem.localizedDescription);
            return p;
        };
        auto project = kernel(@"project"), expose = kernel(@"expose"), resolve = kernel(@"resolve"),
             reduce = kernel(@"reduceLight"), develop = kernel(@"develop");
        NSData *data = [NSData dataWithContentsOfFile:@"work/head.bin"
                                              options:NSDataReadingMappedIfSafe
                                                error:&err];
        check(data.length == FACE * 24, @"Run src/seed.py first.");
        NSData *performance = [NSData dataWithContentsOfFile:@"work/performance.bin"];
        check(performance.length == 1890 * 2 * 4, @"Run src/score.py first.");
        auto cues = (const float *)performance.bytes;
        Buffer head = [gpu newBufferWithBytes:data.bytes
                                       length:data.length
                                      options:MTLResourceStorageModeShared];
        bool exportCloud = getenv("ASTRA_CLOUD") != nullptr;
        Buffer points = [gpu newBufferWithLength:count * 32ul
                                         options:(exportCloud ? MTLResourceStorageModeShared
                                                              : MTLResourceStorageModePrivate)];
        Buffer depth = [gpu newBufferWithLength:w * h * 4
                                        options:(exportCloud ? MTLResourceStorageModeShared
                                                             : MTLResourceStorageModePrivate)];
        Buffer light = [gpu newBufferWithLength:w * h * 12 options:MTLResourceStorageModePrivate];
        Buffer rgba = [gpu newBufferWithLength:w * h * 4 options:MTLResourceStorageModeShared];
        Texture layers[levels];
        for (int i = 0; i < levels; i++) {
            auto spec = [MTLTextureDescriptor texture2DDescriptorWithPixelFormat:MTLPixelFormatRGBA16Float
                                                                           width:w >> i
                                                                          height:h >> i
                                                                       mipmapped:NO];
            spec.storageMode = MTLStorageModePrivate;
            spec.usage = MTLTextureUsageShaderRead | MTLTextureUsageShaderWrite;
            layers[i] = [gpu newTextureWithDescriptor:spec];
        }
        fprintf(stderr, "Rendering %u particles on %s at %u x %u\n", count, gpu.name.UTF8String, w, h);
        auto start = chrono::steady_clock::now();
        int k = 0;
        for (int f = first; f < end; f += step) {
            @autoreleasepool {
                Scene params = {
                    w, h, f / 30.f, shutter, count, cues[(f % 1890) * 2], cues[(f % 1890) * 2 + 1]};
                auto cmd = [queue commandBuffer];
                auto blit = [cmd blitCommandEncoder];
                for (Buffer buf in @[ depth, light ])
                    [blit fillBuffer:buf range:NSMakeRange(0, buf.length) value:0];
                [blit endEncoding];
                auto pass = [&](Program program, int x, int y, int level) {
                    auto enc = [cmd computeCommandEncoder];
                    [enc setComputePipelineState:program];
                    [enc setBytes:&params length:sizeof(params) atIndex:0];
                    [enc setBuffer:head offset:0 atIndex:1];
                    [enc setBuffer:points offset:0 atIndex:2];
                    [enc setBuffer:depth offset:0 atIndex:3];
                    [enc setBuffer:light offset:0 atIndex:4];
                    [enc setBuffer:rgba offset:0 atIndex:5];
                    if (level > 0) {
                        [enc setTexture:layers[level - 1] atIndex:0];
                        [enc setTexture:layers[level] atIndex:1];
                    } else {
                        for (int i = 0; i < levels; i++)
                            [enc setTexture:layers[i] atIndex:i];
                    }
                    MTLSize group = y == 1 ? MTLSizeMake(256, 1, 1) : MTLSizeMake(16, 16, 1);
                    [enc dispatchThreads:MTLSizeMake(x, y, 1) threadsPerThreadgroup:group];
                    [enc endEncoding];
                };
                pass(project, count, 1, 0);
                pass(expose, count, 1, 0);
                pass(resolve, w, h, 0);
                for (int i = 1; i < levels; i++)
                    pass(reduce, w >> i, h >> i, i);
                pass(develop, w, h, 0);
                [cmd commit];
                [cmd waitUntilCompleted];
                check(!cmd.error, cmd.error.localizedDescription);
                if (exportCloud) {
                    // Visible splats for the web companion, before post-processing or lettering.
                    auto d = (const uint32_t *)depth.contents;
                    auto v = (const float *)points.contents;
                    for (unsigned j = 0; j < count; j++, v += 8) {
                        int x = int(v[0]), y = int(v[1]);
                        if (x <= 1 || y <= 1 || x >= int(w) - 2 || y >= int(h) - 2)
                            continue;
                        if (v[3] > .5) {
                            uint32_t hi = 0;
                            for (int a = -1; a <= 1; a++)
                                for (int b = -1; b <= 1; b++)
                                    hi = max(d[(y + a) * w + x + b], hi);
                            if (hi / 200000.f - 4.f > v[2] + .041f)
                                continue;
                        }
                        if (v[4] + v[5] + v[6] > .004 && fwrite(v, 32, 1, stdout) != 1)
                            return 3;
                    }
                } else if (fwrite(rgba.contents, 1, rgba.length, stdout) != rgba.length)
                    return 3;
                if (++k == 1 || k % 30 == 0 || f + step >= end)
                    fprintf(stderr, "frame %d     %.2fs total\n", f,
                            chrono::duration<double>(chrono::steady_clock::now() - start).count());
            }
        }
        return fflush(stdout) != 0;
    }
}
