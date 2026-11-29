export const ENGINE_BUILD = {"webVersion":"0.2","engineRevision":"396fd77767ec8c6c2b8adc1250503075fe181ffe","sharedMemoryPages":18,"wasmSha256":{"serial":"d8a1b6cc5440ad8aeda0a9f23a2382ad7f328dfde48a55d12b801441217a9c41","shared":"eb37c6779fe125af370dd94f920902b0e84780a73ed32a767143f31c709839aa"}};
export const R9H_BUILD = {"webVersion":"0.2-r9m-finland","engineRevision":"dd54b139181bd2c75383d4e8f8fea146bd78b57b","sharedMemoryPages":19,"wasmSha256":{"serial":"7e51b951203e92b4de8e31807f842a39c2ab0209b8f6483fda7cbf38c835c333","shared":"06cd1427370789d997800bd2e0adfd43c32a962f9745c0d187dcfd45d4a54da1"}};
export const WEB_APP_VERSION = '0.2.14';

export function createSharedSolverMemory(build) {
  return new WebAssembly.Memory({ initial: build.sharedMemoryPages, maximum: 65536, shared: true });
}
