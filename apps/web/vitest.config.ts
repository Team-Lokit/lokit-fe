import { configDefaults, defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';

/** svgr로 import하는 .svg를 테스트에서는 빈 <svg> 컴포넌트로 대체 */
const svgComponentStub = (): Plugin => ({
  name: 'svg-component-stub',
  enforce: 'pre',
  load(id) {
    if (!id.endsWith('.svg')) return null;
    return `import { createElement } from 'react';
export default function SvgStub(props) { return createElement('svg', props); }`;
  },
});

export default defineConfig(async () => {
  const { default: tsconfigPaths } = await import('vite-tsconfig-paths');

  return {
    plugins: [react(), tsconfigPaths(), svgComponentStub()],
    test: {
      globals: true,
      environment: './src/tests/jsdomEnvironment.ts',
      setupFiles: './src/tests/setupTests.ts',
      exclude: [...configDefaults.exclude, 'e2e/**'],
      css: true,
      coverage: {
        reporter: ['text', 'lcov'],
      },
    },
  };
});
