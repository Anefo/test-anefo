package dev.anefo.nativemodule

import com.facebook.react.bridge.ReactApplicationContext

class AnefoNativeModule(context: ReactApplicationContext) : NativeAnefoNativeSpec(context) {
  override fun multiply(a: Double, b: Double): Double = a * b
}
