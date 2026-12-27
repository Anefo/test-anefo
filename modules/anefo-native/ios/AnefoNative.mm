#import "AnefoNative.h"

@implementation AnefoNative

+ (NSString *)moduleName
{
  return @"AnefoNative";
}

- (NSNumber *)multiply:(double)a b:(double)b
{
  return @(a * b);
}

- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params
{
  return std::make_shared<facebook::react::NativeAnefoNativeSpecJSI>(params);
}

@end
