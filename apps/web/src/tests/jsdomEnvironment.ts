import { builtinEnvironments, type Environment } from 'vitest/environments';

/** jsdom 환경 + Node 기본 AbortController (Node 24 fetch 가 jsdom signal 을 거부해서) */
const NativeAbortController = globalThis.AbortController;
const NativeAbortSignal = globalThis.AbortSignal;

export default <Environment>{
  name: 'jsdom-native-abort',
  transformMode: 'web',
  async setup(global, options) {
    const env = await builtinEnvironments.jsdom.setup(global, options);
    global.AbortController = NativeAbortController;
    global.AbortSignal = NativeAbortSignal;
    return env;
  },
};
